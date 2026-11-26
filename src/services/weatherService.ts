export interface LocalWeather {
  locationLabel: string;
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  condition: string;
  smogContext: string;
  fetchedAt: string;
}

interface GeocodingResponse {
  results?: Array<{
    name: string;
    admin1?: string;
    country?: string;
    latitude: number;
    longitude: number;
  }>;
}

interface ForecastResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    weather_code?: number;
  };
}

function describeWmoCode(code: number): string {
  if (code === 0) return "Clear sky";
  if (code <= 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog / mist";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Showers";
  if (code >= 95) return "Thunderstorm";
  return "Hazy";
}

function buildSmogWeatherContext(
  tempC: number,
  humidityPct: number,
  windKmh: number
): string {
  const cold = tempC <= 16;
  const humid = humidityPct >= 70;
  const calm = windKmh < 8;
  const breezy = windKmh >= 15;

  if (cold && calm && humid) {
    return "Cold, calm, and humid air slows dispersion and binds fine PM2.5 into heavier winter haze near the ground.";
  }
  if (cold && calm) {
    return "Cool temperatures with light wind favor thermal inversion, trapping smoke closer to street level.";
  }
  if (breezy) {
    return "Steady wind is helping scatter ground-level smog; watch for dust if streets are dry.";
  }
  if (humid) {
    return "Higher humidity lets airborne particles absorb moisture and linger longer as mist or haze.";
  }
  return "Mild mixing conditions today; peak morning and late-evening calm hours still hold the highest smog.";
}

async function geocodeCity(
  cityQuery: string,
  signal?: AbortSignal
): Promise<{ name: string; latitude: number; longitude: number }> {
  const cleaned = cityQuery.trim();
  const candidates = Array.from(
    new Set(
      [
        cleaned,
        cleaned.replace(/\s+NCR$/i, "").trim(),
        cleaned.split(",")[0]?.trim() || "",
      ].filter(Boolean)
    )
  );

  for (const candidate of candidates) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      candidate
    )}&count=1&language=en&format=json`;
    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error(`Weather lookup failed (${res.status}).`);
    }
    const data = (await res.json()) as GeocodingResponse;
    const match = data.results?.[0];
    if (match) {
      const labelParts = [match.name, match.country].filter(Boolean);
      return {
        name: labelParts.join(", "),
        latitude: match.latitude,
        longitude: match.longitude,
      };
    }
  }

  throw new Error(`Could not find coordinates for "${cityQuery}".`);
}

export async function fetchWeatherByCoords(
  latitude: number,
  longitude: number,
  locationLabel = "Your location",
  signal?: AbortSignal
): Promise<LocalWeather> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    latitude
  )}&longitude=${encodeURIComponent(
    longitude
  )}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Weather service returned ${res.status}.`);
  }

  const data = (await res.json()) as ForecastResponse;
  const current = data.current;

  if (
    !current ||
    typeof current.temperature_2m !== "number" ||
    typeof current.relative_humidity_2m !== "number"
  ) {
    throw new Error("Weather data is temporarily unavailable.");
  }

  const temperatureC = Math.round(current.temperature_2m * 10) / 10;
  const humidityPct = Math.round(current.relative_humidity_2m);
  const windKmh = Math.round((current.wind_speed_10m ?? 0) * 10) / 10;
  const condition = describeWmoCode(current.weather_code ?? 0);

  return {
    locationLabel,
    temperatureC,
    humidityPct,
    windKmh,
    condition,
    smogContext: buildSmogWeatherContext(temperatureC, humidityPct, windKmh),
    fetchedAt: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export async function fetchWeatherByCity(
  city: string,
  signal?: AbortSignal
): Promise<LocalWeather> {
  if (!city.trim()) {
    throw new Error("Enter a city name to fetch local weather.");
  }
  const geo = await geocodeCity(city, signal);
  return fetchWeatherByCoords(geo.latitude, geo.longitude, geo.name, signal);
}
