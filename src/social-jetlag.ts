import {
  circularDifferenceMinutes,
  formatMinutes,
  MINUTES_PER_DAY,
  normalizeMinutes,
  parseTimeToMinutes,
} from "./time.ts";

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

function circularSleepDuration(onsetMinutes: number, wakeMinutes: number, label: string): number {
  const duration = normalizeMinutes(wakeMinutes - onsetMinutes);
  if (duration === 0) {
    throw new RangeError(`${label} sleep onset and wake time cannot be identical (0-minute duration)`);
  }
  return duration;
}

function classifyChronotype(msfscMinutes: number): ChronotypeBand {
  // Shift evening midpoints (>= 18:00) below 0 so early larks (e.g. 23:30 or 01:30) classify as "early"
  const shifted = msfscMinutes >= 1080 ? msfscMinutes - MINUTES_PER_DAY : msfscMinutes;
  if (shifted < 150) return "early"; // before 02:30
  if (shifted < 210) return "moderately-early"; // 02:30 to 03:29
  if (shifted < 300) return "intermediate"; // 03:30 to 04:59
  if (shifted < 360) return "moderately-late"; // 05:00 to 05:59
  return "late"; // 06:00 or later
}

function classifySocialJetlag(sjlHours: number): SocialJetlagCategory {
  if (sjlHours < 1) return "aligned";
  if (sjlHours <= 2) return "moderate";
  return "large";
}

/**
 * Compute Roenneberg Munich ChronoType Questionnaire (MCTQ) sleep midpoints (MSW, MSF, MSFsc)
 * and circular Social Jetlag (SJL = |MSF - MSW|).
 *
 * Accepts clock times either as minutes from midnight in [0, 1440) (e.g. 1380 for 23:00, 420 for 07:00)
 * or as 24-hour "HH:MM" strings (e.g. "23:00", "07:00").
 *
 * When free-day sleep duration (SDf) exceeds workday sleep duration (SDw), MSFsc corrects for
 * weekend oversleep: MSFsc = MSF - 0.5 * (SDf - SDweek) = freeSleepOnset + 0.5 * SDweek.
 *
 * Basis: Roenneberg et al. (2003, 2004, 2019); Wittmann et al. (2006); Taylor et al. (2008).
 */
export function socialJetlag(
  workSleepOnset: number | string,
  workWake: number | string,
  freeSleepOnset: number | string,
  freeWake: number | string,
  workDaysPerWeek = 5
): SocialJetlagResult {
  const workOnsetMin = parseTimeToMinutes(workSleepOnset, "workSleepOnset");
  const workWakeMin = parseTimeToMinutes(workWake, "workWake");
  const freeOnsetMin = parseTimeToMinutes(freeSleepOnset, "freeSleepOnset");
  const freeWakeMin = parseTimeToMinutes(freeWake, "freeWake");

  if (!Number.isFinite(workDaysPerWeek) || workDaysPerWeek <= 0 || workDaysPerWeek >= 7) {
    throw new RangeError(
      `workDaysPerWeek must be strictly between 0 and 7, received ${String(workDaysPerWeek)}`
    );
  }

  const workSleepDurationMinutes = circularSleepDuration(workOnsetMin, workWakeMin, "workday");
  const freeSleepDurationMinutes = circularSleepDuration(freeOnsetMin, freeWakeMin, "free-day");
  const weeklyAverageDurationMinutes =
    (workSleepDurationMinutes * workDaysPerWeek +
      freeSleepDurationMinutes * (7 - workDaysPerWeek)) /
    7;

  const mswMinutes = normalizeMinutes(workOnsetMin + workSleepDurationMinutes / 2);
  const msfMinutes = normalizeMinutes(freeOnsetMin + freeSleepDurationMinutes / 2);
  const msfscMinutes =
    freeSleepDurationMinutes > workSleepDurationMinutes
      ? normalizeMinutes(freeOnsetMin + weeklyAverageDurationMinutes / 2)
      : msfMinutes;

  const signedSjlMinutes = circularDifferenceMinutes(mswMinutes, msfMinutes);
  const sjlMinutes = Math.abs(signedSjlMinutes);
  const signedSjlHours = signedSjlMinutes / 60;
  const sjlHours = sjlMinutes / 60;

  return {
    workSleepDurationMinutes,
    workSleepDurationHours: Number((workSleepDurationMinutes / 60).toFixed(4)),
    freeSleepDurationMinutes,
    freeSleepDurationHours: Number((freeSleepDurationMinutes / 60).toFixed(4)),
    weeklyAverageDurationMinutes: Number(weeklyAverageDurationMinutes.toFixed(4)),
    weeklyAverageDurationHours: Number((weeklyAverageDurationMinutes / 60).toFixed(4)),
    mswMinutes,
    mswTime: formatMinutes(mswMinutes),
    msfMinutes,
    msfTime: formatMinutes(msfMinutes),
    msfscMinutes: Number(msfscMinutes.toFixed(4)),
    msfscTime: formatMinutes(msfscMinutes),
    signedSjlMinutes,
    signedSjlHours: Number(signedSjlHours.toFixed(4)),
    sjlMinutes,
    sjlHours: Number(sjlHours.toFixed(4)),
    category: classifySocialJetlag(sjlHours),
    chronotype: classifyChronotype(msfscMinutes),
  };
}
