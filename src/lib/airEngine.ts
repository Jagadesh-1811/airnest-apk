import {
  AdvisoryAudience,
  AqiLevelKey,
  HealthLogEntry,
  HourlyAqiPoint,
  ImpactAction,
  ImpactActionId,
  PlanItem,
  SymptomLevel,
  UserProfile,
} from "../types/airnest";

export const DEFAULT_PROFILE: UserProfile = {
  city: "Delhi NCR",
  aqi: 248,
  alertLimit: 150,
  homeType: "apartment",
  commute: "bus-metro",
  household: {
    adults: 2,
    kids: 1,
    elders: 1,
    asthmaSensitive: 0,
  },
};

export const CITY_PRESETS = [
  { city: "Delhi NCR", aqi: 268, region: "North India" },
  { city: "Gurugram", aqi: 242, region: "North India" },
  { city: "Noida", aqi: 256, region: "North India" },
  { city: "Ghaziabad", aqi: 274, region: "North India" },
  { city: "Faridabad", aqi: 238, region: "North India" },
  { city: "Lucknow", aqi: 224, region: "North India" },
  { city: "Kanpur", aqi: 235, region: "North India" },
  { city: "Patna", aqi: 246, region: "East India" },
  { city: "Chandigarh", aqi: 164, region: "North India" },
  { city: "Jaipur", aqi: 172, region: "West India" },
  { city: "Ahmedabad", aqi: 148, region: "West India" },
  { city: "Kolkata", aqi: 184, region: "East India" },
  { city: "Mumbai", aqi: 126, region: "West India" },
  { city: "Pune", aqi: 112, region: "West India" },
  { city: "Hyderabad", aqi: 108, region: "South India" },
  { city: "Bengaluru", aqi: 78, region: "South India" },
  { city: "Chennai", aqi: 84, region: "South India" },
  { city: "Lahore", aqi: 312, region: "South Asia" },
  { city: "Karachi", aqi: 168, region: "South Asia" },
  { city: "Dhaka", aqi: 228, region: "South Asia" },
  { city: "Kathmandu", aqi: 176, region: "South Asia" },
  { city: "Beijing", aqi: 158, region: "East Asia" },
  { city: "Hanoi", aqi: 182, region: "Southeast Asia" },
  { city: "Jakarta", aqi: 138, region: "Southeast Asia" },
];

/**
 * Standard US-EPA piecewise linear conversion from PM2.5 AQI (0-500) to µg/m³.
 */
export function aqiToPm25(aqiInput: number): number {
  const aqi = Math.max(0, Math.min(500, aqiInput));
  const breakpoints = [
    { aqiLow: 0, aqiHigh: 50, concLow: 0.0, concHigh: 9.0 },
    { aqiLow: 51, aqiHigh: 100, concLow: 9.1, concHigh: 35.4 },
    { aqiLow: 101, aqiHigh: 150, concLow: 35.5, concHigh: 55.4 },
    { aqiLow: 151, aqiHigh: 200, concLow: 55.5, concHigh: 125.4 },
    { aqiLow: 201, aqiHigh: 300, concLow: 125.5, concHigh: 225.4 },
    { aqiLow: 301, aqiHigh: 500, concLow: 225.5, concHigh: 500.4 },
  ];

  for (const bp of breakpoints) {
    if (aqi <= bp.aqiHigh) {
      const ratio = (aqi - bp.aqiLow) / Math.max(1, bp.aqiHigh - bp.aqiLow);
      return Number((bp.concLow + ratio * (bp.concHigh - bp.concLow)).toFixed(1));
    }
  }
  return 500.4;
}

export function pm25ToCigarettes(pm25: number): number {
  return Number((pm25 / 22).toFixed(1));
}

export interface AqiLevelInfo {
  key: AqiLevelKey;
  label: string;
  guidance: string;
  accentHex: string;
  badgeTextClass: string;
  barClass: string;
}

