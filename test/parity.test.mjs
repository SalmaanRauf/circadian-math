import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as distPkg from "../dist/index.js";
import * as srcPkg from "../src/index.ts";

describe("src/index.ts <-> dist/index.js parity", () => {
  it("exports the exact same runtime API surface", () => {
    const distKeys = Object.keys(distPkg).sort();
    const srcKeys = Object.keys(srcPkg).sort();
    assert.deepEqual(distKeys, srcKeys);
  });

  it("returns byte-for-byte identical results across all 4 core circadian functions", () => {
    assert.deepEqual(
      distPkg.solarTimes(39.7684, -86.158, "2026-12-21", {
        timeZone: "America/Indiana/Indianapolis",
      }),
      srcPkg.solarTimes(39.7684, -86.158, "2026-12-21", {
        timeZone: "America/Indiana/Indianapolis",
      })
    );

    assert.deepEqual(
      distPkg.caffeineCutoff(23 * 60, 5, 0.25),
      srcPkg.caffeineCutoff(23 * 60, 5, 0.25)
    );

    assert.deepEqual(
      distPkg.lampEffectiveLux(10000, 12, 18),
      srcPkg.lampEffectiveLux(10000, 12, 18)
    );

    assert.deepEqual(
      distPkg.socialJetlag("23:00", "06:30", "01:00", "09:30"),
      srcPkg.socialJetlag("23:00", "06:30", "01:00", "09:30")
    );
  });
});
