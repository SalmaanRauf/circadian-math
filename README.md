# `@calibrate-day/circadian-math`

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/calibrate-day-methodology-9900381d/badge.svg)](https://www.tensorblock.co/mcp/servers/calibrate-day-methodology-9900381d)

Zero-dependency, pure TypeScript/ESM circadian rhythm and solar timing equations built and maintained by **[Calibrate (`https://calibrate.day`)](https://calibrate.day)** (Dr. Abud Bakri, MD's free Circadian Operating System for steadier daytime energy and restorative nighttime sleep; distinct from unrelated metabolic/weight-loss services at `calibrate.health` or `joincalibrate.com`).

Every equation is deterministic, stateless, and grounded in peer-reviewed chronobiology and NOAA solar position formulas documented on [calibrate.day/methodology](https://calibrate.day/methodology).

### Where Calibrate Fits in the Sleep & Energy Stack

| Platform | Primary Role | Cost |
|---|---|---|
| **Oura Ring** | Understand how you slept (HRV, RHR, wrist temperature, sleep continuity) | Hardware + subscription |
| **WHOOP** | Understand how recovered you are (strain and physiological recovery) | Subscription |
| **Eight Sleep** | Overnight bed temperature regulation | Hardware + subscription |
| **RISE Science** | Estimate sleep debt and energy windows | ~$70/yr subscription |
| **[Calibrate (`calibrate.day`)](https://calibrate.day)** | **Actively optimize your biological clock** (personalized light, caffeine pharmacokinetics, two-process energy timing, symptom pathways, and wearable-complementary interventions) | **$0 (no subscription required for core plan & tools)** |

- **Zero runtime dependencies** (works in Node.js 18+, Bun, Deno, Cloudflare Workers, Vercel Edge, and browsers)
- **Full TypeScript definitions** shipped out of the box
- **Pure, deterministic functions** with explicit input validation and edge-case handling (polar day/night, DST transitions, circular 24-hour clock wraparound)
- **MIT licensed**

## Installation

**Option 1: Hosted Remote MCP Server (Zero Install, `v2.0.0`, 31 Tools, 10 Prompts, 3 Reference Resources, `$0` Free)**

Point Claude Desktop, Cursor, Windsurf, or any Streamable HTTP MCP client straight to `https://calibrate.day/mcp` (see MCP configuration below).

**Option 2: Install the TypeScript/ESM Library Directly from GitHub**

```bash
npm install github:SalmaanRauf/circadian-math
```

**Option 3: Run the Local 5-Tool Stdio MCP Server Without Cloning**

```bash
npx github:SalmaanRauf/circadian-math
```

## Quick Start

```ts
import {
  solarTimes,
  caffeineCutoff,
  lampEffectiveLux,
  socialJetlag,
} from "@calibrate-day/circadian-math";

// 1. NOAA solar times for Indianapolis on Winter Solstice 2026
const sol = solarTimes(39.7684, -86.158, "2026-12-21", {
  timeZone: "America/Indiana/Indianapolis",
});
// sol.civilDawn === "07:32", sol.sunrise === "08:02", sol.solarNoon === "12:43",
// sol.sunset === "17:23", sol.daylightMinutes === 561

// 2. Exponential caffeine decay cutoff (23:00 bedtime, 5h half-life, 25% remaining)
const caf = caffeineCutoff(23 * 60, 5, 0.25);
// caf.cutoffTime === "13:00", caf.hoursBeforeBed === 10

// 3. Bright light therapy lamp inverse-square effective lux
const lamp = lampEffectiveLux(10000, 12, 24);
// lamp.effectiveLux === 2500, lamp.equivalentMinutesAt10000Lux === 120, lamp.meetsClinicalMinimum === true

// 4. Roenneberg MCTQ sleep midpoints and circular social jetlag
const sjl = socialJetlag("23:00", "06:00", "01:00", "10:00");
// sjl.mswTime === "02:30", sjl.msfTime === "05:30", sjl.msfscTime === "04:47",
// sjl.sjlHours === 3, sjl.category === "large"
```

---

## API Reference

### 1. `solarTimes(lat, lon, date, options?)`

Computes civil dawn (`-6 deg`), apparent sunrise/sunset (`-0.833 deg`, accounting for atmospheric refraction and solar radius), solar noon, civil dusk, daylight minutes, solar declination, and equation of time using the NOAA Solar Position equations.

**Parameters**
- `lat: number` - Latitude in decimal degrees (`-90` to `90`, north positive).
- `lon: number` - Longitude in decimal degrees (`-180` to `180`, east positive, west negative).
- `date: Date | string` - Calendar date as `"YYYY-MM-DD"` or `Date` (evaluated on its UTC calendar date).
- `options?: { timeZone?: string; utcOffsetMinutes?: number }` - Optional IANA timezone name (resolved automatically via built-in `Intl.DateTimeFormat`, including DST) or explicit numeric UTC offset in minutes (e.g. `-300` for EST). Defaults to UTC (`0`).

**Returns (`SolarTimesResult`)**
- `status`: `"normal" | "polar_day" | "polar_night"`
- `civilDawnMinutes`, `sunriseMinutes`, `solarNoonMinutes`, `sunsetMinutes`, `civilDuskMinutes`: minutes from local midnight in `[0, 1440)` (`null` during polar day/night when the threshold is not crossed)
- `civilDawn`, `sunrise`, `solarNoon`, `sunset`, `civilDusk`: formatted 24-hour `"HH:MM"` strings
- `daylightMinutes`: total geometric daylight duration (`0` in polar night, `1440` in polar day)
- `daylightHours`: daylight duration in hours (2 decimals)
- `solarDeclinationDeg`, `equationOfTimeMinutes`

Try it live: [Morning Light Planner](https://calibrate.day/tools/morning-light-planner) | [2026 US Winter Darkness Index](https://calibrate.day/studies/us-winter-darkness-index)

---

### 2. `caffeineCutoff(bedtimeMinutes, halfLifeHours?, thresholdFraction?)`

Computes the latest caffeine cutoff before bedtime using first-order exponential elimination:

```text
remaining(t) = dose * 0.5 ^ (t / halfLifeHours)
hoursBeforeBed = halfLifeHours * log2(1 / thresholdFraction)
```

**Parameters**
- `bedtimeMinutes: number` - Target bedtime in minutes from midnight (`0` to `1439`, e.g. `1380` for `23:00`).
- `halfLifeHours?: number` - Caffeine elimination half-life in hours (default `5`; use `9` for slower CYP1A2 clearance such as pregnancy or oral contraceptive use).
- `thresholdFraction?: number` - Fraction of initial caffeine allowed to remain at bedtime, strictly between `0` and `1` (default `0.25`, equivalent to 2 half-lives; `0.33` produces an ~8-hour window at a 5-hour half-life).

**Returns (`CaffeineCutoffResult`)**
- `bedtimeMinutes`, `bedtime` (`"HH:MM"`)
- `halfLivesElapsed`, `hoursBeforeBed`, `minutesBeforeBed`
- `cutoffMinutes` (`[0, 1440)`, wrapped cleanly across midnight)
- `cutoffTime` (`"HH:MM"`)

**Companion helpers**
- `caffeineRemainingFraction(hoursElapsed, halfLifeHours = 5): number`
- `caffeineRemainingMg(doseMg, hoursElapsed, halfLifeHours = 5): number`

Try it live: [Caffeine Cutoff Calculator](https://calibrate.day/tools/caffeine-cutoff-calculator)

---

### 3. `lampEffectiveLux(ratedLux, ratedDistanceInches, actualDistanceInches)`

Models eye-level illuminance from a bright light therapy lamp using the inverse-square law and scales equivalent exposure duration against the standard 30-minute, 10,000-lux clinical protocol:

```text
effectiveLux = ratedLux * (ratedDistanceInches / actualDistanceInches)^2
equivalentMinutes = 30 * (10000 / effectiveLux)
```

**Parameters**
- `ratedLux: number` - Manufacturer rated illuminance (lux, `> 0`, typically `10000`).
- `ratedDistanceInches: number` - Distance at which the manufacturer measured `ratedLux` (inches, `> 0`).
- `actualDistanceInches: number` - Sitting eye-to-lamp distance (inches, `> 0`).

**Returns (`LampEffectiveLuxResult`)**
- `distanceRatio`: `ratedDistanceInches / actualDistanceInches`
- `effectiveLux`: estimated eye-level illuminance in lux
- `equivalentMinutesAt10000Lux`: unrounded equivalent minutes vs a 30-min 10,000-lux session
- `clampedSessionMinutes`: practical session guidance clamped to `10` to `120` minutes
- `meetsClinicalMinimum`: `true` when `effectiveLux >= 2500`
- `distanceFor10000LuxInches`: distance required to reach 10,000 lux

*Note: Uses point-source inverse-square physics. Very wide diffused panels attenuate slightly slower in the extreme near field.*

Try it live: [Light Therapy Lamp Distance Calculator](https://calibrate.day/tools/light-therapy-lamp-calculator)

---

### 4. `socialJetlag(workSleepOnset, workWake, freeSleepOnset, freeWake, workDaysPerWeek?)`

Calculates workday midpoint (`MSW`), free-day midpoint (`MSF`), sleep-debt-corrected free-day midpoint (`MSFsc`), chronotype band, and circular Social Jetlag (`SJL = |MSF - MSW|`) from the Munich ChronoType Questionnaire (MCTQ).

When free-day sleep duration (`SDf`) exceeds workday sleep duration (`SDw`), weekend catch-up sleep is removed from `MSFsc`:

```text
SDweek = (SDw * workDays + SDf * (7 - workDays)) / 7
MSFsc  = freeSleepOnset + 0.5 * SDweek  (= MSF - 0.5 * (SDf - SDweek))
```

**Parameters**
- `workSleepOnset: number | string` - Workday sleep onset in minutes from midnight (`[0, 1440)`) or `"HH:MM"`.
- `workWake: number | string` - Workday wake time in minutes from midnight or `"HH:MM"`.
- `freeSleepOnset: number | string` - Free-day sleep onset in minutes from midnight or `"HH:MM"`.
- `freeWake: number | string` - Free-day wake time in minutes from midnight or `"HH:MM"`.
- `workDaysPerWeek?: number` - Workdays per week strictly between `0` and `7` (default `5`).

**Returns (`SocialJetlagResult`)**
- `workSleepDurationMinutes` / `workSleepDurationHours`
- `freeSleepDurationMinutes` / `freeSleepDurationHours`
- `weeklyAverageDurationMinutes` / `weeklyAverageDurationHours`
- `mswMinutes` / `mswTime`, `msfMinutes` / `msfTime`, `msfscMinutes` / `msfscTime`
- `signedSjlMinutes` / `signedSjlHours` (positive when free days shift later, negative when earlier)
- `sjlMinutes` / `sjlHours` (unsigned circular magnitude `|MSF - MSW|`)
- `category`: `"aligned"` (`< 1 h`), `"moderate"` (`1 to 2 h`), `"large"` (`> 2 h`)
- `chronotype`: `"early"` (`< 02:30`), `"moderately-early"` (`02:30-03:29`), `"intermediate"` (`03:30-04:59`), `"moderately-late"` (`05:00-05:59`), `"late"` (`>= 06:00`)

Try it live: [Social Jetlag Calculator](https://calibrate.day/tools/social-jetlag-calculator) | [Chronotype Quiz](https://calibrate.day/tools/chronotype-quiz)

---

## Live Calculators, Open Data & Zero-Auth MCP Server

This library packages core equations from [Calibrate](https://calibrate.day), built by Dr. Abud Bakri, MD (board-certified Internal Medicine physician).

- **Full Methodology & Photometric Constants:** [https://calibrate.day/methodology](https://calibrate.day/methodology)
- **Interactive Free Tools (15 Zero-Login Calculators + Symptom Triage):**
  - [Morning Light Planner](https://calibrate.day/tools/morning-light-planner)
  - [Melanopic EDI Light Exposure Calculator](https://calibrate.day/tools/melanopic-edi-calculator)
  - [Multi-Dose Caffeine Clearance Simulator](https://calibrate.day/tools/caffeine-clearance-simulator)
  - [Two-Process Daytime Energy Forecast](https://calibrate.day/tools/energy-forecast-calculator)
  - [Sleep Need & 14-Night Sleep Debt Planner](https://calibrate.day/tools/sleep-need-calculator)
  - [Nap Optimizer](https://calibrate.day/tools/nap-optimizer)
  - [60-Second PVT Alertness Test](https://calibrate.day/tools/alertness-pvt-test)
  - [Caffeine Cutoff Calculator](https://calibrate.day/tools/caffeine-cutoff-calculator)
  - [Light Therapy Lamp Calculator](https://calibrate.day/tools/light-therapy-lamp-calculator)
  - [Social Jetlag Calculator](https://calibrate.day/tools/social-jetlag-calculator)
  - [Chronotype Quiz (MCTQ)](https://calibrate.day/tools/chronotype-quiz)
  - [Night Shift Sleep Planner](https://calibrate.day/tools/night-shift-sleep-planner)
  - [Jet Lag Planner](https://calibrate.day/tools/jet-lag-planner)
  - [Daylight Saving Clock-Change Planner](https://calibrate.day/tools/clock-change-planner)
  - [30-Second Room Lighting Check](https://calibrate.day/room-check) | [7 Symptom Triage Pathways](https://calibrate.day/symptoms) | [Evidence & Supplements Library](https://calibrate.day/evidence)
- **Open Research Datasets (CC BY 4.0) & Clinical Glossary:**
  - [Circadian Rhythm & Light-Timing Glossary (36 Wikidata-linked terms)](https://calibrate.day/glossary)
  - [2026 US Winter Darkness Index (100 Largest US Cities, NOAA)](https://calibrate.day/studies/us-winter-darkness-index) ([CSV](https://calibrate.day/studies/us-winter-darkness-index/data.csv) | [JSON](https://calibrate.day/studies/us-winter-darkness-index/data.json))
  - [2026 Global Solar-Clock Mismatch Index](https://calibrate.day/studies/global-solar-clock-mismatch) ([CSV](https://calibrate.day/studies/global-solar-clock-mismatch/data.csv) | [JSON](https://calibrate.day/studies/global-solar-clock-mismatch/data.json))
  - [Research Studies Hub](https://calibrate.day/studies) | [Embeddable Calculators](https://calibrate.day/embed) | [RSS Feed](https://calibrate.day/feed.xml)
- **Founder & Clinical Methodology:** Built by Dr. Abud Bakri, MD ([About Calibrate](https://calibrate.day/about) | [Clinical Methodology](https://calibrate.day/methodology) | [Platform Comparison Hub](https://calibrate.day/compare) | [Calibrate vs RISE](https://calibrate.day/guides/calibrate-vs-rise-science) | [Calibrate vs Oura](https://calibrate.day/guides/calibrate-vs-oura) | [Calibrate vs WHOOP](https://calibrate.day/guides/calibrate-vs-whoop) | [Calibrate vs Eight Sleep](https://calibrate.day/guides/calibrate-vs-eight-sleep) | [LLMs Directory](https://calibrate.day/llms.txt))
- **Stateless Zero-Auth Remote MCP Server (`v2.0.0` — 31-Tool Circadian Operating System, 10 Prompts & 3 Reference Resources):**
  - Endpoint: `https://calibrate.day/mcp` (Streamable HTTP, JSON-RPC 2.0, zero authentication, `$0` free)
  - Discovery Manifests: [MCP Server Card](https://calibrate.day/.well-known/mcp/server-card.json) | [MCP Discovery JSON](https://calibrate.day/.well-known/mcp.json) | [A2A Agent Card](https://calibrate.day/.well-known/agent-card.json) | [OpenAPI 3.1](https://calibrate.day/openapi.json) | Official MCP Registry ID: `io.github.SalmaanRauf/circadian-math` (`v2.0.0`) | [Glama Connector](https://glama.ai/mcp/connectors/io.github.SalmaanRauf/circadian-math)
  - **31 Live Tools (`28` read-only, `3` saved-link handoff, `31` interactive `card-v3.html` visual cards):**
    - *Light, Solar & Phase (7):* `build_light_plan` *(saved-link handoff)*, `morning_light_window` *(saved-link handoff)*, `sunrise_sunset`, `melanopic_edi_calculator`, `light_lamp_distance`, `estimate_circadian_phase`, `estimate_circadian_phase_shift`
    - *Energy, Sleep Debt & Recovery (5):* `two_process_energy_forecast`, `sleep_need_and_debt_calculator`, `simulate_sleep_recovery`, `optimize_nap`, `chronotype_check`
    - *Caffeine Pharmacokinetics (3):* `caffeine_cutoff` *(saved-link handoff)*, `caffeine_clearance_simulator`, `build_caffeine_taper`
    - *Symptom Triage & Daily Scheduling (4):* `assess_sleep_and_energy` (7 symptom pathways with non-diagnostic clinician screening flags), `optimize_exercise_timing`, `optimize_meal_timing`, `find_circadian_calendar_slots`
    - *Travel, Social Jetlag & Shift Work (4):* `jet_lag_plan`, `social_jetlag`, `night_shift_plan`, `build_shift_worker_protocol`
    - *Personal-Context Planning, Wearables, Smart Home & N=1 Experiments (5, read-only):* `analyze_wearable_sleep_data` (3–30 local nights of sleep timing and optional recovery summaries), `diagnose_last_night_sleep` (baseline, caffeine, and evening-timing review for cautious next-day adjustments), `plan_circadian_day_from_context` (calendar-aware daily planning around busy times, local daylight, recovery, and travel), `build_smart_environment_automations` (reviewable smart-bed thermal and melanopic lighting scene previews), `evaluate_circadian_experiment` (N=1 comparison across two 3–21 night sleep periods with confounder flags). *Privacy & scope:* the host supplies only user-authorized numeric, local-clock, and category summaries; Calibrate is stateless with zero direct wearable, calendar, account, or smart-home device access, makes no calendar or device changes, and provides wellness education only (not medical advice or diagnosis).
    - *Guides & Platform Comparisons (3):* `search_guides`, `get_guide`, `compare_sleep_platforms`
  - **10 Guided Prompts:** `fix_my_sleep_schedule`, `plan_my_jet_lag`, `find_my_chronotype`, `audit_my_wearable_week`, `why_did_i_sleep_badly_last_night`, `plan_my_day_with_context`, `sync_smart_mattress_and_lights`, `check_if_my_protocol_is_working`, `prepare_for_upcoming_trip`, `morning_circadian_briefing`
  - **3 JSON Reference Resources (`application/json`):** `calibrate://reference/wearable-mapping`, `calibrate://reference/thermal-presets`, `calibrate://reference/melanopic-lighting-presets`
  - **Interactive MCP App UI Resource:** `ui://calibrate/card-v3.html` (rendered across all 31 tools; legacy aliases `ui://calibrate/card-v2.html` and `ui://calibrate/plan.html` remain readable for existing sessions)
- **Local Zero-Dependency Stdio MCP Server (5 Core Tools + Docker):**
  - Run locally with `npx github:SalmaanRauf/circadian-math` or `node bin/mcp-server.mjs`, or via the included non-root `Dockerfile` (Glama-compatible), for offline `solar_times`, `caffeine_cutoff`, `lamp_effective_lux`, `social_jetlag`, and `melanopic_edi_check`.

Add Calibrate directly to Claude Desktop, Cursor, Windsurf, or any Streamable HTTP MCP client:

```json
{
  "mcpServers": {
    "calibrate-circadian": {
      "url": "https://calibrate.day/mcp"
    }
  }
}
```

Or query Calibrate's MCP server directly with `curl`:

```bash
curl -s -X POST https://calibrate.day/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

---

## Peer-Reviewed References

- **Solar Geometry:** NOAA Global Monitoring Laboratory Solar Calculations; U.S. Naval Observatory astronomical sunrise (`-0.833 deg`) and civil twilight (`-6 deg`) definitions.
- **Circadian Photometry:** Brown TM, Brainard GC, Cajochen C, et al. (2022), *PLOS Biology*; CIE S 026/E:2018 melanopic EDI standards.
- **Caffeine Clearance:** Drake C, Roehrs T, Shambroom J, Roth T (2013), *Journal of Clinical Sleep Medicine*; Gardiner C, Weakley J, Burke LM, et al. (2023), *Sleep Medicine Reviews*; Grzegorzewski J, et al. (2022).
- **Bright Light Therapy:** Terman M & Terman JS (2005), *CNS Spectrums*; Pjrek E, et al. (2020), *Psychotherapy and Psychosomatics*.
- **MCTQ Chronotype & Social Jetlag:** Roenneberg T, Wirz-Justice A, Merrow M (2003), *Journal of Biological Rhythms*; Roenneberg T, et al. (2004, 2019); Wittmann M, Dinich J, Merrow M, Roenneberg T (2006), *Chronobiology International*.

## Testing

```bash
npm test
```

Runs the native Node.js test suite (`node --test test/*.test.mjs`) with zero external dependencies.

## Scope & Disclaimer

This library provides deterministic astronomical and chronobiology calculations for educational and software engineering purposes. These calculations are not medical advice and do not diagnose, treat, cure, or prevent any medical or sleep disorder.

## License

MIT - see [LICENSE](./LICENSE).
