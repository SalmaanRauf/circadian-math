import { formatMinutes, normalizeMinutes } from "./time.ts";

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const SUNRISE_ZENITH_DEG = 90.833; // -0.833 deg solar altitude (refraction + solar radius)
const CIVIL_TWILIGHT_ZENITH_DEG = 96.0; // -6.0 deg solar altitude

export type SolarDayStatus = "normal" | "polar_day" | "polar_night";

export interface SolarTimesOptions {
  /**
   * IANA time zone name (e.g. "America/Indiana/Indianapolis", "America/New_York").
   * When omitted and utcOffsetMinutes is omitted, times are returned in UTC (offset 0).
   */
  timeZone?: string;
  /**
   * Explicit UTC offset in minutes (east positive, e.g. -300 for EST / UTC-5).
   * Takes precedence over timeZone if both are passed.
   */
  utcOffsetMinutes?: number;
}

export interface SolarTimesResult {
  date: string;
  lat: number;
  lon: number;
  timeZone: string | null;
  utcOffsetMinutes: number;
  status: SolarDayStatus;
  civilDawnMinutes: number | null;
  sunriseMinutes: number | null;
  solarNoonMinutes: number;
  sunsetMinutes: number | null;
  civilDuskMinutes: number | null;
  daylightMinutes: number;
  daylightHours: number;
  civilDawn: string | null;
  sunrise: string | null;
  solarNoon: string;
  sunset: string | null;
  civilDusk: string | null;
  solarDeclinationDeg: number;
  equationOfTimeMinutes: number;
}

interface CalendarDate {
  year: number;
  month: number;
  day: number;
  iso: string;
}

