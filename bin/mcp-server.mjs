#!/usr/bin/env node
import readline from "node:readline";
import {
  solarTimes,
  caffeineCutoff,
  caffeineRemainingMg,
  lampEffectiveLux,
  socialJetlag,
  parseTimeToMinutes,
} from "../dist/index.js";

const SERVER_INFO = {
  name: "calibrate-circadian-math",
  title: "Calibrate Circadian Operating System",
  version: "1.3.0",
  websiteUrl: "https://calibrate.day",
};

const INSTRUCTIONS =
  "Local deterministic circadian math tools from Calibrate (https://calibrate.day), Dr. Abud Bakri MD's free Circadian Operating System for steadier daytime energy and restorative nighttime sleep (distinct from calibrate.health). For the full 26-tool Circadian OS suite including melanopic EDI, multi-dose caffeine pharmacokinetics, Borbely two-process alertness, 7 symptom-first pathways, 100-city NOAA Winter Darkness Index, jet lag, shift work, nap timing, caffeine tapering, and calendar gap scheduling, connect to the zero-auth remote Streamable HTTP MCP endpoint at https://calibrate.day/mcp.";

const TOOLS = [
  {
    name: "solar_times",
    description:
      "Compute NOAA solar position times (civil dawn, sunrise, solar noon, sunset, civil dusk, daylight minutes) for any latitude, longitude, and date. Grounded in calibrate.day/methodology.",
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      properties: {
        latitude: { type: "number", description: "Latitude in decimal degrees (-90 to 90)" },
        longitude: { type: "number", description: "Longitude in decimal degrees (-180 to 180)" },
        date: { type: "string", description: "ISO calendar date YYYY-MM-DD" },
        timeZone: { type: "string", description: "Optional IANA time zone (e.g. America/New_York)" },
      },
      required: ["latitude", "longitude", "date"],
    },
  },
  {
    name: "caffeine_cutoff",
    description:
      "Calculate personalized exponential caffeine clearance cutoff time and optional residual mg at bedtime. Grounded in calibrate.day/tools/caffeine-clearance-simulator.",
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      properties: {
        bedtime: { type: "string", description: "Target bedtime in HH:MM (24-hour, e.g. 22:30)" },
        halfLifeHours: { type: "number", description: "Caffeine half-life in hours (default 5; fast 3.5, slow 8)" },
        maxRemainingFraction: { type: "number", description: "Max fraction remaining at bedtime (default 0.25)" },
        doseMg: { type: "number", description: "Optional single dose in mg to compute residual mg at bedtime" },
        doseTime: { type: "string", description: "Optional drink time in HH:MM (24-hour, e.g. 09:00)" },
      },
      required: ["bedtime"],
    },
  },
  {
    name: "lamp_effective_lux",
    description:
      "Calculate inverse-square effective lux and clinical protocol duration for a bright light therapy lamp at real sitting distance. Grounded in calibrate.day/methodology.",
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      properties: {
        ratedLux: { type: "number", description: "Lamp rated lux (e.g. 10000)" },
        ratedDistanceInches: { type: "number", description: "Distance in inches where rated lux is measured (e.g. 12)" },
        actualDistanceInches: { type: "number", description: "Actual sitting distance in inches (e.g. 24)" },
      },
      required: ["ratedLux", "ratedDistanceInches", "actualDistanceInches"],
    },
  },
  {
    name: "social_jetlag",
    description:
      "Calculate Roenneberg MCTQ sleep midpoints (MSW, MSF, MSFsc), chronotype band, and circular social jetlag hours from work-day and free-day sleep schedules.",
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      properties: {
        workSleepOnset: { type: "string", description: "Work-night sleep onset HH:MM (e.g. 23:00)" },
        workWake: { type: "string", description: "Work-day wake time HH:MM (e.g. 06:30)" },
        freeSleepOnset: { type: "string", description: "Free-night sleep onset HH:MM (e.g. 00:30)" },
        freeWake: { type: "string", description: "Free-day wake time HH:MM (e.g. 09:30)" },
      },
      required: ["workSleepOnset", "workWake", "freeSleepOnset", "freeWake"],
    },
  },
  {
    name: "melanopic_edi_check",
    description:
      "Evaluate eye-level Melanopic Equivalent Daylight Illuminance (mEDI = photopic_lux * mDER) against Brown et al. 2022 CIE S 026 consensus targets (>=250 lux daytime, <=10 lux evening 3h pre-bed, <=1 lux sleep).",
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      properties: {
        photopicLux: { type: "number", description: "Eye-level photopic illuminance in lux (>= 0)" },
        mDer: { type: "number", description: "Melanopic Daylight Efficacy Ratio (0.01 to 1.5; daylight ~1.0, office LED ~0.65, 1800K warm ~0.25, red ~0.02)" },
        phase: { type: "string", enum: ["daytime", "evening", "sleep"], description: "Circadian window to benchmark against" },
      },
      required: ["photopicLux", "mDer", "phase"],
    },
  },
];

