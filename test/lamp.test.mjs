import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { lampEffectiveLux } from "../dist/index.js";

describe("lampEffectiveLux (Inverse-Square Law)", () => {
  it("follows exact inverse-square attenuation when distance doubles or halves", () => {
    // Doubling distance from 12" to 24" cuts 10,000 lux to exactly 2,500 lux
    const doubled = lampEffectiveLux(10000, 12, 24);
    assert.equal(doubled.effectiveLux, 2500);
    assert.equal(doubled.distanceRatio, 0.5);
    assert.equal(doubled.equivalentMinutesAt10000Lux, 120);
    assert.equal(doubled.clampedSessionMinutes, 120);
    assert.equal(doubled.meetsClinicalMinimum, true);
    assert.equal(doubled.distanceFor10000LuxInches, 12);

    // At rated distance (12"), effective lux equals rated lux and session is 30 min
    const rated = lampEffectiveLux(10000, 12, 12);
    assert.equal(rated.effectiveLux, 10000);
    assert.equal(rated.equivalentMinutesAt10000Lux, 30);
    assert.equal(rated.clampedSessionMinutes, 30);
    assert.equal(rated.meetsClinicalMinimum, true);

    // Halving distance from 12" to 6" quadruples illuminance
    const halved = lampEffectiveLux(10000, 12, 6);
    assert.equal(halved.effectiveLux, 40000);
    assert.equal(halved.clampedSessionMinutes, 10); // clamped at 10-min lower bound
  });

  it("flags lamps below the 2,500 lux clinical threshold at sitting distance", () => {
    // 10,000 lux rated at 10", sitting 24" away -> 10000 * (10/24)^2 = 1736.11 lux
    const tooFar = lampEffectiveLux(10000, 10, 24);
    assert.ok(Math.abs(tooFar.effectiveLux - 1736.1111) < 0.01);
    assert.equal(tooFar.meetsClinicalMinimum, false);
    assert.equal(tooFar.clampedSessionMinutes, 120); // clamped at 120-min upper bound
  });

  it("computes distanceFor10000LuxInches for lamps rated below or above 10,000 lux", () => {
    // A 2,500-lux lamp rated at 24" reaches 10,000 lux at 12"
    const res = lampEffectiveLux(2500, 24, 24);
    assert.equal(res.distanceFor10000LuxInches, 12);
  });

  it("throws RangeError for non-positive or non-finite values", () => {
    assert.throws(() => lampEffectiveLux(0, 12, 18), RangeError);
    assert.throws(() => lampEffectiveLux(10000, -12, 18), RangeError);
    assert.throws(() => lampEffectiveLux(10000, 12, 0), RangeError);
    assert.throws(() => lampEffectiveLux(Number.NaN, 12, 18), RangeError);
  });
});