export function getAqiLevelInfo(aqi: number): AqiLevelInfo {
  if (aqi <= 50) {
    return {
      key: "good",
      label: "Good",
      guidance: "Air is crisp and clear. Open cross-windows during midday to refresh indoor air.",
      accentHex: "#67BAF4",
      badgeTextClass: "text-sky-700 dark:text-sky-300",
      barClass: "bg-sky-500",
    };
  }
  if (aqi <= 100) {
    return {
      key: "moderate",
      label: "Moderate",
      guidance: "Acceptable for most, though asthma-sensitive members should avoid heavy dawn exertion.",
      accentHex: "#1E466B",
      badgeTextClass: "text-cyan-700 dark:text-cyan-300",
      barClass: "bg-cyan-500",
    };
  }
  if (aqi <= 200) {
    return {
      key: "unhealthy",
      label: "Unhealthy",
      guidance: "Cold air is trapping fine particulates. Shift outdoor errands to midday and wear N95 on commutes.",
      accentHex: "#D97706",
      badgeTextClass: "text-amber-700 dark:text-amber-300",
      barClass: "bg-amber-500",
    };
  }
  if (aqi <= 300) {
    return {
      key: "very-unhealthy",
      label: "Very unhealthy",
      guidance: "High respiratory load. Keep kids and elders indoors, seal drafts, and run indoor filtration.",
      accentHex: "#EA580C",
      badgeTextClass: "text-orange-700 dark:text-orange-300",
      barClass: "bg-orange-500",
    };
  }
  return {
    key: "hazardous",
    label: "Hazardous",
    guidance: "Severe smog accumulation. Strictly limit outdoor exposure, wear fitted N95 masks, and isolate one clean room.",
    accentHex: "#DC2626",
    badgeTextClass: "text-rose-700 dark:text-rose-300",
    barClass: "bg-rose-500",
  };
}

/**
 * Typical winter thermal inversion curve:
 * - Worst at dawn (06:00-09:00) and late evening (20:00-23:00) when cold air traps emissions near ground.
 * - Cleanest around midday (12:00-16:00) when solar warming lifts the boundary layer.
 */
const WINTER_HOUR_MULTIPLIERS = [
  1.12, 1.14, 1.16, 1.18, 1.22, 1.28, // 00-05
  1.34, 1.36, 1.28, 1.14, 0.96, 0.80, // 06-11
  0.68, 0.64, 0.62, 0.66, 0.76, 0.92, // 12-17
  1.08, 1.22, 1.30, 1.32, 1.26, 1.18, // 18-23
];

export function getHourlyWinterPattern(baseAqi: number): HourlyAqiPoint[] {
  return WINTER_HOUR_MULTIPLIERS.map((mult, hour) => {
    const estimatedAqi = Math.max(12, Math.min(500, Math.round(baseAqi * mult)));
    const label = `${hour.toString().padStart(2, "0")}:00`;
    let tier: HourlyAqiPoint["tier"] = "moderate";
    let note = "Transitional boundary layer; short errands only if masked.";

    if (hour >= 12 && hour <= 16) {
      tier = "cleanest";
      note = "Best window: midday sun warms the surface and disperses trapped winter smog.";
    } else if ((hour >= 5 && hour <= 8) || (hour >= 19 && hour <= 23)) {
      tier = "peak";
      note = "Peak inversion: cold stagnant air pins tailpipe and heating smoke at breathing height.";
    }

    return { hour, label, estimatedAqi, tier, note };
  });
}

