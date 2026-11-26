export type AppTab =
  | "today"
  | "home"
  | "impact"
  | "ask"
  | "community"
  | "report";

export type HomeType = "apartment" | "independent";
export type CommuteType = "two-wheeler" | "car" | "bus-metro" | "walk-cycle";
export type AqiLevelKey =
  | "good"
  | "moderate"
  | "unhealthy"
  | "very-unhealthy"
  | "hazardous";

export type SymptomLevel = "none" | "mild" | "moderate" | "severe";
export type AdvisoryAudience = "school" | "workplace" | "society";
export type AiLanguage =
  | "English"
  | "Hindi"
  | "Telugu"
  | "Tamil"
  | "Bengali"
  | "Marathi";

export interface HouseholdMembers {
  adults: number;
  kids: number;
  elders: number;
  asthmaSensitive: number;
}

export interface UserProfile {
  city: string;
  aqi: number;
  alertLimit: number;
  homeType: HomeType;
  commute: CommuteType;
  household: HouseholdMembers;
}

export interface PlanItem {
  id: string;
  slot: string;
  title: string;
  action: string;
  why: string;
  isFamilySafety?: boolean;
}

export interface HourlyAqiPoint {
  hour: number;
  label: string;
  estimatedAqi: number;
  tier: "cleanest" | "moderate" | "peak";
  note: string;
}

export type ImpactActionId =
  | "n95_mask"
  | "purifier_boxfan"
  | "carpool_metro"
  | "no_biomass_burn"
  | "clean_cooking"
  | "midday_shift";

export interface ImpactAction {
  id: ImpactActionId;
  label: string;
  shortLabel: string;
  costTag: string;
  exposureReductionFactor: number; // e.g. 0.42 means 42% compounding reduction
  co2AvoidedKgPerDay: number;
  formulaNote: string;
  mechanism: string;
}

export interface CommunityPledge {
  id: string;
  neighborName: string;
  blockArea: string;
  actions: ImpactActionId[];
  co2AvoidedKgPerDay: number;
  createdAt: string;
  isOwnHousehold?: boolean;
}

export interface HealthLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  aqi: number;
  symptom: SymptomLevel;
  maskWorn: boolean;
  note: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  language: AiLanguage;
  timestamp: string;
}
