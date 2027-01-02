/**
 * Render all 7 shareable 1200x675 LinkedIn visual summary cards + Hub OpenGraph card
 * via Playwright Chromium. Every number matches verified local runs in data/benchmarks.json.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

const CARDS = [
  {
    slug: "markitdown",
    outPath: join(__dirname, "markitdown-card.png"),
    badge: "AI & DOCUMENT PREP · ★ 205.7K",
    repo: "microsoft/markitdown v0.1.10",
    accent: "#F59E0B",
    accentSoft: "rgba(245, 158, 11, 0.14)",
    headline: "Messy Office Docs → Clean LLM Markdown in 4 Lines",
    shockNum: "-97.4%",
    shockSub: "96,440 B raw Office/HTML → 2,471 B Markdown in 124.07 ms",
    bullets: [
      "Preserves multi-sheet .xlsx pipe tables & .pptx speaker notes",
      "19.3 KB HTML GST invoice: 4,830 raw tokens → 133 clean tokens",
    ],
    panelTitle: "VERIFIED 4-FORMAT CONVERSION (PYTHON 3.12)",
    bars: [
      { label: ".pptx Deck (34.1 KB → 609 B)", val: "-98.2% · 6.8ms", pct: 98, color: "#F59E0B" },
      { label: ".docx SLA (37.3 KB → 803 B)", val: "-97.8% · 103.6ms", pct: 97, color: "#FBBF24" },
      { label: ".html Invoice (19.3 KB → 535 B)", val: "-97.2% · 2.8ms", pct: 96, color: "#10B981" },
      { label: ".xlsx 2-Sheet (5.7 KB → 524 B)", val: "-90.9% · 10.7ms", pct: 91, color: "#38BDF8" },
    ],
    footerNote: "Gotcha: strip inline display:none HTML nodes before converting!",
  },
  {
    slug: "duckdb",
    outPath: join(__dirname, "duckdb-card.png"),
    badge: "FAST DATA & OLAP SQL · ★ 44.7K",
    repo: "duckdb/duckdb v2.0.1",
    accent: "#10B981",
    accentSoft: "rgba(16, 185, 129, 0.14)",
    headline: "1,000,000 Indian UPI Rows Queried in 8.6 Milliseconds",
    shockNum: "67.8x",
    shockSub: "Faster than Python CSV loop · 160.4x faster than SQLite E2E",
    bullets: [
      "60.71 MB CSV → 6.32 MB ZSTD Parquet (9.6x smaller in 1 SQL line)",
      "Includes live in-browser SQL studio + QUALIFY window queries",
    ],
    panelTitle: "1M-ROW CORRIDOR ROLLUP LATENCY (LOWER = BETTER)",
    bars: [
      { label: "SQLite3 (Import + SQL)", val: "1,377.0 ms", pct: 100, color: "#64748B" },
      { label: "Pure Python csv.reader", val: "582.1 ms", pct: 43, color: "#F59E0B" },
      { label: "Warm SQLite3 (Query Only)", val: "417.0 ms", pct: 31, color: "#94A3B8" },
      { label: "DuckDB 2.0 Direct CSV", val: "35.3 ms", pct: 7, color: "#38BDF8" },
      { label: "DuckDB 2.0 ZSTD Parquet", val: "8.6 ms ⚡", pct: 3, color: "#10B981" },
    ],
    footerNote: "Zero database server · Runs in-process inside Python/Node/Wasm",
  },
  {
    slug: "hono",
    outPath: join(__dirname, "hono-card.png"),
    badge: "EDGE & TYPED WEB · ★ 33.8K",
    repo: "honojs/hono v5.0.7",
    accent: "#818CF8",
    accentSoft: "rgba(129, 140, 248, 0.15)",
    headline: "End-to-End Typed REST APIs in 49 Lines (Zero Codegen)",
    shockNum: "374.9K",
    shockSub: "GET req/s (2.7 µs) · 95,599 Zod-validated POST req/s (9.1 µs p50)",
    bullets: [
      "hc&lt;AppType&gt; infers full frontend RPC types from chained routes",
      "Identical Web Fetch code runs on Workers, Bun, Deno &amp; Node",
    ],
    panelTitle: "10,000 IN-MEMORY WEB REQUESTS (NODE v26)",
    bars: [
      { label: "GET /v1/models (Router + JSON)", val: "374,964 req/s", pct: 96, color: "#818CF8" },
      { label: "POST /v1/quote (Zod + Math)", val: "95,599 req/s", pct: 68, color: "#34D399" },
      { label: "Zod Bad Input Guardrail", val: "HTTP 400 (<10 µs)", pct: 84, color: "#F59E0B" },
      { label: "Build-Step Codegen Scripts", val: "0 files needed", pct: 100, color: "#38BDF8" },
    ],
    footerNote: "Tip: Always chain .get().post() so typeof app preserves route types!",
  },
  {
    slug: "uv",
    outPath: join(__dirname, "uv-card.png"),
    badge: "PYTHON & DEVELOPER DX · ★ 94.2K",
    repo: "astral-sh/uv v0.11.11",
    accent: "#22D3EE",
    accentSoft: "rgba(34, 211, 238, 0.15)",
    headline: "Clean 16-Wheel Python Sandboxes Ready in 128.9 ms",
    shockNum: "29.8x",
    shockSub: "Faster than python -m venv + pip install (warm local cache)",
    bullets: [
      "APFS clonefile / hardlinks install 16 wheels with 0 duplicate bytes",
      "PEP 723 (# /// script) runs self-contained .py files in 97.4 ms",
    ],
    panelTitle: "CLEAN ENV + 16 CACHED WHEELS (DARWIN ARM64)",
    bars: [
      { label: "python3 -m venv + pip E2E", val: "3,838.8 ms", pct: 100, color: "#64748B" },
      { label: "pip install Alone (Warm)", val: "2,513.3 ms", pct: 66, color: "#F59E0B" },
      { label: "python3 -m venv Alone", val: "1,325.4 ms", pct: 35, color: "#94A3B8" },
      { label: "uv venv + uv pip E2E", val: "128.9 ms ⚡", pct: 5, color: "#22D3EE" },
      { label: "uv run pep723_demo.py", val: "97.4 ms ⚡", pct: 4, color: "#10B981" },
    ],
    footerNote: "Tip: Set UV_LINK_MODE=copy when using cross-device Docker cache mounts!",
  },
  {
    slug: "biome",
    outPath: join(__dirname, "biome-card.png"),
    badge: "EDGE & TYPED WEB · ★ 26.7K",
    repo: "biomejs/biome v1.9.4",
    accent: "#A78BFA",
    accentSoft: "rgba(167, 139, 250, 0.15)",
    headline: "Replace ESLint + Prettier with One Single-Pass Rust CST",
    shockNum: "10.6x",
    shockSub: "120 TypeScript files (18,930 LOC) checked in 127.6 ms vs 1,347.7 ms",
    bullets: [
      "Formats, sorts imports & catches 60 lint bugs in one parallel pass",
      "One 25-line biome.json replaces 5 config files & 110+ npm packages",
    ],
    panelTitle: "120 TYPESCRIPT FILES · 18,930 LOC (LOWER = BETTER)",
    bars: [
      { label: "Prettier 3.10 + ESLint 9.39", val: "1,347.7 ms", pct: 100, color: "#64748B" },
      { label: "ESLint v9 Alone", val: "794.7 ms", pct: 59, color: "#F59E0B" },
      { label: "Prettier --check Alone", val: "553.0 ms", pct: 41, color: "#94A3B8" },
      { label: "Biome check (Fmt + Lint)", val: "127.6 ms ⚡", pct: 10, color: "#10B981" },
    ],
    footerNote: "Pair biome check with tsc --noEmit in CI for full type-graph safety!",
  },
  {
    slug: "doc-rag-edge-stack",
    outPath: join(__dirname, "doc-rag-edge-stack-card.png"),
    badge: "MULTI-REPO STACK RECIPE #01 · 284.2K ★",
    repo: "MarkItDown + DuckDB 2.0 FTS + Hono v5",
    accent: "#FF7E55",
    accentSoft: "rgba(255, 126, 85, 0.15)",
    headline: "Zero-Cloud Document Search & RAG API in 200ms Cold",
    shockNum: "200.8ms",
    shockSub: "Raw .xlsx/.docx/.pptx/.html on disk → ranked HTTP JSON citations",
    bullets: [
      "Heading-split Markdown keeps Excel & GST pipe tables 100% atomic",
      "DuckDB ZSTD Parquet shrinks 133.9 KB corpus to 4.1 KB (-96.9%)",
    ],
    panelTitle: "3-REPO PIPELINE STAGE TIMINGS",
    bars: [
      { label: "1. MarkItDown (6 docs → 16 chunks)", val: "177.21 ms", pct: 88, color: "#F59E0B" },
      { label: "2. DuckDB FTS Index + Parquet", val: "17.36 ms", pct: 22, color: "#10B981" },
      { label: "2b. DuckDB Okapi BM25 SQL", val: "6.18 ms", pct: 12, color: "#34D399" },
      { label: "3. Hono + Zod Token Packer", val: "14.7 µs (67.8k/s)", pct: 95, color: "#818CF8" },
    ],
    footerNote: "Zero Pinecone bill · Live Okapi BM25 search inside the guide!",
  },
  {
    slug: "arrow-fintech-recon",
    outPath: join(__dirname, "arrow-fintech-recon-card.png"),
    badge: "MULTI-REPO STACK RECIPE #02 · 116.2K ★",
    repo: "Pydantic v2.14 + Polars v2.2 + DuckDB v2.0",
    accent: "#34D399",
    accentSoft: "rgba(52, 211, 153, 0.15)",
    headline: "Polars + DuckDB Together via Zero-Copy Apache Arrow",
    shockNum: "91.16ms",
    shockSub: "100,000 raw UPI webhooks validated, z-scored & ASOF joined",
    bullets: [
      "Pydantic Rust core validates 1.70M ev/s (3,334 bad routed to DLQ)",
      "Zero-Copy Arrow scan beats temp CSV handoff by 6.8x (0 disk I/O)",
    ],
    panelTitle: "100K WEBHOOK PIPELINE + HANDOFF COMPARISON",
    bars: [
      { label: "1. Pydantic v2 Rust Guard + DLQ", val: "58.82 ms", pct: 84, color: "#F59E0B" },
      { label: "2. Polars Lazy Merchant Z-Scores", val: "23.81 ms", pct: 38, color: "#818CF8" },
      { label: "3. DuckDB Zero-Copy ASOF JOIN", val: "8.53 ms ⚡", pct: 15, color: "#10B981" },
      { label: "vs Naive CSV Handoff (Avoid!)", val: "57.79 ms (6.8x slower)", pct: 83, color: "#EF4444" },
    ],
    footerNote: "Stop arguing Polars vs DuckDB: share Arrow pointers in RAM!",
  },
  {
    slug: "og-hub",
    outPath: join(ROOT, "assets", "og-hub.png"),
    badge: "TRY THIS REPO v1 · 476.6K+ COMBINED ★",
    repo: "7 Locally Benchmarked Guides + Live Playgrounds",
    accent: "#FF7E55",
    accentSoft: "rgba(255, 126, 85, 0.16)",
    headline: "Stop Bookmarking Repos. Build Something Wild in 5 Minutes.",
    shockNum: "7 Guides",
    shockSub: "Real Apple Silicon benchmarks, architecture SVGs & live SQL/BM25 studios",
    bullets: [
      "Single-Repo Dives: MarkItDown, DuckDB 2.0, Hono v5, Astral uv & Biome",
      "Stack Recipes: Zero-Cloud Doc RAG & Zero-Copy Arrow Fintech Recon",
    ],
    panelTitle: "VERIFIED APPLE SILICON HEADLINE BENCHMARKS",
    bars: [
      { label: "DuckDB 2.0 (1M UPI Rows)", val: "8.6 ms (160x vs SQLite)", pct: 96, color: "#10B981" },
      { label: "Astral uv (Clean 16-Wheel Env)", val: "128.9 ms (29.8x vs pip)", pct: 92, color: "#22D3EE" },
      { label: "Biome check (18.9K LOC TS)", val: "127.6 ms (10.6x faster)", pct: 86, color: "#818CF8" },
      { label: "MarkItDown (4 Office/HTML Docs)", val: "-97.4% Token Diet", pct: 97, color: "#F59E0B" },
    ],
    footerNote: "100% reproducible sandboxes in examples/ · Zero mocked outputs",
  },
];

function buildCardHtml(c) {
  const barsHtml = c.bars
    .map(
      (b) => `
      <div style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:5px; font-family:'JetBrains Mono', monospace;">
          <span style="color:#E2E8F0; font-weight:600;">${b.label}</span>
          <span style="color:${b.color}; font-weight:700;">${b.val}</span>
        </div>
        <div style="height:9px; background:#1E293B; border-radius:999px; overflow:hidden;">
          <div style="height:100%; width:${b.pct}%; background:${b.color}; border-radius:999px;"></div>
        </div>
      </div>`
    )
    .join("");

  const bulletsHtml = c.bullets
    .map(
      (txt) => `
      <div style="display:flex; align-items:flex-start; gap:10px; margin-bottom:10px; font-size:15.5px; color:#CBD5E1; line-height:1.42;">
        <span style="color:${c.accent}; font-weight:800; font-family:monospace;">✓</span>
        <span>${txt}</span>
      </div>`
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1200px;
      height: 675px;
      overflow: hidden;
      background-color: #090E17;
      background-image:
        radial-gradient(circle at 12% 18%, ${c.accentSoft}, transparent 42%),
        linear-gradient(rgba(148, 163, 184, 0.05) 1px, transparent 1px),
        linear-gradient(90deg, rgba(148, 163, 184, 0.05) 1px, transparent 1px);
      background-size: 100% 100%, 28px 28px, 28px 28px;
      color: #F8FAFC;
      font-family: -apple-system, BlinkMacSystemFont, 'Plus Jakarta Sans', 'Segoe UI', sans-serif;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 42px 48px 34px;
      border: 2px solid #1E293B;
    }
  </style>
</head>
<body>
  <div style="display:flex; justify-content:space-between; align-items:center;">
    <div style="display:inline-flex; align-items:center; gap:10px; padding:7px 16px; border-radius:999px; background:${c.accentSoft}; border:1px solid ${c.accent}; color:${c.accent}; font-size:12.5px; font-weight:800; letter-spacing:0.05em; font-family:ui-monospace, 'JetBrains Mono', Menlo, monospace;">
      ${c.badge}
    </div>
    <div style="font-family:ui-monospace, 'JetBrains Mono', Menlo, monospace; font-size:14px; color:#94A3B8; background:#111827; padding:7px 15px; border-radius:999px; border:1px solid #263248;">
      ${c.repo}
    </div>
  </div>

  <div style="display:grid; grid-template-columns: 1.12fr 0.88fr; gap:38px; align-items:center;">
    <div>
      <h1 style="font-size:39px; font-weight:800; line-height:1.13; letter-spacing:-0.03em; color:#FFFFFF; margin-bottom:20px;">
        ${c.headline}
      </h1>

      <div style="background:#111928; border:1px solid #26344D; border-left:5px solid ${c.accent}; border-radius:14px; padding:16px 20px; margin-bottom:20px;">
        <div style="display:flex; align-items:baseline; gap:14px;">
          <span style="font-size:44px; font-weight:800; font-family:ui-monospace, 'JetBrains Mono', Menlo, monospace; color:${c.accent}; letter-spacing:-0.03em; line-height:1; white-space:nowrap; flex-shrink:0;">${c.shockNum}</span>
          <span style="font-size:15px; color:#E2E8F0; font-weight:600; line-height:1.35;">${c.shockSub}</span>
        </div>
      </div>

      ${bulletsHtml}
    </div>

    <div style="background:#101827; border:1px solid #283650; border-radius:18px; padding:22px 24px 14px; box-shadow:0 20px 44px rgba(0,0,0,0.45);">
      <div style="font-size:11.5px; font-weight:800; letter-spacing:0.06em; color:#94A3B8; margin-bottom:16px; font-family:ui-monospace, 'JetBrains Mono', Menlo, monospace;">
        ${c.panelTitle}
      </div>
      ${barsHtml}
      <div style="margin-top:10px; padding-top:11px; border-top:1px solid #1E293B; font-size:12px; color:#94A3B8; font-family:ui-monospace, 'JetBrains Mono', Menlo, monospace;">
        ${c.footerNote}
      </div>
    </div>
  </div>

  <div style="display:flex; justify-content:space-between; align-items:center; padding-top:18px; border-top:1px solid #1E293B;">
    <div style="display:flex; align-items:center; gap:12px;">
      <div style="width:34px; height:34px; border-radius:9px; background:linear-gradient(135deg, #FF7E55, #F59E0B); color:#090E17; font-weight:900; font-size:14px; display:flex; align-items:center; justify-content:center; font-family:monospace;">&gt;_</div>
      <div>
        <span style="font-weight:800; color:#F8FAFC; font-size:15px;">Try This Repo</span>
        <span style="color:#94A3B8; font-size:14px;"> &middot; Field-Tested in Isolated Sandboxes by <strong style="color:#E2E8F0;">Diya Bajaj</strong></span>
      </div>
    </div>
    <div style="font-family:ui-monospace, 'JetBrains Mono', Menlo, monospace; font-size:13.5px; color:${c.accent}; font-weight:700;">
      diyu04.github.io/try-this-repo
    </div>
  </div>
</body>
</html>`;
}

async function main() {
  const pwModulePath = join(ROOT, ".qa-playwright/node_modules/playwright-core/index.mjs");
  const { chromium } = await import(pwModulePath);
  const executablePath =
    process.env.CHROMIUM_PATH ||
    "/Users/ramanguleria/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";

  const browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({
    viewport: { width: 1200, height: 675 },
    deviceScaleFactor: 1,
  });

  const page = await context.newPage();
  for (const card of CARDS) {
    await page.setContent(buildCardHtml(card), { waitUntil: "load" });
    await page.screenshot({ path: card.outPath, type: "png" });
    console.log(`Rendered 1200x675 card: ${card.outPath}`);
  }

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
