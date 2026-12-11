export const CLINICAL_MINIMUM_LUX = 2500;
export const STANDARD_PROTOCOL_LUX = 10000;
export const STANDARD_PROTOCOL_MINUTES = 30;

export function lampEffectiveLux(ratedLux, ratedDistanceInches, actualDistanceInches) {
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