export function buildDailyPlan(profile: UserProfile): PlanItem[] {
  const { aqi, homeType, commute, household } = profile;
  const isHighSmog = aqi > 150;
  const isSevere = aqi > 250;
  const hasSensitive =
    household.kids > 0 || household.elders > 0 || household.asthmaSensitive > 0;

  const commuteMap: Record<UserProfile["commute"], { action: string; why: string }> = {
    "two-wheeler": {
      action: isHighSmog
        ? "Wear a snug N95/FFP2 respirator under your helmet and keep your visor down."
        : "Keep a spare surgical or N95 mask in your glove box for traffic bottlenecks.",
      why: "Two-wheeler riders breathe directly inside the tailpipe plume at 2–3× higher intake than indoor air.",
    },
    car: {
      action: isHighSmog
        ? "Set cabin AC to recirculate mode on arterial roads and crack a window only during clean stretches."
        : "Keep cabin air filter clean and switch to recirculate inside tunnels or congestion.",
      why: "Recirculation stops sudden diesel soot spikes from entering the cabin; fresh-air mode pulls roadside PM2.5 straight in.",
    },
    "bus-metro": {
      action: isHighSmog
        ? "Wear a fitted N95 during the walk to the station and at open-air platforms."
        : "Walk along shaded side streets away from main-road diesel traffic when possible.",
      why: "Metro coaches filter coarse dust, but the first-and-last-mile walk at rush hour accounts for over half of daily PM2.5 dose.",
    },
    "walk-cycle": {
      action: isHighSmog
        ? "Move brisk walking or cycling to 13:00–15:30 or switch to covered transit today, and wear a low-resistance N95."
        : "Route through tree-lined lanes away from idling traffic junctions.",
      why: "Deep aerobic breathing multiplies lung particle deposition by 4–6× during peak morning or evening inversion.",
    },
  };

  const items: PlanItem[] = [
    {
      id: "morning",
      slot: "Morning (06:00 – 10:00)",
      title: isHighSmog ? "Delay outdoor walks until midday" : "Light morning routine",
      action: isHighSmog
        ? "Skip dawn outdoor exercise and wet-mop hard floors instead of dry sweeping."
        : "Take a short walk after 08:30 once morning fog begins lifting.",
      why: "Cold dawn air forms a low thermal lid that concentrates overnight smoke and dust at breathing height.",
    },
    {
      id: "commute",
      slot: "Commute",
      title: `Tailored for ${commute.replace("-", " ")}`,
      action: commuteMap[commute].action,
      why: commuteMap[commute].why,
    },
    {
      id: "kitchen",
      slot: "Kitchen",
      title: "Vent cooking steam & ultrafine particles",
      action:
        "Turn on the kitchen exhaust fan or crack the nearest window briefly while frying, and keep lids on simmering pots.",
      why: "High-heat frying and gas flames briefly push indoor PM2.5 above outdoor smog; lids and exhaust cut peak plumes by 60–80%.",
    },
    {
      id: "windows",
      slot: "Windows & Airing",
      title: isHighSmog ? "Airing window: 13:00 – 15:00 only" : "Cross-ventilate at midday",
      action:
        homeType === "apartment"
          ? isSevere
            ? "Keep balcony sliding doors shut and seal bottom gaps with a rolled towel; air out for just 15 mins at 14:00."
            : "Open opposite apartment windows for 20 minutes between 13:00 and 15:00, then seal before sunset."
          : isSevere
            ? "Keep ground-floor doors and street-facing windows shut; run one clean-air bedroom continuously."
            : "Cross-ventilate upper rooms around 13:30 when outdoor smog dips, then close street-facing vents.",
      why:
        homeType === "apartment"
          ? "Midday solar warming dilutes outdoor PM2.5 to its daily low; airing outside that window pulls trapped smog indoors."
          : "Ground-floor independent homes pull in street dust and neighbor biomass smoke through door gaps unless sealed before dusk.",
    },
    {
      id: "evening",
      slot: "Evening (18:00 – 23:00)",
      title: isHighSmog ? "Seal indoor air before dusk" : "Wind down & indoor check",
      action: isHighSmog
        ? "Close windows by 17:30, avoid candles or incense, and run your purifier or DIY box fan on medium in the sleeping room."
        : "Avoid burning incense or mosquito coils indoors and wipe shoe soles at the entryway.",
      why: "After sunset, rapid ground cooling locks evening traffic and wood smoke close to the ground through midnight.",
    },
  ];

  if (hasSensitive) {
    const groups: string[] = [];
    if (household.kids > 0) groups.push(`${household.kids} kid${household.kids > 1 ? "s" : ""}`);
    if (household.elders > 0) groups.push(`${household.elders} elder${household.elders > 1 ? "s" : ""}`);
    if (household.asthmaSensitive > 0) {
      groups.push(`${household.asthmaSensitive} asthma-sensitive`);
    }

    items.push({
      id: "family",
      slot: "Family safety",
      title: `Protecting ${groups.join(", ")}`,
      action: isHighSmog
        ? "Keep children's play indoors, seat elders in the cleanest filtered room, and keep prescribed inhalers within reach."
        : "Watch for dry cough or eye irritation after outdoor play and rinse face/hands upon returning home.",
      why: "Children inhale more air per kg of body weight and developing airways, elders, and asthmatic lungs inflame at lower PM2.5 doses.",
      isFamilySafety: true,
    });
  }

  return items;
}

