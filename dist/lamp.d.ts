export declare const CLINICAL_MINIMUM_LUX = 2500;
export declare const STANDARD_PROTOCOL_LUX = 10000;
export declare const STANDARD_PROTOCOL_MINUTES = 30;

export interface LampEffectiveLuxResult {
  ratedLux: number;
  ratedDistanceInches: number;
  actualDistanceInches: number;
  distanceRatio: number;
  effectiveLux: number;
  equivalentMinutesAt10000Lux: number;
  clampedSessionMinutes: number;
  meetsClinicalMinimum: boolean;
  distanceFor10000LuxInches: number;
}

export declare function lampEffectiveLux(
  ratedLux: number,
  ratedDistanceInches: number,
  actualDistanceInches: number
): LampEffectiveLuxResult;
