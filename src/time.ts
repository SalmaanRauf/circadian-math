export const MINUTES_PER_DAY = 1440;

/**
 * Normalize an arbitrary minute value into the half-open [0, 1440) range.
 */
export function normalizeMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) {
    throw new RangeError(`Expected finite minutes, received ${String(minutes)}`);
  }
  const wrapped = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return wrapped === MINUTES_PER_DAY ? 0 : wrapped;
}

/**
 * Format minutes from midnight as a 24-hour "HH:MM" clock string.
 */
export function formatMinutes(minutes: number): string {
  const rounded = normalizeMinutes(Math.round(minutes));
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

/**
 * Parse either minutes from midnight ([0, 1440)) or a 24-hour "HH:MM" string
 * into minutes from midnight.
 */
export function parseTimeToMinutes(value: number | string, label = "time"): number {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0 || value >= MINUTES_PER_DAY) {
      throw new RangeError(
        `${label} must be a finite number of minutes in [0, 1440), received ${String(value)}`
      );
    }
    return value;
  }

  if (typeof value === "string") {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
    if (!match) {
      throw new RangeError(
        `${label} string must be formatted as 24-hour "HH:MM" (00:00 to 23:59), received "${value}"`
      );
    }
    return Number(match[1]) * 60 + Number(match[2]);
  }

  throw new TypeError(`${label} must be a number of minutes or "HH:MM" string`);
}

/**
 * Shortest signed circular difference (target - origin) on a 24-hour clock in [-720, 720].
 */
export function circularDifferenceMinutes(originMinutes: number, targetMinutes: number): number {
  const diff = normalizeMinutes(targetMinutes - originMinutes);
  return diff > MINUTES_PER_DAY / 2 ? diff - MINUTES_PER_DAY : diff;
}
