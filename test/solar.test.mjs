import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { solarTimes } from "../dist/index.js";

describe("solarTimes (NOAA Solar Position Equations)", () => {
  it("matches live 2026-12-21 Winter Solstice values across major US cities within <= 1 min", () => {
    const referenceCities = [
      {
        name: "Anchorage, AK",
        lat: 61.2181,
        lon: -149.9003,
        timeZone: "America/Anchorage",
        civilDawnMin: 552,
        sunriseMin: 615,
        solarNoonMin: 778,
        sunsetMin: 942,
        daylightMin: 327,
      },
      {
        name: "Boise, ID",
        lat: 43.6135,
        lon: -116.2034,
        timeZone: "America/Boise",
        civilDawnMin: 462,
        sunriseMin: 495,
        solarNoonMin: 763,
        sunsetMin: 1031,
        daylightMin: 536,
      },
      {
        name: "Indianapolis, IN",
        lat: 39.7684,
        lon: -86.158,
        timeZone: "America/Indiana/Indianapolis",
        civilDawnMin: 452,
        sunriseMin: 482,
        solarNoonMin: 763,
        sunsetMin: 1043,
        daylightMin: 561,
      },
      {
        name: "Detroit, MI",
        lat: 42.3314,
        lon: -83.0457,
        timeZone: "America/Detroit",
        civilDawnMin: 446,
        sunriseMin: 478,
        solarNoonMin: 750,
        sunsetMin: 1023,
        daylightMin: 545,
      },
      {
        name: "Boston, MA",
        lat: 42.3584,
        lon: -71.0598,
        timeZone: "America/New_York",
        civilDawnMin: 398,
        sunriseMin: 430,
        solarNoonMin: 702,
        sunsetMin: 975,
        daylightMin: 545,
      },
      {
        name: "Chicago, IL",
        lat: 41.85,
        lon: -87.65,
        timeZone: "America/Chicago",
        civilDawnMin: 403,
        sunriseMin: 435,
        solarNoonMin: 709,
        sunsetMin: 983,
        daylightMin: 548,
      },
      {
        name: "Seattle, WA",
        lat: 47.6062,
        lon: -122.3321,
        timeZone: "America/Los_Angeles",
        civilDawnMin: 439,
        sunriseMin: 475,
        solarNoonMin: 728,
        sunsetMin: 981,
        daylightMin: 506,
      },
      {
        name: "Honolulu, HI",
        lat: 21.3069,
        lon: -157.8583,
        timeZone: "Pacific/Honolulu",
        civilDawnMin: 401,
        sunriseMin: 425,
        solarNoonMin: 750,
        sunsetMin: 1075,
        daylightMin: 650,
      },
    ];

    for (const city of referenceCities) {
      const result = solarTimes(city.lat, city.lon, "2026-12-21", { timeZone: city.timeZone });
      assert.equal(result.status, "normal", `${city.name} should have normal sunrise/sunset`);
      assert.ok(
        Math.abs(result.civilDawnMinutes - city.civilDawnMin) <= 1,
        `${city.name} civil dawn mismatch: got ${result.civilDawnMinutes}, expected ${city.civilDawnMin}`
      );
      assert.ok(
        Math.abs(result.sunriseMinutes - city.sunriseMin) <= 1,
        `${city.name} sunrise mismatch: got ${result.sunriseMinutes}, expected ${city.sunriseMin}`
      );
      assert.equal(
        result.solarNoonMinutes,
        city.solarNoonMin,
        `${city.name} solar noon mismatch`
      );
      assert.ok(
        Math.abs(result.sunsetMinutes - city.sunsetMin) <= 1,
        `${city.name} sunset mismatch: got ${result.sunsetMinutes}, expected ${city.sunsetMin}`
      );
      assert.ok(
        Math.abs(result.daylightMinutes - city.daylightMin) <= 2,
        `${city.name} daylight mismatch: got ${result.daylightMinutes}, expected ${city.daylightMin}`
      );
    }
  });

  it("handles Date objects identically to YYYY-MM-DD strings and preserves daylight across UTC midnight wraparound", () => {
    const fromString = solarTimes(21.3069, -157.8583, "2026-12-21");
    const fromDate = solarTimes(21.3069, -157.8583, new Date("2026-12-21T00:00:00Z"));
    assert.deepEqual(fromDate, fromString);
    assert.equal(fromString.utcOffsetMinutes, 0);
    // In UTC, Honolulu sunset wraps into early morning next day, yet daylightMinutes remains positive ~650 min
    assert.ok(fromString.daylightMinutes >= 648 && fromString.daylightMinutes <= 652);
    assert.ok(fromString.sunriseMinutes > fromString.sunsetMinutes);
  });

  it("handles summer DST timezone offsets automatically", () => {
    const summerBoston = solarTimes(42.3584, -71.0598, "2026-06-21", {
      timeZone: "America/New_York",
    });
    assert.equal(summerBoston.utcOffsetMinutes, -240); // EDT (UTC-4)
    assert.equal(summerBoston.status, "normal");
    assert.ok(summerBoston.daylightHours > 15);
    assert.ok(summerBoston.sunrise.startsWith("05:"));
    assert.ok(summerBoston.sunset.startsWith("20:"));
  });

  it("supports explicit utcOffsetMinutes override", () => {
    const res = solarTimes(39.7684, -86.158, "2026-12-21", { utcOffsetMinutes: -300 });
    assert.equal(res.utcOffsetMinutes, -300);
    assert.equal(res.sunrise, "08:02");
    assert.equal(res.sunset, "17:23");
  });

  it("detects polar night and polar day accurately (Tromso, Norway & poles)", () => {
    const tromsoWinter = solarTimes(69.6492, 18.9553, "2026-12-21", {
      timeZone: "Europe/Oslo",
    });
    assert.equal(tromsoWinter.status, "polar_night");
    assert.equal(tromsoWinter.sunriseMinutes, null);
    assert.equal(tromsoWinter.sunsetMinutes, null);
    assert.equal(tromsoWinter.sunrise, null);
    assert.equal(tromsoWinter.daylightMinutes, 0);
    // Tromso still gets brief civil twilight near solar noon on Dec 21
    assert.notEqual(tromsoWinter.civilDawnMinutes, null);

    const tromsoSummer = solarTimes(69.6492, 18.9553, "2026-06-21", {
      timeZone: "Europe/Oslo",
    });
    assert.equal(tromsoSummer.status, "polar_day");
    assert.equal(tromsoSummer.sunriseMinutes, null);
    assert.equal(tromsoSummer.sunsetMinutes, null);
    assert.equal(tromsoSummer.daylightMinutes, 1440);
    assert.equal(tromsoSummer.daylightHours, 24);

    const northPoleWinter = solarTimes(90, 0, "2026-12-21");
    assert.equal(northPoleWinter.status, "polar_night");
    assert.equal(northPoleWinter.civilDawnMinutes, null);
    assert.equal(northPoleWinter.daylightMinutes, 0);

    const southPoleWinter = solarTimes(-90, 0, "2026-12-21");
    assert.equal(southPoleWinter.status, "polar_day");
    assert.equal(southPoleWinter.daylightMinutes, 1440);
  });

  it("produces ~12 hours of daylight at the equator near equinox", () => {
    const quito = solarTimes(-0.1807, -78.4678, "2026-03-20", {
      timeZone: "America/Guayaquil",
    });
    assert.equal(quito.status, "normal");
    // Atmospheric refraction adds ~7 min over geometric 720 min
    assert.ok(quito.daylightMinutes >= 724 && quito.daylightMinutes <= 730);
  });

  it("throws RangeError on invalid coordinates, dates, or offsets", () => {
    assert.throws(() => solarTimes(91, 0, "2026-12-21"), RangeError);
    assert.throws(() => solarTimes(0, -181, "2026-12-21"), RangeError);
    assert.throws(() => solarTimes(40, -74, "2026-02-30"), RangeError);
    assert.throws(() => solarTimes(40, -74, "not-a-date"), RangeError);
    assert.throws(() => solarTimes(40, -74, new Date("invalid")), RangeError);
    assert.throws(() => solarTimes(40, -74, "2026-12-21", { utcOffsetMinutes: 999 }), RangeError);
  });
});
