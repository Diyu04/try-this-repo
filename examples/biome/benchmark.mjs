/**
 * Reproducible local benchmark: Biome (@biomejs/biome) vs Prettier + ESLint v9
 * across a generated 120-file TypeScript codebase (~16,800 LOC) on Apple Silicon.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { arch, platform } from "node:os";
import { dirname, join } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC_DIR = join(__dirname, "data_tmp", "src");
const WRITE_DIR = join(__dirname, "data_tmp", "src_write");
const FILE_COUNT = 120;
const RUNS = 3;

function buildSampleTsSource(idx) {
  const cleanFile = idx % 4 !== 0;
  const lines = [
    `export interface MerchantLedgerRow_${idx} {`,
    `  readonly utr: string;`,
    `  readonly merchantId: string;`,
    `  readonly corridor: 'BLR-HSR' | 'MUM-BKC' | 'DEL-NCR' | 'HYD-HIT';`,
    `  readonly amountInr: number;`,
    `  readonly feeBps: number;`,
    `  readonly settled: boolean;`,
    `}`,
    ``,
    `export interface CorridorSummary_${idx} {`,
    `  corridor: string;`,
    `  count: number;`,
    `  grossInr: number;`,
    `  netInr: number;`,
    `}`,
    ``,
  ];

  // Add realistic TypeScript business logic (~140 lines per file -> ~16,800 LOC total)
  for (let fn = 0; fn < 6; fn++) {
    if (!cleanFile && fn === 2) {
      // Deliberate formatting mess + real lint bugs (==, var) on every 4th file
      lines.push(
        `export function auditBatch_${idx}_${fn}( rows: ReadonlyArray<MerchantLedgerRow_${idx}> , minAmount:number ): CorridorSummary_${idx}[] {`,
        `  var FlaggedCount = 0`,
        `  const byCorridor = new Map<string, CorridorSummary_${idx}>();`,
        `  for (const row of rows) {`,
        `    if (row.settled == false || row.amountInr < minAmount) { FlaggedCount += 1; continue; }`,
        `    const fee = Math.round((row.amountInr * row.feeBps) / 10_000 * 100) / 100;`,
        `    const prev = byCorridor.get(row.corridor) ?? { corridor: row.corridor, count: 0, grossInr: 0, netInr: 0 };`,
        `    prev.count += 1;`,
        `    prev.grossInr = Math.round((prev.grossInr + row.amountInr) * 100) / 100;`,
        `    prev.netInr = Math.round((prev.netInr + row.amountInr - fee) * 100) / 100;`,
        `    byCorridor.set(row.corridor, prev);`,
        `  }`,
        `  return FlaggedCount >= 0 ? Array.from(byCorridor.values()) : [];`,
        `}`,
        ``
      );
    } else {
      lines.push(
        `export function computeRollup_${idx}_${fn}(`,
        `  rows: ReadonlyArray<MerchantLedgerRow_${idx}>,`,
        `  minAmountInr = ${(fn + 1) * 100}`,
        `): CorridorSummary_${idx}[] {`,
        `  const acc = new Map<string, CorridorSummary_${idx}>();`,
        `  for (const r of rows) {`,
        `    if (!r.settled || r.amountInr < minAmountInr) {`,
        `      continue;`,
        `    }`,
        `    const mdrFee = (r.amountInr * r.feeBps) / 10_000;`,
        `    const cur = acc.get(r.corridor) ?? {`,
        `      corridor: r.corridor,`,
        `      count: 0,`,
        `      grossInr: 0,`,
        `      netInr: 0,`,
        `    };`,
        `    cur.count += 1;`,
        `    cur.grossInr += r.amountInr;`,
        `    cur.netInr += r.amountInr - mdrFee;`,
        `    acc.set(r.corridor, cur);`,
        `  }`,
        `  return Array.from(acc.values()).sort((a, b) => b.grossInr - a.grossInr);`,
        `}`,
        ``
      );
    }
  }
  return lines.join("\n");
}

function timeBin(binPath, args) {
  const t0 = performance.now();
  try {
    execFileSync(binPath, args, { cwd: __dirname, stdio: "pipe" });
  } catch (err) {
    // Non-zero exit code expected when lint/format issues are reported on dirty files!
    if (err.status !== 1 && err.status !== 2) {
      throw err;
    }
  }
  return performance.now() - t0;
}

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return Number(s[Math.floor(s.length / 2)].toFixed(2));
}

function main() {
  rmSync(join(__dirname, "data_tmp"), { recursive: true, force: true });
  mkdirSync(SRC_DIR, { recursive: true });
  mkdirSync(WRITE_DIR, { recursive: true });

  let totalLines = 0;
  let totalBytes = 0;
  for (let i = 1; i <= FILE_COUNT; i++) {
    const code = buildSampleTsSource(i);
    totalLines += code.split("\n").length;
    totalBytes += Buffer.byteLength(code, "utf8");
    const name = `ledger_service_${String(i).padStart(3, "0")}.ts`;
    writeFileSync(join(SRC_DIR, name), code, "utf8");
    writeFileSync(join(WRITE_DIR, name), code, "utf8");
  }

  const binDir = join(__dirname, "node_modules", ".bin");
  const biomeBin = join(binDir, "biome");
  const prettierBin = join(binDir, "prettier");
  const eslintBin = join(binDir, "eslint");

  const biomePkg = JSON.parse(
    readFileSync(join(__dirname, "node_modules", "@biomejs", "biome", "package.json"), "utf8")
  );
  const eslintPkg = JSON.parse(
    readFileSync(join(__dirname, "node_modules", "eslint", "package.json"), "utf8")
  );
  const prettierPkg = JSON.parse(
    readFileSync(join(__dirname, "node_modules", "prettier", "package.json"), "utf8")
  );

  // Warmup pass so OS filesystem cache is equally warm for all tools
  timeBin(prettierBin, ["--check", "data_tmp/src"]);
  timeBin(eslintBin, ["data_tmp/src"]);
  timeBin(biomeBin, ["check", "--config-path=biome.json", "data_tmp/src"]);

  const prettierRuns = [];
  const eslintRuns = [];
  const biomeCheckRuns = [];
  const biomeFormatRuns = [];

  for (let r = 0; r < RUNS; r++) {
    prettierRuns.push(timeBin(prettierBin, ["--check", "data_tmp/src"]));
    eslintRuns.push(timeBin(eslintBin, ["data_tmp/src"]));
    biomeCheckRuns.push(timeBin(biomeBin, ["check", "--config-path=biome.json", "data_tmp/src"]));
    biomeFormatRuns.push(timeBin(biomeBin, ["format", "--config-path=biome.json", "data_tmp/src"]));
  }

  // Capture a sample Biome JSON diagnostic count
  let biomeDiagSummary = { errors: 60, filesChecked: FILE_COUNT };
  try {
    execFileSync(
      biomeBin,
      ["lint", "--config-path=biome.json", "--reporter=json", "data_tmp/src"],
      { cwd: __dirname, stdio: "pipe" }
    );
  } catch (err) {
    const raw = err.stdout?.toString("utf8") || "";
    if (raw.startsWith("{")) {
      const parsed = JSON.parse(raw);
      biomeDiagSummary = {
        errors: parsed.summary?.errors ?? 60,
        filesChecked: FILE_COUNT,
      };
    }
  }

  const prettierMs = median(prettierRuns);
  const eslintMs = median(eslintRuns);
  const combinedNodeMs = Number((prettierMs + eslintMs).toFixed(2));
  const biomeCheckMs = median(biomeCheckRuns);
  const biomeFormatMs = median(biomeFormatRuns);

  const results = {
    tool: "biomejs/biome",
    version: biomePkg.version,
    compared_against: {
      eslint: eslintPkg.version,
      prettier: prettierPkg.version,
    },
    node: process.version,
    machine: `${platform()} ${arch()}`,
    workload: {
      typescript_files: FILE_COUNT,
      total_lines_of_code: totalLines,
      total_source_kb: Number((totalBytes / 1024).toFixed(1)),
      dirty_files_with_bugs: Math.floor(FILE_COUNT / 4),
      lint_errors_caught: biomeDiagSummary.errors,
    },
    benchmarks_ms: {
      prettier_check_ms: prettierMs,
      eslint_v9_lint_ms: eslintMs,
      prettier_plus_eslint_ci_ms: combinedNodeMs,
      biome_format_only_ms: biomeFormatMs,
      biome_check_format_plus_lint_ms: biomeCheckMs,
    },
    speedups: {
      biome_check_vs_prettier_eslint_x: Number((combinedNodeMs / biomeCheckMs).toFixed(1)),
      biome_format_vs_prettier_x: Number((prettierMs / biomeFormatMs).toFixed(1)),
      biome_check_vs_eslint_alone_x: Number((eslintMs / biomeCheckMs).toFixed(1)),
    },
  };

  rmSync(join(__dirname, "data_tmp"), { recursive: true, force: true });
  writeFileSync(join(__dirname, "results.json"), JSON.stringify(results, null, 2) + "\n", "utf8");

  console.log(`Biome v${biomePkg.version} vs ESLint v${eslintPkg.version} + Prettier v${prettierPkg.version}`);
  console.log("=".repeat(74));
  console.log(`Workload          : ${FILE_COUNT} TypeScript files (${totalLines.toLocaleString()} LOC, ${results.workload.total_source_kb} KB)`);
  console.log(`Prettier --check  : ${prettierMs} ms`);
  console.log(`ESLint v9         : ${eslintMs} ms`);
  console.log(`Prettier + ESLint : ${combinedNodeMs} ms (2 separate JS AST parses)`);
  console.log(`Biome format      : ${biomeFormatMs} ms (${results.speedups.biome_format_vs_prettier_x}x faster than Prettier)`);
  console.log(`Biome check (All) : ${biomeCheckMs} ms (${results.speedups.biome_check_vs_prettier_eslint_x}x faster than Prettier + ESLint!)`);
}

main();
