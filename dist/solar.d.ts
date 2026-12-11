export type SolarDayStatus = "normal" | "polar_day" | "polar_night";

export interface SolarTimesOptions {
  timeZone?: string;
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

export declare function solarTimes(
  lat: number,
  lon: number,
  date: Date | string,
  options?: SolarTimesOptions
): SolarTimesResult;