export interface IndoorHack {
  id: string;
  title: string;
  cost: "Free" | "Low cost";
  impact: string;
  steps: string;
  why: string;
}

export const INDOOR_HACKS: IndoorHack[] = [
  {
    id: "seal-gaps",
    title: "Seal door & window drafts",
    cost: "Free",
    impact: "Cuts outdoor smog infiltration by 25–40%",
    steps:
      "Tuck a rolled damp towel along bottom door gaps and apply simple foam weatherstripping along rattling window frames.",
    why: "Smog enters even closed homes through millimeter perimeter cracks driven by wind pressure and temperature differences.",
  },
  {
    id: "box-fan",
    title: "DIY box-fan MERV-13 purifier",
    cost: "Low cost",
    impact: "Delivers 250–350 m³/h CADR for ~1/5th the price",
    steps:
      "Tape a 20×20 inch MERV-13 (or F7/F8) pleated furnace filter onto the intake side of a standard box fan, sealing edges with painter's tape.",
    why: "MERV-13 media traps fine PM2.5 particles while allowing high airflow; putting it on the intake keeps the fan motor cool and dust-free.",
  },
  {
    id: "wet-mop",
    title: "Wet-mop instead of dry sweeping",
    cost: "Free",
    impact: "Prevents 2–3× indoor dust resuspension spikes",
    steps:
      "Use a damp microfiber mop or wet cloth on floors, sills, and ceiling fans rather than a dry broom or feather duster.",
    why: "Dry brooms kick settled fine soot back into the 1-meter breathing zone for hours; moisture binds particles immediately.",
  },
  {
    id: "cooking-exhaust",
    title: "Cooking exhaust & covered pots",
    cost: "Free",
    impact: "Cuts kitchen PM2.5 & NO₂ spikes by 60–80%",
    steps:
      "Run the chimney or exhaust fan 5 minutes before and after frying, cook on back burners, and keep lids on boiling/simmering pots.",
    why: "Searing oil and gas combustion create ultrafine particles inside your home that linger long after meals end.",
  },
  {
    id: "clean-room",
    title: "Designate one clean-air room",
    cost: "Free",
    impact: "Lowers overnight 8-hour lung exposure by ~55%",
    steps:
      "Choose the bedroom with fewest exterior walls, keep its door closed at night, and concentrate your single purifier or box fan there.",
    why: "Filtering one closed bedroom keeps CADR high per cubic meter, giving your lungs 8 uninterrupted hours of recovery.",
  },
];

export interface SustainableSwap {
  id: string;
  title: string;
  replaces: string;
  impact: string;
  why: string;
}

