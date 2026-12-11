import { formatMinutes, normalizeMinutes, parseTimeToMinutes } from "./time.ts";

export interface CaffeineCutoffResult {
  bedtimeMinutes: number;
  bedtime: string;
  halfLifeHours: number;
  thresholdFraction: number;
  halfLivesElapsed: number;
  hoursBeforeBed: number;
  minutesBeforeBed: number;
  cutoffMinutes: number;
  cutoffTime: string;
}

/**
 * First-order exponential decay fraction of caffeine remaining after elapsed hours:
 *   remainingFraction(t) = 0.5 ^ (t / halfLifeHours)
 */
export function caffeineRemainingFraction(hoursElapsed: number, halfLifeHours = 5): number {
  if (!Number.isFinite(hoursElapsed) || hoursElapsed < 0) {
    throw new RangeError(`hoursElapsed must be a finite number >= 0, received ${String(hoursElapsed)}`);
  }
  if (!Number.isFinite(halfLifeHours) || halfLifeHours <= 0) {
    throw new RangeError(`halfLifeHours must be a finite number > 0, received ${String(halfLifeHours)}`);
  }
  return 0.5 ** (hoursElapsed / halfLifeHours);
}

/**
 * First-order exponential decay caffeine amount (mg) remaining after elapsed hours:
 *   remainingMg(t) = doseMg * 0.5 ^ (t / halfLifeHours)
 */
export function caffeineRemainingMg(doseMg: number, hoursElapsed: number, halfLifeHours = 5): number {
  if (!Number.isFinite(doseMg) || doseMg < 0) {
    throw new RangeError(`doseMg must be a finite number >= 0, received ${String(doseMg)}`);
  }
  return doseMg * caffeineRemainingFraction(hoursElapsed, halfLifeHours);
}

/**
 * Calculate the latest caffeine cutoff time before bedtime using first-order exponential decay:
 *   hoursBeforeBed = halfLifeHours * log2(1 / thresholdFraction)
 *
 * Defaults reflect a typical adult half-life of 5 hours and 25% remaining threshold (2 half-lives = 10 h).
 * Pass thresholdFraction = 0.33 for an ~8-hour clearance window at 5h half-life, or halfLifeHours = 9
 * for slower CYP1A2 clearance (e.g. pregnancy or oral contraceptives).
 *
 * Basis: Drake et al. (2013); Gardiner et al. (2023); Grzegorzewski et al. (2022).
 */
export function caffeineCutoff(
  bedtimeMinutes: number,
  halfLifeHours = 5,
  thresholdFraction = 0.25
): CaffeineCutoffResult {
  const validBedtime = parseTimeToMinutes(bedtimeMinutes, "bedtimeMinutes");

  if (!Number.isFinite(halfLifeHours) || halfLifeHours <= 0) {
    throw new RangeError(`halfLifeHours must be a finite number > 0, received ${String(halfLifeHours)}`);
  }
  if (!Number.isFinite(thresholdFraction) || thresholdFraction <= 0 || thresholdFraction >= 1) {
    throw new RangeError(
      `thresholdFraction must be strictly between 0 and 1, received ${String(thresholdFraction)}`
    );
  }

  const halfLivesElapsed = Math.log2(1 / thresholdFraction);
  const hoursBeforeBed = halfLifeHours * halfLivesElapsed;
  const minutesBeforeBed = Math.round(hoursBeforeBed * 60);
  const cutoffMinutes = normalizeMinutes(Math.round(validBedtime - minutesBeforeBed));

  return {
    bedtimeMinutes: validBedtime,
    bedtime: formatMinutes(validBedtime),
    halfLifeHours,
    thresholdFraction,
    halfLivesElapsed,
    hoursBeforeBed,
    minutesBeforeBed,
    cutoffMinutes,
    cutoffTime: formatMinutes(cutoffMinutes),
  };
}