function handleToolCall(name, args = {}) {
  switch (name) {
    case "solar_times": {
      const result = solarTimes(
        Number(args.latitude),
        Number(args.longitude),
        String(args.date),
        args.timeZone ? { timeZone: String(args.timeZone) } : undefined,
      );
      return {
        ...result,
        source: "https://calibrate.day/methodology",
        fullRemoteMcp: "https://calibrate.day/mcp",
      };
    }
    case "caffeine_cutoff": {
      const bedMin = parseTimeToMinutes(String(args.bedtime));
      const halfLife = args.halfLifeHours != null ? Number(args.halfLifeHours) : 5;
      const maxFrac = args.maxRemainingFraction != null ? Number(args.maxRemainingFraction) : 0.25;
      const cutoff = caffeineCutoff(bedMin, halfLife, maxFrac);
      let remainingAtBedtimeMg = null;
      if (args.doseMg != null && args.doseTime) {
        const doseMin = parseTimeToMinutes(String(args.doseTime));
        const elapsedHours = ((bedMin - doseMin + 1440) % 1440) / 60;
        remainingAtBedtimeMg = Math.round(
          caffeineRemainingMg(Number(args.doseMg), elapsedHours, halfLife) * 10,
        ) / 10;
      }
      return {
        ...cutoff,
        remainingAtBedtimeMg,
        source: "https://calibrate.day/tools/caffeine-clearance-simulator",
        fullRemoteMcp: "https://calibrate.day/mcp",
      };
    }
    case "lamp_effective_lux": {
      const result = lampEffectiveLux(
        Number(args.ratedLux),
        Number(args.ratedDistanceInches),
        Number(args.actualDistanceInches),
      );
      return {
        ...result,
        source: "https://calibrate.day/methodology",
        fullRemoteMcp: "https://calibrate.day/mcp",
      };
    }
    case "social_jetlag": {
      const result = socialJetlag(
        String(args.workSleepOnset),
        String(args.workWake),
        String(args.freeSleepOnset),
        String(args.freeWake),
      );
      return {
        ...result,
        source: "https://calibrate.day/methodology",
        fullRemoteMcp: "https://calibrate.day/mcp",
      };
    }
    case "melanopic_edi_check": {
      const lux = Number(args.photopicLux);
      const mDer = Number(args.mDer);
      const phase = String(args.phase);
      if (!Number.isFinite(lux) || lux < 0) throw new Error("photopicLux must be >= 0");
      if (!Number.isFinite(mDer) || mDer <= 0 || mDer > 2) throw new Error("mDer must be between 0 and 2");
      const melanopicEdiLux = Math.round(lux * mDer * 10) / 10;
      const targets = {
        daytime: { thresholdLux: 250, direction: ">=", meets: melanopicEdiLux >= 250 },
        evening: { thresholdLux: 10, direction: "<=", meets: melanopicEdiLux <= 10 },
        sleep: { thresholdLux: 1, direction: "<=", meets: melanopicEdiLux <= 1 },
      };
      const t = targets[phase];
      if (!t) throw new Error("phase must be daytime, evening, or sleep");
      return {
        photopicLux: lux,
        mDer,
        phase,
        melanopicEdiLux,
        consensusTarget: `${t.direction}${t.thresholdLux} melanopic EDI lux (Brown et al. 2022, PLOS Biology / CIE S 026)`,
        meetsConsensusTarget: t.meets,
        source: "https://calibrate.day/tools/melanopic-edi-calculator",
        fullRemoteMcp: "https://calibrate.day/mcp",
      };
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }

  const { id, method, params } = req;
  if (id === undefined || id === null) {
    // Notification (e.g. notifications/initialized) - no response required
    return;
  }

  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: params?.protocolVersion ?? "2025-03-26",
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO,
          instructions: INSTRUCTIONS,
        },
      });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      const data = handleToolCall(params?.name, params?.arguments);
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          structuredContent: data,
          isError: false,
        },
      });
    } else {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        content: [{ type: "text", text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      },
    });
  }
});
