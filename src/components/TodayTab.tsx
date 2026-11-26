import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Clock,
  Droplets,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  ShieldAlert,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Wind,
} from "lucide-react";
import { AirNestLogo } from "./AirNestLogo";
import {
  aqiToPm25,
  buildDailyPlan,
  CITY_PRESETS,
  getAqiLevelInfo,
  getHourlyWinterPattern,
  pm25ToCigarettes,
} from "../lib/airEngine";
import {
  fetchWeatherByCity,
  fetchWeatherByCoords,
  LocalWeather,
} from "../services/weatherService";
import {
  CommuteType,
  HealthLogEntry,
  HomeType,
  UserProfile,
} from "../types/airnest";

interface TrendChartProps {
  healthLogs: HealthLogEntry[];
  alertLimit: number;
  onOpenReport: () => void;
}

export const TrendChart: React.FC<TrendChartProps> = ({
  healthLogs,
  alertLimit,
  onOpenReport,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const history = useMemo(() => {
    const cutoffDate = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const lastSevenDays = healthLogs
      .filter((entry) => entry.date >= cutoffDate)
      .sort((a, b) => a.date.localeCompare(b.date));

    if (lastSevenDays.length === 0) {
      return {
        entries: [] as HealthLogEntry[],
        avgAqi: 0,
        delta: 0,
        trendLabel: "No entries in last 7 days",
        trendState: "steady" as "improving" | "worsening" | "steady",
      };
    }

    const avgAqi = Math.round(
      lastSevenDays.reduce((sum, item) => sum + item.aqi, 0) /
        lastSevenDays.length
    );
    const delta =
      lastSevenDays.length >= 2
        ? lastSevenDays[lastSevenDays.length - 1].aqi - lastSevenDays[0].aqi
        : 0;
    const trendState =
      delta <= -10
        ? ("improving" as const)
        : delta >= 10
          ? ("worsening" as const)
          : ("steady" as const);
    const trendLabel =
      lastSevenDays.length < 2
        ? "Need 2+ days for trend"
        : trendState === "improving"
          ? `Improving (${delta} AQI)`
          : trendState === "worsening"
            ? `Declining (+${delta} AQI)`
            : `Steady (${delta >= 0 ? "+" : ""}${delta} AQI)`;

    return { entries: lastSevenDays, avgAqi, delta, trendLabel, trendState };
  }, [healthLogs]);

  const svgW = 320;
  const svgH = 128;
  const padX = 18;
  const padY = 16;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;

  const entries = history.entries;
  const maxVal = Math.max(alertLimit + 30, ...entries.map((e) => e.aqi), 150);

  const coords = entries.map((entry, idx) => {
    const x =
      entries.length === 1
        ? svgW / 2
        : padX + (idx / (entries.length - 1)) * plotW;
    const y = padY + plotH - (entry.aqi / Math.max(1, maxVal)) * plotH;
    return { x, y, entry, idx };
  });

  const linePathD =
    coords.length >= 2
      ? coords
          .map(
            (c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`
          )
          .join(" ")
      : "";

  const areaPathD =
    coords.length >= 2
      ? `${linePathD} L ${coords[coords.length - 1].x.toFixed(1)} ${(
          padY + plotH
        ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : "";

  const alertY = padY + plotH - (alertLimit / Math.max(1, maxVal)) * plotH;
  const thresholdPathD = `M ${padX} ${alertY.toFixed(1)} L ${
    svgW - padX
  } ${alertY.toFixed(1)}`;

  const strokeHex =
    history.trendState === "worsening" ? "#D97706" : "#67BAF4";

  const activeEntry =
    entries.length > 0
      ? entries[Math.min(selectedIdx ?? entries.length - 1, entries.length - 1)]
      : null;

  return (
    <section className="lg:col-span-5 mini-surface rounded-3xl p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Last 7 days · {entries.length}{" "}
              {entries.length === 1 ? "entry" : "entries"}
            </p>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Weekly AQI Sparkline
            </h2>
          </div>

          {entries.length >= 2 && (
            <div className="flex items-center gap-1.5 text-xs font-semibold tabular-nums shrink-0 mt-1">
              {history.trendState === "improving" ? (
                <TrendingDown
                  className="w-4 h-4 text-sky-600 dark:text-sky-400"
                  aria-hidden="true"
                />
              ) : history.trendState === "worsening" ? (
                <TrendingUp
                  className="w-4 h-4 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
              ) : (
                <Minus className="w-4 h-4 text-slate-400" aria-hidden="true" />
              )}
              <span
                className={
                  history.trendState === "improving"
                    ? "text-sky-700 dark:text-sky-300"
                    : history.trendState === "worsening"
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-slate-600 dark:text-slate-300"
                }
              >
                {history.trendLabel}
              </span>
            </div>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="mt-6 mini-inset rounded-2xl p-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No AQI entries in the last 7 days
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Log daily AQI check-ins in the Report tab to chart whether your local air is improving or declining over the week.
            </p>
            <button
              type="button"
              onClick={onOpenReport}
              className="min-h-[38px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-medium transition-colors cursor-pointer"
            >
              Open Report Check-In
            </button>
          </div>
        ) : (
          <div className="mt-5">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-36 overflow-visible"
              aria-label="7-day AQI sparkline chart"
            >
              <defs>
                <linearGradient id="weeklyAqiArea" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={strokeHex} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={strokeHex} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              <path
                d={thresholdPathD}
                fill="none"
                stroke="currentColor"
                className="text-slate-400/50 dark:text-slate-600/60"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={svgW - padX}
                y={Math.max(10, alertY - 4)}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono"
              >
                Limit {alertLimit}
              </text>

              {coords.length >= 2 && (
                <>
                  <path d={areaPathD} fill="url(#weeklyAqiArea)" />
                  <path
                    d={linePathD}
                    fill="none"
                    stroke={strokeHex}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              )}

              {coords.map((c) => {
                const activeIdx = selectedIdx ?? coords.length - 1;
                const isActive = c.idx === activeIdx;
                return (
                  <g
                    key={c.entry.id}
                    onClick={() => setSelectedIdx(c.idx)}
                    onMouseEnter={() => setSelectedIdx(c.idx)}
                    className="cursor-pointer"
                  >
                    <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isActive ? 5 : 3.5}
                      fill={strokeHex}
                      stroke="white"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}
            </svg>

            <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums px-2">
              {entries.map((entry) => (
                <span key={entry.id}>{entry.date.slice(5)}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {activeEntry && (
        <div className="mt-4 mini-inset rounded-2xl p-4 flex items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-mono font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
              {activeEntry.date} · {activeEntry.aqi} AQI
            </span>
            <p className="text-slate-600 dark:text-slate-300 mt-0.5 capitalize">
              Symptoms: {activeEntry.symptom} ·{" "}
              {activeEntry.maskWorn ? "Mask worn" : "No mask"}
            </p>
          </div>
          <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            Avg {history.avgAqi} AQI
          </span>
        </div>
      )}
    </section>
  );
};

interface TodayTabProps {
  profile: UserProfile;
  onChangeProfile: (next: UserProfile) => void;
  previousAqi: { aqi: number; label: string };
  onSaveBaselineAqi: (aqiValue: number) => void;
  healthLogs: HealthLogEntry[];
  onOpenReport: () => void;
}

export const TodayTab: React.FC<TodayTabProps> = ({
  profile,
  onChangeProfile,
  previousAqi,
  onSaveBaselineAqi,
  healthLogs,
  onOpenReport,
}) => {
  const [selectedHour, setSelectedHour] = useState<number>(14);
  const [weather, setWeather] = useState<LocalWeather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const loadWeatherForCity = useCallback(
    async (cityName: string, signal?: AbortSignal) => {
      if (!cityName.trim()) return;
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const result = await fetchWeatherByCity(cityName, signal);
        if (!signal?.aborted) {
          setWeather(result);
        }
      } catch (err: unknown) {
        if (signal?.aborted) return;
        setWeatherError(
          err instanceof Error ? err.message : "Could not load local weather."
        );
      } finally {
        if (!signal?.aborted) {
          setWeatherLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadWeatherForCity(profile.city, controller.signal);
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [profile.city, loadWeatherForCity]);

  const handleUseGpsWeather = () => {
    if (!("geolocation" in navigator)) {
      setWeatherError("Browser location is not supported on this device.");
      return;
    }
    setWeatherLoading(true);
    setWeatherError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const result = await fetchWeatherByCoords(
            pos.coords.latitude,
            pos.coords.longitude,
            "Current GPS area"
          );
          setWeather(result);
        } catch (err: unknown) {
          setWeatherError(
            err instanceof Error ? err.message : "Could not load GPS weather."
          );
        } finally {
          setWeatherLoading(false);
        }
      },
      () => {
        setWeatherLoading(false);
        setWeatherError("Location permission denied; showing city lookup instead.");
      },
      { timeout: 8000 }
    );
  };

  const pm25 = useMemo(() => aqiToPm25(profile.aqi), [profile.aqi]);
  const cigarettes = useMemo(() => pm25ToCigarettes(pm25), [pm25]);
  const level = useMemo(() => getAqiLevelInfo(profile.aqi), [profile.aqi]);
  const hourly = useMemo(
    () => getHourlyWinterPattern(profile.aqi),
    [profile.aqi]
  );
  const dailyPlan = useMemo(() => buildDailyPlan(profile), [profile]);

  const alertTriggered = profile.aqi >= profile.alertLimit;
  const activeHourPoint = hourly[selectedHour] || hourly[14];

  // SVG semi-circular AQI dial math
  const clampedAqi = Math.max(0, Math.min(500, profile.aqi));
  const progress = clampedAqi / 500;
  const radius = 84;
  const arcLength = Math.PI * radius;
  const dashOffset = arcLength * (1 - progress);

  const maxHourlyAqi = Math.max(...hourly.map((h) => h.estimatedAqi), 100);

  const updateHousehold = (
    key: keyof UserProfile["household"],
    delta: number
  ) => {
    const current = profile.household[key];
    const nextVal = Math.max(0, Math.min(12, current + delta));
    onChangeProfile({
      ...profile,
      household: {
        ...profile.household,
        [key]: nextVal,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Smart Alert Banner when AQI reaches personal threshold */}
      {alertTriggered && (
        <div
          role="alert"
          className="mini-surface rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-amber-400/50 dark:border-amber-500/35"
        >
          <div className="flex items-start gap-3">
            <div className="min-h-[40px] min-w-[40px] rounded-xl bg-amber-500/15 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Personal alert reached: AQI {profile.aqi} meets your {profile.alertLimit} limit
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                Keep windows shut until midday dispersion (13:00–15:00), wear an N95 mask outdoors, and run indoor filtration.
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
            Threshold {profile.alertLimit} AQI
          </span>
        </div>
      )}

      {/* Top Row: Hero AQI Dial + Household Context Inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* AQI Dial & Cigarette Equivalent */}
        <section className="lg:col-span-5 mini-surface rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Smog Pulse
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {profile.city || "Local Area"} · Manual entry
              </span>
            </div>

            {/* AQI Arc Dial */}
            <div className="mt-5 flex flex-col items-center">
              <div className="relative w-56 h-32 flex items-end justify-center">
                <svg
                  viewBox="0 0 200 112"
                  className="w-full h-full overflow-visible"
                  aria-label={`AQI dial showing ${profile.aqi}, ${level.label}`}
                >
                  <defs>
                    <linearGradient id="chillDialGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#67BAF4" />
                      <stop offset="45%" stopColor="#1E466B" />
                      <stop offset="75%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#EF4444" />
                    </linearGradient>
                  </defs>
                  {/* Track */}
                  <path
                    d="M 16 100 A 84 84 0 0 1 184 100"
                    fill="none"
                    stroke="currentColor"
                    className="text-slate-300/60 dark:text-slate-700/60"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  {/* Active Arc */}
                  <path
                    d="M 16 100 A 84 84 0 0 1 184 100"
                    fill="none"
                    stroke={level.accentHex}
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={arcLength}
                    strokeDashoffset={dashOffset}
                    style={{ transition: "stroke-dashoffset 200ms cubic-bezier(0.16, 1, 0.3, 1)" }}
                  />
                </svg>

                <div className="absolute bottom-1 flex flex-col items-center text-center">
                  <span className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                    {profile.aqi}
                  </span>
                  <span className={`text-sm font-semibold mt-0.5 ${level.badgeTextClass}`}>
                    {level.label}
                  </span>
                </div>
              </div>

              {/* AQI Trend Indicator vs. Previously Saved AQI */}
              {(() => {
                const delta = profile.aqi - previousAqi.aqi;
                const isUp = delta > 0;
                const isDown = delta < 0;
                return (
                  <div className="mt-3.5 w-full mini-inset rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {isUp ? (
                        <TrendingUp
                          className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
                          aria-hidden="true"
                        />
                      ) : isDown ? (
                        <TrendingDown
                          className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Minus
                          className="w-4 h-4 text-slate-400 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`font-medium truncate tabular-nums ${
                          isUp
                            ? "text-amber-700 dark:text-amber-300"
                            : isDown
                              ? "text-sky-700 dark:text-sky-300"
                              : "text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {isUp
                          ? `Trending up +${delta} AQI · heavier vs. ${previousAqi.label} (${previousAqi.aqi})`
                          : isDown
                            ? `Trending down ${delta} AQI · cleaner vs. ${previousAqi.label} (${previousAqi.aqi})`
                            : `Steady · matches ${previousAqi.label} (${previousAqi.aqi})`}
                      </span>
                    </div>
                    {delta !== 0 && (
                      <button
                        type="button"
                        onClick={() => onSaveBaselineAqi(profile.aqi)}
                        className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Save AQI
                      </button>
                    )}
                  </div>
                );
              })()}

              <p className="text-sm text-slate-600 dark:text-slate-300 text-center mt-3.5 max-w-sm leading-relaxed">
                {level.guidance}
              </p>
            </div>
          </div>

          {/* Exposure, Cigarette Equivalent & Local Weather Strip */}
          <div className="mt-6 pt-5 border-t border-slate-200/70 dark:border-slate-700/50 space-y-3">
            <div className="grid grid-cols-2 gap-3.5">
              <div className="mini-inset rounded-2xl p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  PM2.5 concentration
                </p>
                <p className="text-xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  {pm25} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">µg/m³</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  WHO 24h guideline: 15 µg/m³
                </p>
              </div>
              <div className="mini-inset rounded-2xl p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cigarette equivalent
                </p>
                <p className="text-xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  ~{cigarettes} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/ day</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  ~22 µg/m³ ≈ 1 cigarette
                </p>
              </div>
            </div>

            {/* Live Weather Context (Open-Meteo, no key required) */}
            <div className="mini-inset rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Local weather{weather ? ` · ${weather.locationLabel}` : ""}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleUseGpsWeather}
                    disabled={weatherLoading}
                    aria-label="Fetch weather for current GPS coordinates"
                    className="min-h-[30px] px-2 rounded-lg text-[11px] font-medium text-sky-700 dark:text-sky-300 hover:bg-sky-500/10 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    <span>GPS</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadWeatherForCity(profile.city)}
                    disabled={weatherLoading}
                    aria-label="Refresh local weather"
                    className="min-h-[30px] min-w-[30px] rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${weatherLoading ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {weatherLoading && !weather ? (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-1">
                  <AirNestLogo size={18} animated />
                  <span>Fetching temperature &amp; humidity...</span>
                </div>
              ) : weatherError && !weather ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {weatherError}
                </p>
              ) : weather ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="flex items-center gap-1.5">
                      <Thermometer className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {weather.temperatureC}°C
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Droplets className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {weather.humidityPct}%
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end">
                      <Wind className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {weather.windKmh} km/h
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {weather.condition} ·{" "}
                    </span>
                    {weather.smogContext}
                  </p>
                  {weatherError && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300">
                      {weatherError}
                    </p>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </section>

        {/* Household & Local Profile Inputs */}
        <section className="lg:col-span-7 mini-surface rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Your Household Context
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Adjust local readings and family needs to tailor every plan and estimate.
              </p>
            </div>
          </div>

          {/* City & Quick Presets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="city-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                City or neighborhood
              </label>
              <input
                id="city-input"
                type="text"
                value={profile.city}
                onChange={(e) =>
                  onChangeProfile({ ...profile, city: e.target.value })
                }
                placeholder="e.g. South Delhi, Indiranagar"
                className="w-full min-h-[44px] px-3.5 rounded-xl mini-inset text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="aqi-input"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Current AQI (0–500)
                </label>
                <span className="text-xs font-mono text-sky-700 dark:text-sky-300 tabular-nums">
                  {profile.aqi} AQI
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="aqi-slider"
                  type="range"
                  min={10}
                  max={500}
                  value={profile.aqi}
                  onChange={(e) =>
                    onChangeProfile({
                      ...profile,
                      aqi: Number(e.target.value),
                    })
                  }
                  aria-label="Current AQI slider"
                  className="flex-1 accent-sky-600 dark:accent-sky-400 h-2 cursor-pointer"
                />
                <input
                  id="aqi-input"
                  type="number"
                  min={0}
                  max={500}
                  value={profile.aqi}
                  onChange={(e) =>
                    onChangeProfile({
                      ...profile,
                      aqi: Math.max(0, Math.min(500, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-20 min-h-[44px] px-2.5 rounded-xl mini-inset text-sm text-center font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                />
              </div>
            </div>
          </div>

          {/* City AQI quick presets & full 24-city selector */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label
                htmlFor="city-preset-select"
                className="text-xs text-slate-500 dark:text-slate-400"
              >
                Or pick from {CITY_PRESETS.length} winter city presets:
              </label>
              <select
                id="city-preset-select"
                value={
                  CITY_PRESETS.some((p) => p.city === profile.city)
                    ? profile.city
                    : ""
                }
                onChange={(e) => {
                  const chosen = CITY_PRESETS.find(
                    (p) => p.city === e.target.value
                  );
                  if (chosen) {
                    onChangeProfile({
                      ...profile,
                      city: chosen.city,
                      aqi: chosen.aqi,
                    });
                  }
                }}
                className="min-h-[40px] px-3 rounded-xl mini-inset text-xs font-medium text-slate-800 dark:text-slate-100 bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
              >
                <option value="" className="bg-white dark:bg-slate-900">
                  Select any city ({CITY_PRESETS.length} presets)...
                </option>
                {CITY_PRESETS.map((preset) => (
                  <option
                    key={preset.city}
                    value={preset.city}
                    className="bg-white dark:bg-slate-900"
                  >
                    {preset.city} ({preset.region}) · {preset.aqi} AQI
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {CITY_PRESETS.filter((p) =>
                [
                  "Delhi NCR",
                  "Noida",
                  "Hyderabad",
                  "Kolkata",
                  "Mumbai",
                  "Bengaluru",
                ].includes(p.city)
              ).map((preset) => (
                <button
                  key={preset.city}
                  type="button"
                  onClick={() =>
                    onChangeProfile({
                      ...profile,
                      city: preset.city,
                      aqi: preset.aqi,
                    })
                  }
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    profile.city === preset.city
                      ? "bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950"
                      : "mini-inset text-slate-700 dark:text-slate-300 hover:bg-sky-500/10"
                  }`}
                >
                  {preset.city} · {preset.aqi}
                </button>
              ))}
            </div>
          </div>

          {/* Smart Alert Limit */}
          <div className="mini-inset rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Personal alert limit
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Show a warning banner whenever local AQI reaches this level
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <input
                type="range"
                min={50}
                max={350}
                step={10}
                value={profile.alertLimit}
                onChange={(e) =>
                  onChangeProfile({
                    ...profile,
                    alertLimit: Number(e.target.value),
                  })
                }
                aria-label="Personal AQI alert limit"
                className="w-28 accent-sky-600 dark:accent-sky-400 cursor-pointer"
              />
              <span className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums w-12 text-right">
                {profile.alertLimit}
              </span>
            </div>
          </div>

          {/* Home Type & Commute Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Home type
              </p>
              <div className="grid grid-cols-2 gap-1.5 p-1 mini-inset rounded-xl">
                {(
                  [
                    { id: "apartment", label: "Apartment" },
                    { id: "independent", label: "Independent" },
                  ] as Array<{ id: HomeType; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onChangeProfile({ ...profile, homeType: item.id })
                    }
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      profile.homeType === item.id
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Daily commute
              </p>
              <div className="grid grid-cols-2 gap-1.5 p-1 mini-inset rounded-xl">
                {(
                  [
                    { id: "two-wheeler", label: "Two-wheeler" },
                    { id: "car", label: "Car" },
                    { id: "bus-metro", label: "Bus / Metro" },
                    { id: "walk-cycle", label: "Walk / Cycle" },
                  ] as Array<{ id: CommuteType; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onChangeProfile({ ...profile, commute: item.id })
                    }
                    className={`min-h-[38px] px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      profile.commute === item.id
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Household Members */}
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Household members
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { key: "adults", label: "Adults" },
                  { key: "kids", label: "Kids" },
                  { key: "elders", label: "Elders" },
                  { key: "asthmaSensitive", label: "Asthma" },
                ] as Array<{
                  key: keyof UserProfile["household"];
                  label: string;
                }>
              ).map((member) => (
                <div
                  key={member.key}
                  className="mini-inset rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {member.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateHousehold(member.key, -1)}
                      aria-label={`Decrease ${member.label}`}
                      className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-sky-500/15 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-mono font-semibold tabular-nums w-4 text-center text-slate-900 dark:text-white">
                      {profile.household[member.key]}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateHousehold(member.key, 1)}
                      aria-label={`Increase ${member.label}`}
                      className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-sky-500/15 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 24-Hour Winter Pattern + 7-Day Logged AQI Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 mini-surface rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                  <span>Typical 24-hour winter profile · Cleanest window 12:00–16:00</span>
                </div>
                <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
                  Best Hours to Go Out
                </h2>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                  Cleanest
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-400/70 dark:bg-slate-500" />
                  Mid
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/85" />
                  Peak
                </span>
              </div>
            </div>

            {/* Interactive Bar Chart */}
            <div className="mt-6">
              <div
                className="h-40 flex items-end gap-1 sm:gap-1.5 pt-4"
                role="list"
                aria-label="24-hour winter smog pattern"
              >
                {hourly.map((point) => {
                  const heightPct = Math.max(
                    14,
                    Math.round((point.estimatedAqi / maxHourlyAqi) * 100)
                  );
                  const isSelected = point.hour === selectedHour;
                  const barColor =
                    point.tier === "cleanest"
                      ? "bg-sky-500 dark:bg-sky-400"
                      : point.tier === "peak"
                        ? "bg-amber-500/80 dark:bg-amber-400/80"
                        : "bg-slate-400/70 dark:bg-slate-500/75";

                  return (
                    <button
                      key={point.hour}
                      type="button"
                      onClick={() => setSelectedHour(point.hour)}
                      aria-label={`${point.label}, estimated AQI ${point.estimatedAqi}`}
                      className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus:outline-none"
                    >
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-md transition-all duration-150 ${barColor} ${
                          isSelected
                            ? "ring-2 ring-sky-700 dark:ring-white opacity-100"
                            : "opacity-75 group-hover:opacity-100"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
                <span>00:00</span>
                <span>06:00</span>
                <span>12:00</span>
                <span>16:00</span>
                <span>20:00</span>
                <span>23:00</span>
              </div>
            </div>
          </div>

          {/* Selected Hour Readout */}
          <div className="mt-4 mini-inset rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                {activeHourPoint.label} · Est. {activeHourPoint.estimatedAqi} AQI
              </span>
              <p className="text-sm text-slate-700 dark:text-slate-200 mt-0.5">
                {activeHourPoint.note}
              </p>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
              Tap bar
            </span>
          </div>
        </section>

        {/* 7-Day Logged AQI History Sparkline */}
        <TrendChart
          healthLogs={healthLogs}
          alertLimit={profile.alertLimit}
          onOpenReport={onOpenReport}
        />
      </div>

      {/* Personalized Daily Plan */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Personalized Daily Plan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Adults {profile.household.adults} · Kids {profile.household.kids} · Elders{" "}
              {profile.household.elders} · Asthma-sensitive{" "}
              {profile.household.asthmaSensitive} ·{" "}
              {profile.homeType === "apartment" ? "Apartment" : "Independent house"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dailyPlan.map((item) => (
            <article
              key={item.id}
              className={`mini-surface rounded-2xl p-5 flex flex-col justify-between gap-3 ${
                item.isFamilySafety
                  ? "border-sky-500/45 dark:border-sky-400/35"
                  : ""
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-sky-700 dark:text-sky-300">
                    {item.slot}
                  </span>
                  {item.isFamilySafety ? (
                    <ShieldAlert
                      className="w-4 h-4 text-sky-600 dark:text-sky-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Wind
                      className="w-4 h-4 text-slate-400 dark:text-slate-500"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-2 leading-relaxed">
                  {item.action}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/50">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Why:{" "}
                  </span>
                  {item.why}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
