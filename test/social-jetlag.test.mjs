import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { socialJetlag } from "../dist/index.js";

describe("socialJetlag (Roenneberg MCTQ)", () => {
  it("computes MSW, MSF, MSFsc, and SJL accurately when free-day sleep exceeds workday sleep", () => {
    // Workdays: 23:00 (1380) -> 06:00 (360) = 7h sleep, MSW = 02:30 (150)
    // Free days: 01:00 (60) -> 10:00 (600) = 9h sleep, MSF = 05:30 (330)
    // SDweek = (7*5 + 9*2)/7 = 53/7 = 7.5714h (454.2857m)
    // MSFsc = 01:00 + SDweek/2 = 60 + 227.1429 = 287.1429m (~04:47)
    // SJL = |05:30 - 02:30| = 3.0 hours (large)
    const res = socialJetlag(23 * 60, 6 * 60, 1 * 60, 10 * 60);
    assert.equal(res.workSleepDurationHours, 7);
    assert.equal(res.freeSleepDurationHours, 9);
    assert.equal(res.mswMinutes, 150);
    assert.equal(res.mswTime, "02:30");
    assert.equal(res.msfMinutes, 330);
    assert.equal(res.msfTime, "05:30");
    assert.ok(Math.abs(res.msfscMinutes - 287.1429) < 0.001);
    assert.equal(res.msfscTime, "04:47");
    assert.equal(res.signedSjlHours, 3);
    assert.equal(res.sjlHours, 3);
    assert.equal(res.sjlMinutes, 180);
    assert.equal(res.category, "large");
    assert.equal(res.chronotype, "intermediate");
  });

  it("does not apply oversleep correction to MSFsc when SDf <= SDw", () => {
    // Workdays: 23:00 -> 07:00 (8h, MSW 03:00)
    // Free days: 23:30 -> 07:30 (8h, MSF 03:30)
    const res = socialJetlag("23:00", "07:00", "23:30", "07:30");
    assert.equal(res.mswTime, "03:00");
    assert.equal(res.msfTime, "03:30");
    assert.equal(res.msfscMinutes, res.msfMinutes);
    assert.equal(res.msfscTime, "03:30");
    assert.equal(res.sjlHours, 0.5);
    assert.equal(res.category, "aligned");
    assert.equal(res.chronotype, "intermediate");
  });

  it("handles negative social jetlag (earlier midpoint on free days) and circular midnight wraparound", () => {
    // Late shift worker sleeping 02:00 -> 09:00 on workdays (MSW 05:30)
    // and 22:00 -> 05:00 on free days (MSF 01:30): signed diff = -4h, abs SJL = 4h
    const res = socialJetlag("02:00", "09:00", "22:00", "05:00");
    assert.equal(res.mswTime, "05:30");
    assert.equal(res.msfTime, "01:30");
    assert.equal(res.signedSjlHours, -4);
    assert.equal(res.sjlHours, 4);
    assert.equal(res.category, "large");
    assert.equal(res.chronotype, "early");

    // Circular wrap across midnight: MSW 23:30 (1410) vs MSF 00:45 (45) -> +1.25h (moderate)
    const wrap = socialJetlag("20:00", "03:00", "21:15", "04:15");
    assert.equal(wrap.mswTime, "23:30");
    assert.equal(wrap.msfTime, "00:45");
    assert.equal(wrap.signedSjlHours, 1.25);
    assert.equal(wrap.sjlHours, 1.25);
    assert.equal(wrap.category, "moderate");
    assert.equal(wrap.chronotype, "early");
  });

  it("classifies all five chronotype bands cleanly", () => {
    assert.equal(socialJetlag("21:00", "05:00", "21:00", "05:00").chronotype, "early"); // 01:00
    assert.equal(socialJetlag("23:00", "07:00", "23:00", "07:00").chronotype, "moderately-early"); // 03:00
    assert.equal(socialJetlag("00:00", "08:00", "00:00", "08:00").chronotype, "intermediate"); // 04:00
    assert.equal(socialJetlag("01:30", "09:30", "01:30", "09:30").chronotype, "moderately-late"); // 05:30
    assert.equal(socialJetlag("02:30", "10:30", "02:30", "10:30").chronotype, "late"); // 06:30
  });

  it("throws on invalid time strings, identical onset/wake, or invalid workDaysPerWeek", () => {
    assert.throws(() => socialJetlag("25:00", "07:00", "23:00", "07:00"), RangeError);
    assert.throws(() => socialJetlag("23:00", "23:00", "23:00", "07:00"), RangeError);
    assert.throws(() => socialJetlag("23:00", "07:00", "23:00", "07:00", 7), RangeError);
    assert.throws(() => socialJetlag("23:00", "07:00", "23:00", "07:00", 0), RangeError);
  });
});
