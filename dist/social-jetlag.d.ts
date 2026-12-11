export type SocialJetlagCategory = "aligned" | "moderate" | "large";
export type ChronotypeBand =
  | "early"
  | "moderately-early"
  | "intermediate"
  | "moderately-late"
  | "late";

export interface SocialJetlagResult {
  workSleepDurationMinutes: number;
  workSleepDurationHours: number;
  freeSleepDurationMinutes: number;
  freeSleepDurationHours: number;
  weeklyAverageDurationMinutes: number;
  weeklyAverageDurationHours: number;
  mswMinutes: number;
  mswTime: string;
  msfMinutes: number;
  msfTime: string;
  msfscMinutes: number;
  msfscTime: string;
  signedSjlMinutes: number;
  signedSjlHours: number;
  sjlMinutes: number;
  sjlHours: number;
  category: SocialJetlagCategory;
  chronotype: ChronotypeBand;
}

export declare function socialJetlag(
  workSleepOnset: number | string,
  workWake: number | string,
  freeSleepOnset: number | string,
  freeWake: number | string,
  workDaysPerWeek?: number
): SocialJetlagResult;