export const SUSTAINABLE_SWAPS: SustainableSwap[] = [
  {
    id: "induction-lpg",
    title: "Induction or clean LPG stove",
    replaces: "Wood, coal, or crop-residue cooking",
    impact: "Eliminates ~90% of indoor cooking PM2.5 & saves ~1.2 kg CO₂/day",
    why: "Solid biomass burning indoors emits smoke equivalent to dozens of cigarettes per hour right inside living spaces.",
  },
  {
    id: "layers-electric",
    title: "Thermal layers & radiant electric heat",
    replaces: "Open wood/charcoal braziers or bonfires",
    impact: "Prevents ~4.5 kg CO₂/day & eliminates localized benzene/soot plumes",
    why: "Nighttime guard and courtyard fires sit directly inside the winter inversion layer, blanketing an entire block.",
  },
  {
    id: "metro-carpool",
    title: "Metro, bus, carpool, or midday cycling",
    replaces: "Solo fuel car or high-emission two-wheeler trips",
    impact: "Avoids ~2.4 kg CO₂/day & cuts neighborhood tailpipe NOₓ/PM2.5",
    why: "Cold-start winter engines run rich in fuel for the first 5 km, emitting concentrated soot on residential streets.",
  },
  {
    id: "compost-segregate",
    title: "Segregate & leaf-compost pit",
    replaces: "Burning dry winter leaves or household trash",
    impact: "Avoids ~1.8 kg CO₂/day & stops toxic dioxin/PM2.5 smoke",
    why: "Smoldering damp leaf piles burn at low temperatures, producing 10× more particulate smoke per kg than hot flames.",
  },
  {
    id: "led-celebration",
    title: "Warm LED string lights & projections",
    replaces: "Winter festival firecrackers",
    impact: "Prevents acute 400+ AQI spikes & heavy metal fallout",
    why: "Firecrackers inject barium, strontium, and perchlorate ultrafine dust into stagnant winter air that lingers for days.",
  },
  {
    id: "hedges-trees",
    title: "Native roadside hedges & tree drives",
    replaces: "Bare dusty verges & exposed soil",
    impact: "Traps 15–25% of roadside coarse dust & stabilizes soil moisture",
    why: "Dense evergreen shrubs at 1–2 m height act as living baffles that slow and capture resuspended road dust before it enters windows.",
  },
];

export interface CadrResult {
  volumeM3: number;
  recommendedCadrM3h: number;
  recommendedCadrCfm: number;
  diyFanUnits: number;
}

export function calculateCadr(
  lengthFt: number,
  widthFt: number,
  heightFt: number
): CadrResult {
  const safeL = Math.max(4, Math.min(60, lengthFt));
  const safeW = Math.max(4, Math.min(60, widthFt));
  const safeH = Math.max(7, Math.min(20, heightFt));

  const volumeFt3 = safeL * safeW * safeH;
  const volumeM3 = volumeFt3 * 0.0283168;
  // 4 air changes per hour (ACH)
  const recommendedCadrM3h = Math.round(volumeM3 * 4);
  const recommendedCadrCfm = Math.round(recommendedCadrM3h / 1.699);
  const diyFanUnits = Math.max(1, Math.ceil(recommendedCadrM3h / 300));

  return {
    volumeM3: Number(volumeM3.toFixed(1)),
    recommendedCadrM3h,
    recommendedCadrCfm,
    diyFanUnits,
  };
}

