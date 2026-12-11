import {
  circularDifferenceMinutes,
  formatMinutes,
  MINUTES_PER_DAY,
  normalizeMinutes,
  parseTimeToMinutes,
} from "./time.js";

function circularSleepDuration(onsetMinutes, wakeMinutes, label) {
  const duration = normalizeMinutes(wakeMinutes - onsetMinutes);
  if (duration === 0) {
    throw new RangeError(`${label} sleep onset and wake time cannot be identical (0-minute duration)`);
  }
  return duration;
}

function classifyChronotype(msfscMinutes) {
  const shifted = msfscMinutes >= 1080 ? msfscMinutes - MINUTES_PER_DAY : msfscMinutes;
  if (shifted < 150) return "early";
  if (shifted < 210) return "moderately-early";
  if (shifted < 300) return "intermediate";
  if (shifted < 360) return "moderately-late";
  return "late";
}

function classifySocialJetlag(sjlHours) {
  if (sjlHours < 1) return "aligned";
  if (sjlHours <= 2) return "moderate";
  return "large";
}

export function socialJetlag(
  workSleepOnset,
  workWake,
  freeSleepOnset,
  freeWake,
  workDaysPerWeek = 5
) {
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
