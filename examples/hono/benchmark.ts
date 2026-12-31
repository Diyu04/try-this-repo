import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
import { hc } from "hono/client";
import { app, type AppType } from "./app.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  const pkgJson = JSON.parse(
    readFileSync(join(__dirname, "node_modules/hono/package.json"), "utf8")
  );
  const honoVersion: string = pkgJson.version;

  // 1. Zero-port typed RPC client powered by Web Standards (Request/Response)
  const client = hc<AppType>("http://edge.internal", { fetch: app.request });

  const validRes = await client.v1.quote.$post({
    json: {
      model: "gemini-2.5-flash",
      promptTokens: 2400,
      maxOutputTokens: 600,
      monthlyRequests: 250_000,
    },
  });
  const validJson = await validRes.json();

  // 2. Verify automatic 400 Bad Request when Zod schema rejects bad input
  const badRes = await app.request("/v1/quote", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "gemini-2.5-flash",
      promptTokens: -100,
      maxOutputTokens: 500,
    }),
  });
  const badJson = await badRes.json();

  // 3. Benchmark 10,000 real Web-Standard POST /v1/quote cycles (Middleware + Router + Zod + JSON)
  const ITERATIONS = 10_000;
  const payload = JSON.stringify({
    model: "llama-3.3-70b",
    promptTokens: 1800,
    maxOutputTokens: 450,
    monthlyRequests: 100_000,
  });

  // Warmup JIT
  for (let i = 0; i < 500; i++) {
    await app.request("/v1/quote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: payload,
    });
  }

  const postLatenciesUs: number[] = new Array(ITERATIONS);
  const tPostStart = performance.now();
  for (let i = 0; i < ITERATIONS; i++) {
    const t0 = performance.now();
    const res = await app.request("/v1/quote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: payload,
    });
    if (res.status !== 200) throw new Error(`Unexpected status ${res.status}`);
    postLatenciesUs[i] = (performance.now() - t0) * 1000;
  }
  const postTotalMs = performance.now() - tPostStart;
  postLatenciesUs.sort((a, b) => a - b);

  // 4. Benchmark 10,000 GET /v1/models cycles (pure routing + middleware + JSON)
  for (let i = 0; i < 500; i++) {
    await app.request("/v1/models");
  }
  const tGetStart = performance.now();
  for (let i = 0; i < ITERATIONS; i++) {
    const res = await app.request("/v1/models");
    if (res.status !== 200) throw new Error(`Unexpected status ${res.status}`);
  }
  const getTotalMs = performance.now() - tGetStart;

  const postReqPerSec = Math.round((ITERATIONS / postTotalMs) * 1000);
  const getReqPerSec = Math.round((ITERATIONS / getTotalMs) * 1000);
  const p50Us = Number(postLatenciesUs[Math.floor(ITERATIONS * 0.5)].toFixed(1));
  const p99Us = Number(postLatenciesUs[Math.floor(ITERATIONS * 0.99)].toFixed(1));
  const avgUs = Number(((postTotalMs * 1000) / ITERATIONS).toFixed(1));

  const summary = {
    tool: "honojs/hono",
    version: honoVersion,
    node: process.version,
    machine: `${os.type()} ${os.arch()}`,
    app_lines_of_code: readFileSync(join(__dirname, "app.ts"), "utf8").trim().split("\n").length,
    iterations: ITERATIONS,
    get_models_benchmark: {
      total_ms: Number(getTotalMs.toFixed(2)),
      req_per_sec: getReqPerSec,
      avg_us: Number(((getTotalMs * 1000) / ITERATIONS).toFixed(1)),
    },
    post_zod_rpc_benchmark: {
      total_ms: Number(postTotalMs.toFixed(2)),
      req_per_sec: postReqPerSec,
      avg_us: avgUs,
      p50_us: p50Us,
      p99_us: p99Us,
    },
    verified_rpc_response: validJson,
    verified_zod_400_sample: {
      status: badRes.status,
      success: badJson.success,
      firstIssue: badJson.error?.issues?.[0] ?? null,
    },
  };

  writeFileSync(join(__dirname, "results.json"), JSON.stringify(summary, null, 2) + "\n");

  console.log(`Hono v${honoVersion} · Typed Edge RPC + Zod Validation Benchmark (${summary.machine})`);
  console.log("=".repeat(76));
  console.log(`Server Definition : ${summary.app_lines_of_code} lines of strict TypeScript (zero codegen!)`);
  console.log(`GET /v1/models    : 10,000 reqs in ${summary.get_models_benchmark.total_ms} ms -> ${getReqPerSec.toLocaleString()} req/s (${summary.get_models_benchmark.avg_us} µs/req)`);
  console.log(`POST /v1/quote    : 10,000 Zod-validated reqs in ${summary.post_zod_rpc_benchmark.total_ms} ms -> ${postReqPerSec.toLocaleString()} req/s (p50: ${p50Us} µs, p99: ${p99Us} µs)`);
  console.log(`Typed hc<AppType> :`, JSON.stringify(validJson));
  console.log(`Zod 400 Guardrail : HTTP ${badRes.status} -> field '${badJson.error?.issues?.[0]?.path?.join(".")}': ${badJson.error?.issues?.[0]?.message}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