export const IMPACT_ACTIONS: ImpactAction[] = [
  {
    id: "n95_mask",
    label: "Fitted N95 / FFP2 mask outdoors",
    shortLabel: "N95 mask",
    costTag: "Low cost",
    exposureReductionFactor: 0.34,
    co2AvoidedKgPerDay: 0,
    formulaNote: "Filters ≥95% of outdoor PM2.5 during ~35% of daily awake hours spent commuting/outside → ~34% compounding dose drop.",
    mechanism: "Electrostatic melt-blown fibers capture sub-micron soot before it reaches deep alveoli.",
  },
  {
    id: "purifier_boxfan",
    label: "HEPA purifier or DIY MERV-13 box fan",
    shortLabel: "Purifier / box fan",
    costTag: "Low cost",
    exposureReductionFactor: 0.42,
    co2AvoidedKgPerDay: 0,
    formulaNote: "Cuts indoor PM2.5 by ~60% across ~70% of daily hours spent at home → ~42% compounding dose drop.",
    mechanism: "Continuous 4 ACH circulation pulls suspended indoor smog through pleated filter media.",
  },
  {
    id: "carpool_metro",
    label: "Carpool or metro commute",
    shortLabel: "Carpool / metro",
    costTag: "Saves fuel",
    exposureReductionFactor: 0.09,
    co2AvoidedKgPerDay: 2.4,
    formulaNote: "Replaces ~12 km solo cold-start vehicle commute (2.4 kg CO₂/day) & lowers personal traffic-plume dose by ~9%.",
    mechanism: "Removes tailpipe emissions inside residential zones and shifts exposure out of open roadside plumes.",
  },
  {
    id: "no_biomass_burn",
    label: "Zero leaf, waste, or wood burning",
    shortLabel: "No waste burning",
    costTag: "Free",
    exposureReductionFactor: 0.11,
    co2AvoidedKgPerDay: 1.8,
    formulaNote: "Prevents ~1.5 kg/day open biomass/leaf smoke (1.8 kg CO₂ eq/day) and removes hyper-local yard smoke spikes (~11% drop).",
    mechanism: "Low-temp smoldering waste produces dense local PM2.5 plumes right outside windows.",
  },
  {
    id: "clean_cooking",
    label: "Induction / LPG + exhaust cooking",
    shortLabel: "Induction / LPG",
    costTag: "Low cost",
    exposureReductionFactor: 0.14,
    co2AvoidedKgPerDay: 1.2,
    formulaNote: "Eliminates indoor kitchen smoke spikes (~14% daily exposure cut) and replaces solid fuel (~1.2 kg CO₂/day).",
    mechanism: "Clean combustion plus active venting stops ultrafine kitchen particles from lingering indoors.",
  },
  {
    id: "midday_shift",
    label: "Shift outdoor errands/play to midday",
    shortLabel: "Midday window",
    costTag: "Free",
    exposureReductionFactor: 0.16,
    co2AvoidedKgPerDay: 0,
    formulaNote: "Midday winter PM2.5 averages ~38% lower than dawn/evening peaks → ~16% compounding reduction on outdoor dose.",
    mechanism: "Uses daytime thermal mixing instead of fighting stagnant morning/night temperature inversions.",
  },
];

export interface SimulationResult {
  baselinePm25: number;
  simulatedPm25: number;
  baselineCigarettes: number;
  simulatedCigarettes: number;
  totalReductionPercent: number;
  co2AvoidedKgPerDay: number;
  breakdown: Array<{
    action: ImpactAction;
    stepBeforePm25: number;
    stepAfterPm25: number;
    pm25Removed: number;
  }>;
}

