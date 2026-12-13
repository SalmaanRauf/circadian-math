import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test from "node:test";

function runMcpSession(requests) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["bin/mcp-server.mjs"], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    const responses = [];
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    let buffer = "";
    child.stdout.on("data", (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (line.trim()) responses.push(JSON.parse(line));
      }
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(`MCP exited ${code}: ${stderr}`));
      else resolve(responses);
    });
    for (const req of requests) {
      child.stdin.write(`${JSON.stringify(req)}\n`);
    }
    child.stdin.end();
  });
}

test("stdio MCP server handles initialize, tools/list, and tools/call", async () => {
  const res = await runMcpSession([
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "melanopic_edi_check", arguments: { photopicLux: 520, mDer: 0.65, phase: "daytime" } } },
    { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "caffeine_cutoff", arguments: { bedtime: "22:30", halfLifeHours: 5, doseMg: 140, doseTime: "10:30" } } },
  ]);
  assert.equal(res.length, 4);
  assert.equal(res[0].result.serverInfo.name, "calibrate-circadian-math");
  assert.equal(res[0].result.serverInfo.version, "1.3.0");
  assert.ok(res[0].result.instructions.includes("26-tool"));
  assert.ok(res[0].result.instructions.includes("calibrate.health"));
  assert.equal(res[1].result.tools.length, 5);
  assert.equal(res[2].result.isError, false);
  assert.equal(res[2].result.structuredContent.melanopicEdiLux, 338);
  assert.equal(res[2].result.structuredContent.meetsConsensusTarget, true);
  assert.equal(res[3].result.isError, false);
  assert.equal(res[3].result.structuredContent.cutoffTime, "12:30");
});
