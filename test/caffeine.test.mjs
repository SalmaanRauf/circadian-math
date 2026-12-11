import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  caffeineCutoff,
  caffeineRemainingFraction,
  caffeineRemainingMg,
} from "../dist/index.js";

describe("caffeineCutoff & exponential clearance", () => {
  it("computes exact 2-half-life cutoff with default parameters (5h half-life, 25% threshold)", () => {
    // 23:00 bedtime (1380 min) - 10h (600 min) = 13:00 (780 min)
    const res = caffeineCutoff(23 * 60, 5, 0.25);
    assert.equal(res.bedtime, "23:00");
    assert.equal(res.halfLivesElapsed, 2);
    assert.equal(res.hoursBeforeBed, 10);
    assert.equal(res.minutesBeforeBed, 600);
    assert.equal(res.cutoffMinutes, 780);
    assert.equal(res.cutoffTime, "13:00");
  });

  it("matches ~8-hour clearance when thresholdFraction is ~0.33 at 5h half-life", () => {
    const res = caffeineCutoff(22 * 60 + 30, 5, 0.33);
    // 5 * log2(1 / 0.33) = 7.997 hours -> 480 minutes -> 14:30
    assert.equal(res.minutesBeforeBed, 480);
    assert.equal(res.cutoffTime, "14:30");
  });

  it("wraps cleanly across midnight for late bedtimes (e.g. 01:00) and slow metabolizers (9h half-life)", () => {
    // 01:00 bedtime (60 min), 9h half-life, 50% threshold (1 half-life = 9h = 540 min) -> 16:00 previous day
    const res = caffeineCutoff(60, 9, 0.5);
    assert.equal(res.bedtime, "01:00");
    assert.equal(res.hoursBeforeBed, 9);
    assert.equal(res.cutoffMinutes, 16 * 60);
    assert.equal(res.cutoffTime, "16:00");
  });

  it("round-trips cleanly with caffeineRemainingFraction and caffeineRemainingMg", () => {
    const cutoff = caffeineCutoff(23 * 60, 6, 0.2);
    const remainingAtBed = caffeineRemainingFraction(cutoff.hoursBeforeBed, 6);
    assert.ok(Math.abs(remainingAtBed - 0.2) < 1e-12);

    const remainingMg = caffeineRemainingMg(200, 5, 5);
    assert.equal(remainingMg, 100);
    assert.equal(caffeineRemainingMg(200, 10, 5), 50);
    assert.equal(caffeineRemainingMg(200, 0, 5), 200);
  });

  it("validates out-of-range inputs cleanly", () => {
    assert.throws(() => caffeineCutoff(-1, 5, 0.25), RangeError);
    assert.throws(() => caffeineCutoff(1440, 5, 0.25), RangeError);
    assert.throws(() => caffeineCutoff(1380, 0, 0.25), RangeError);
    assert.throws(() => caffeineCutoff(1380, 5, 0), RangeError);
    assert.throws(() => caffeineCutoff(1380, 5, 1), RangeError);
    assert.throws(() => caffeineRemainingFraction(-1, 5), RangeError);
    assert.throws(() => caffeineRemainingMg(-50, 2, 5), RangeError);
  });
});
