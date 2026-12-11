export const CLINICAL_MINIMUM_LUX = 2500;
export const STANDARD_PROTOCOL_LUX = 10000;
export const STANDARD_PROTOCOL_MINUTES = 30;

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

/**
 * Estimate eye-level illuminance from a bright light therapy lamp using the inverse-square law:
 *   effectiveLux = ratedLux * (ratedDistanceInches / actualDistanceInches)^2
 *
 * Also computes equivalent session duration relative to a standard 30-minute 10,000-lux session
 * (clamped to 10-120 minutes) and flags whether sitting illuminance reaches the 2,500-lux clinical floor.
 *
 * Note: Point-source inverse-square approximation; very wide diffused panels fall off slightly slower
 * in the extreme near field.
 *
 * Basis: Terman & Terman (2005); Pjrek et al. (2020).
 */
export function lampEffectiveLux(
  ratedLux: number,
  ratedDistanceInches: number,
  actualDistanceInches: number
): LampEffectiveLuxResult {
  if (!Number.isFinite(ratedLux) || ratedLux <= 0) {
    throw new RangeError(`ratedLux must be a finite number > 0, received ${String(ratedLux)}`);
  }
  if (!Number.isFinite(ratedDistanceInches) || ratedDistanceInches <= 0) {
    throw new RangeError(
      `ratedDistanceInches must be a finite number > 0, received ${String(ratedDistanceInches)}`
    );
  }
  if (!Number.isFinite(actualDistanceInches) || actualDistanceInches <= 0) {
    throw new RangeError(
      `actualDistanceInches must be a finite number > 0, received ${String(actualDistanceInches)}`
    );
  }

  const distanceRatio = ratedDistanceInches / actualDistanceInches;
  const effectiveLux = ratedLux * distanceRatio * distanceRatio;
  const equivalentMinutesAt10000Lux =
    STANDARD_PROTOCOL_MINUTES * (STANDARD_PROTOCOL_LUX / effectiveLux);
  const clampedSessionMinutes = Math.min(120, Math.max(10, Math.round(equivalentMinutesAt10000Lux)));
  const distanceFor10000LuxInches =
    ratedDistanceInches * Math.sqrt(ratedLux / STANDARD_PROTOCOL_LUX);

  return {
    ratedLux,
    ratedDistanceInches,
    actualDistanceInches,
    distanceRatio,
    effectiveLux,
    equivalentMinutesAt10000Lux,
    clampedSessionMinutes,
    meetsClinicalMinimum: effectiveLux >= CLINICAL_MINIMUM_LUX,
    distanceFor10000LuxInches,
  };
}