export function simulateImpact(
  profile: UserProfile,
  selectedIds: ImpactActionId[]
): SimulationResult {
  const outdoorPm25 = aqiToPm25(profile.aqi);
  // Realistic indoor infiltration baseline: ~72% for apartments, ~80% for independent houses, adjusted slightly by commute
  const homeFactor = profile.homeType === "apartment" ? 0.74 : 0.82;
  const commuteAdd =
    profile.commute === "two-wheeler"
      ? 1.12
      : profile.commute === "walk-cycle"
        ? 1.08
        : profile.commute === "bus-metro"
          ? 1.0
          : 0.94;

  const baselinePm25 = Number((outdoorPm25 * homeFactor * commuteAdd).toFixed(1));

  let currentPm25 = baselinePm25;
  let co2AvoidedKgPerDay = 0;
  const breakdown: SimulationResult["breakdown"] = [];

  for (const action of IMPACT_ACTIONS) {
    if (selectedIds.includes(action.id)) {
      const before = currentPm25;
      // Compounding multiplication: remaining = current * (1 - factor)
      const after = before * (1 - action.exposureReductionFactor);
      const removed = Number((before - after).toFixed(1));
      currentPm25 = after;
      co2AvoidedKgPerDay += action.co2AvoidedKgPerDay;
      breakdown.push({
        action,
        stepBeforePm25: Number(before.toFixed(1)),
        stepAfterPm25: Number(after.toFixed(1)),
        pm25Removed: removed,
      });
    }
  }

  const simulatedPm25 = Number(currentPm25.toFixed(1));
  const totalReductionPercent =
    baselinePm25 > 0
      ? Math.round(((baselinePm25 - simulatedPm25) / baselinePm25) * 100)
      : 0;

  return {
    baselinePm25,
    simulatedPm25,
    baselineCigarettes: pm25ToCigarettes(baselinePm25),
    simulatedCigarettes: pm25ToCigarettes(simulatedPm25),
    totalReductionPercent,
    co2AvoidedKgPerDay: Number(co2AvoidedKgPerDay.toFixed(1)),
    breakdown,
  };
}

const SYMPTOM_SCORE: Record<SymptomLevel, number> = {
  none: 0,
  mild: 1,
  moderate: 2,
  severe: 3,
};

export function symptomScoreToLabel(score: number): string {
  if (score < 0.5) return "None";
  if (score < 1.5) return "Mild";
  if (score < 2.5) return "Moderate";
  return "Severe";
}

export interface WeeklyReportSummary {
  count: number;
  avgAqi: number;
  avgSymptomScore: number;
  avgSymptomLabel: string;
  maskDays: number;
  maskRatePct: number;
  highAqiCount: number;
  highAqiAvgSymptom: number | null;
  cleanerCount: number;
  cleanerAvgSymptom: number | null;
}

export function computeWeeklyReport(
  logs: HealthLogEntry[],
  highAqiThreshold: number
): WeeklyReportSummary {
  const recent = [...logs]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);

  if (recent.length === 0) {
    return {
      count: 0,
      avgAqi: 0,
      avgSymptomScore: 0,
      avgSymptomLabel: "No data",
      maskDays: 0,
      maskRatePct: 0,
      highAqiCount: 0,
      highAqiAvgSymptom: null,
      cleanerCount: 0,
      cleanerAvgSymptom: null,
    };
  }

  const sumAqi = recent.reduce((acc, r) => acc + r.aqi, 0);
  const sumSym = recent.reduce((acc, r) => acc + SYMPTOM_SCORE[r.symptom], 0);
  const maskDays = recent.filter((r) => r.maskWorn).length;

  const highDays = recent.filter((r) => r.aqi >= highAqiThreshold);
  const cleanerDays = recent.filter((r) => r.aqi < highAqiThreshold);

  const highAqiAvgSymptom =
    highDays.length > 0
      ? Number(
          (
            highDays.reduce((a, r) => a + SYMPTOM_SCORE[r.symptom], 0) /
            highDays.length
          ).toFixed(2)
        )
      : null;

  const cleanerAvgSymptom =
    cleanerDays.length > 0
      ? Number(
          (
            cleanerDays.reduce((a, r) => a + SYMPTOM_SCORE[r.symptom], 0) /
            cleanerDays.length
          ).toFixed(2)
        )
      : null;

  const avgSymptomScore = Number((sumSym / recent.length).toFixed(2));

  return {
    count: recent.length,
    avgAqi: Math.round(sumAqi / recent.length),
    avgSymptomScore,
    avgSymptomLabel: symptomScoreToLabel(avgSymptomScore),
    maskDays,
    maskRatePct: Math.round((maskDays / recent.length) * 100),
    highAqiCount: highDays.length,
    highAqiAvgSymptom,
    cleanerCount: cleanerDays.length,
    cleanerAvgSymptom,
  };
}

