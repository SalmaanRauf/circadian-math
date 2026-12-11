import { formatMinutes, normalizeMinutes, parseTimeToMinutes } from "./time.js";

export function caffeineRemainingFraction(hoursElapsed, halfLifeHours = 5) {
  if (!Number.isFinite(hoursElapsed) || hoursElapsed < 0) {
    throw new RangeError(`hoursElapsed must be a finite number >= 0, received ${String(hoursElapsed)}`);
  }
  if (!Number.isFinite(halfLifeHours) || halfLifeHours <= 0) {
    throw new RangeError(`halfLifeHours must be a finite number > 0, received ${String(halfLifeHours)}`);
  }
  return 0.5 ** (hoursElapsed / halfLifeHours);
}

export function caffeineRemainingMg(doseMg, hoursElapsed, halfLifeHours = 5) {
  if (!Number.isFinite(doseMg) || doseMg < 0) {
    throw new RangeError(`doseMg must be a finite number >= 0, received ${String(doseMg)}`);
  }
  return doseMg * caffeineRemainingFraction(hoursElapsed, halfLifeHours);
}

export function caffeineCutoff(bedtimeMinutes, halfLifeHours = 5, thresholdFraction = 0.25) {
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