function parseCalendarDate(input: Date | string): CalendarDate {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new RangeError("date must be a valid Date instance");
    }
    const year = input.getUTCFullYear();
    const month = input.getUTCMonth() + 1;
    const day = input.getUTCDate();
    return {
      year,
      month,
      day,
      iso: `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    };
  }

  if (typeof input === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
    if (!match) {
      throw new RangeError(`date string must be formatted as "YYYY-MM-DD", received "${input}"`);
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const check = new Date(Date.UTC(year, month - 1, day));
    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() + 1 !== month ||
      check.getUTCDate() !== day
    ) {
      throw new RangeError(`Invalid calendar date "${input}"`);
    }
    return { year, month, day, iso: input.trim() };
  }

  throw new TypeError('date must be a Date instance or "YYYY-MM-DD" string');
}

function resolveTimeZoneOffsetMinutes(year: number, month: number, day: number, timeZone: string): number {
  const probe = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(formatter.formatToParts(probe).map((part) => [part.type, part.value]));
  const hour = parts.hour === "24" ? 0 : Number(parts.hour);
  const localAsUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    hour,
    Number(parts.minute),
    Number(parts.second)
  );
  return Math.round((localAsUtc - probe.getTime()) / 60000);
}

function julianDayAtUtcMidnight(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

interface HourAngleEvaluation {
  status: SolarDayStatus;
  hourAngleDeg: number | null;
}

function solveHourAngleDeg(latDeg: number, declRad: number, zenithDeg: number): HourAngleEvaluation {
  const minAltitudeDeg = 90 - zenithDeg;
  if (Math.abs(latDeg) >= 89.9999) {
    const poleAltitudeDeg = latDeg > 0 ? declRad * RAD2DEG : -declRad * RAD2DEG;
    return poleAltitudeDeg >= minAltitudeDeg
      ? { status: "polar_day", hourAngleDeg: null }
      : { status: "polar_night", hourAngleDeg: null };
  }

  const latRad = latDeg * DEG2RAD;
  const cosH =
    Math.cos(zenithDeg * DEG2RAD) / (Math.cos(latRad) * Math.cos(declRad)) -
    Math.tan(latRad) * Math.tan(declRad);

  if (cosH > 1) {
    return { status: "polar_night", hourAngleDeg: null };
  }
  if (cosH < -1) {
    return { status: "polar_day", hourAngleDeg: null };
  }
  return { status: "normal", hourAngleDeg: Math.acos(cosH) * RAD2DEG };
}

/**
 * Compute deterministic solar event times for a given latitude, longitude, and date
 * using the NOAA Solar Position equations (-0.833 deg apparent sunrise/sunset, -6 deg civil twilight).
 *
 * Basis: NOAA Global Monitoring Laboratory Solar Calculations; U.S. Naval Observatory definitions.
 */
export function solarTimes(
  lat: number,
  lon: number,
  date: Date | string,
  options: SolarTimesOptions = {}
): SolarTimesResult {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new RangeError(`lat must be a finite number between -90 and 90, received ${String(lat)}`);
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new RangeError(`lon must be a finite number between -180 and 180, received ${String(lon)}`);
  }

  const parsedDate = parseCalendarDate(date);

  let utcOffsetMinutes = 0;
  let timeZone: string | null = null;

  if (options.utcOffsetMinutes !== undefined) {
    if (
      !Number.isFinite(options.utcOffsetMinutes) ||
      options.utcOffsetMinutes < -840 ||
      options.utcOffsetMinutes > 840
    ) {
      throw new RangeError(
        `utcOffsetMinutes must be a finite number between -840 and 840, received ${String(options.utcOffsetMinutes)}`
      );
    }
    utcOffsetMinutes = options.utcOffsetMinutes;
    timeZone = options.timeZone ?? null;
  } else if (options.timeZone !== undefined) {
    utcOffsetMinutes = resolveTimeZoneOffsetMinutes(
      parsedDate.year,
      parsedDate.month,
      parsedDate.day,
      options.timeZone
    );
    timeZone = options.timeZone;
  }

  // Evaluate NOAA ephemeris at local solar noon approximation for the calendar date
  const jdMidnight = julianDayAtUtcMidnight(parsedDate.year, parsedDate.month, parsedDate.day);
  const jdLocalNoon = jdMidnight + 0.5 - utcOffsetMinutes / 1440;
  const t = (jdLocalNoon - 2451545.0) / 36525.0;

  // Geometric mean longitude (deg) and mean anomaly (deg)
  const l0 = (((280.46646 + t * (36000.76983 + 0.0003032 * t)) % 360) + 360) % 360;
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);

  const mRad = m * DEG2RAD;
  const c =
    Math.sin(mRad) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * mRad) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * mRad) * 0.000289;

  const trueLong = l0 + c;
  const omega = 125.04 - 1934.136 * t;
  const apparentLong = trueLong - 0.00569 - 0.00478 * Math.sin(omega * DEG2RAD);

  const meanObliquity =
    23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const correctedObliquity = meanObliquity + 0.00256 * Math.cos(omega * DEG2RAD);

  const declRad = Math.asin(
    Math.sin(correctedObliquity * DEG2RAD) * Math.sin(apparentLong * DEG2RAD)
  );
  const solarDeclinationDeg = Number((declRad * RAD2DEG).toFixed(4));

  const y = Math.tan((correctedObliquity / 2) * DEG2RAD) ** 2;
  const l0Rad = l0 * DEG2RAD;
  const equationOfTimeMinutes =
    4 *
    RAD2DEG *
    (y * Math.sin(2 * l0Rad) -
      2 * e * Math.sin(mRad) +
      4 * e * y * Math.sin(mRad) * Math.cos(2 * l0Rad) -
      0.5 * y * y * Math.sin(4 * l0Rad) -
      1.25 * e * e * Math.sin(2 * mRad));

  const solarNoonRaw = 720 - 4 * lon - equationOfTimeMinutes + utcOffsetMinutes;
  const solarNoonMinutes = normalizeMinutes(Math.round(solarNoonRaw));

  const sunEval = solveHourAngleDeg(lat, declRad, SUNRISE_ZENITH_DEG);
  const civilEval = solveHourAngleDeg(lat, declRad, CIVIL_TWILIGHT_ZENITH_DEG);

  let sunriseMinutes: number | null = null;
  let sunsetMinutes: number | null = null;
  let daylightMinutes = 0;

  if (sunEval.status === "normal" && sunEval.hourAngleDeg !== null) {
    const sunriseRaw = solarNoonRaw - 4 * sunEval.hourAngleDeg;
    const sunsetRaw = solarNoonRaw + 4 * sunEval.hourAngleDeg;
    sunriseMinutes = normalizeMinutes(Math.round(sunriseRaw));
    sunsetMinutes = normalizeMinutes(Math.round(sunsetRaw));
    daylightMinutes = Math.round(sunsetRaw) - Math.round(sunriseRaw);
  } else if (sunEval.status === "polar_day") {
    daylightMinutes = 1440;
  } else {
    daylightMinutes = 0;
  }

  let civilDawnMinutes: number | null = null;
  let civilDuskMinutes: number | null = null;
  if (civilEval.status === "normal" && civilEval.hourAngleDeg !== null) {
    civilDawnMinutes = normalizeMinutes(Math.round(solarNoonRaw - 4 * civilEval.hourAngleDeg));
    civilDuskMinutes = normalizeMinutes(Math.round(solarNoonRaw + 4 * civilEval.hourAngleDeg));
  }

  return {
    date: parsedDate.iso,
    lat,
    lon,
    timeZone,
    utcOffsetMinutes,
    status: sunEval.status,
    civilDawnMinutes,
    sunriseMinutes,
    solarNoonMinutes,
    sunsetMinutes,
    civilDuskMinutes,
    daylightMinutes,
    daylightHours: Number((daylightMinutes / 60).toFixed(2)),
    civilDawn: civilDawnMinutes === null ? null : formatMinutes(civilDawnMinutes),
    sunrise: sunriseMinutes === null ? null : formatMinutes(sunriseMinutes),
    solarNoon: formatMinutes(solarNoonMinutes),
    sunset: sunsetMinutes === null ? null : formatMinutes(sunsetMinutes),
    civilDusk: civilDuskMinutes === null ? null : formatMinutes(civilDuskMinutes),
    solarDeclinationDeg,
    equationOfTimeMinutes: Number(equationOfTimeMinutes.toFixed(3)),
  };
}