export function generateAdvisory(
  audience: AdvisoryAudience,
  profile: UserProfile
): { subject: string; body: string } {
  const { city, aqi } = profile;
  const level = getAqiLevelInfo(aqi);
  const pm25 = aqiToPm25(aqi);
  const cigs = pm25ToCigarettes(pm25);

  if (audience === "school") {
    const outdoorRule =
      aqi > 250
        ? "Move all morning assembly, sports, and recess activities strictly indoors."
        : aqi > 150
          ? "Cancel dawn outdoor assemblies; limit brief outdoor play to 12:30–14:30 only for non-sensitive students."
          : "Outdoor recess may proceed; monitor students with asthma or cough.";
    return {
      subject: `Winter Air Advisory for ${city} — AQI ${aqi} (${level.label})`,
      body: `Dear Parents & Staff,\n\nToday's local air quality in ${city} is AQI ${aqi} (${level.label}, ~${pm25} µg/m³ PM2.5, roughly ${cigs} cigarettes/day equivalent).\n\nSchool precautions for today:\n1. Outdoor schedule: ${outdoorRule}\n2. Commute & drop-off: Please turn off car engines while waiting at the school gate and equip children with well-fitted N95/KF94 masks during morning/evening transit.\n3. Classrooms: Doors and windows will remain closed during morning/evening inversion peaks and aired briefly at midday.\n4. Sensitive students: Children with asthma or wheezing should keep their prescribed inhalers in their school bag and inform their class teacher.\n\nEducational note: Air quality metrics are shared for preventive awareness; consult a pediatrician for any medical concerns.`,
    };
  }

  if (audience === "workplace") {
    const commuteRule =
      aqi > 200
        ? "Encourage remote work where feasible, or stagger arrival windows toward midday (11:00–15:00) to avoid dawn smog peaks."
        : "Encourage carpooling, metro transit, and N95 use during peak rush-hour commutes.";
    return {
      subject: `Workplace Clean-Air Update (${city}) — AQI ${aqi} (${level.label})`,
      body: `Hi Team,\n\nAir quality in ${city} today is at AQI ${aqi} (${level.label}, ~${pm25} µg/m³ PM2.5).\n\nRecommended workplace measures:\n1. Flexible commute: ${commuteRule}\n2. Indoor air: Keep lobby and exterior doors closed, run HVAC/air purifiers continuously, and avoid burning incense or aerosol sprays indoors.\n3. Outdoor breaks: Shift outdoor walks or errands to 12:30–15:30 when winter thermal dispersion is highest.\n4. Support: Employees with respiratory sensitivities or elder care responsibilities may opt for remote work on high-AQI days.\n\nNote: These guidelines are preventive educational recommendations, not medical advice.`,
    };
  }

  return {
    subject: `Resident Clean-Air Notice — ${city} AQI ${aqi} (${level.label})`,
    body: `Dear Residents,\n\nWith ${city} currently at AQI ${aqi} (${level.label}, ~${pm25} µg/m³ PM2.5), cold winter air is trapping fine smoke close to our building.\n\nCommunity steps we can take together today:\n1. Zero open burning: Remind security and housekeeping staff not to burn dry leaves, cardboard, or nighttime bonfires inside or outside the perimeter.\n2. Gate & parking discipline: Switch off idling engines at entry gates and basement ramps.\n3. Home airing window: Keep windows shut at dawn and after 17:30; ventilate briefly between 13:00 and 15:00.\n4. Dry sweeping pause: Request wet-mopping or water sprinkling on dusty driveways rather than dry brooming.\n5. Neighbor care: Check in on elders, toddlers, and asthma-sensitive households on the block.\n\nShared for community wellness; please consult a doctor for individual health advice.`,
  };
}
