import test from "node:test";
import assert from "node:assert/strict";
import {
  PRESET_DUCKDB_QUERIES,
  RAG_CORPUS_CHUNKS,
  buildStateSearchString,
  executeUpiSql,
  generateSyntheticUpiRows,
  parseHubUrlState,
  rowsToCsv,
  searchCorpusBm25,
  tokenizeBm25,
} from "../assets/playground.mjs";
import { extractPostUrn, toLittleText } from "../scripts/post_linkedin.mjs";

test("tokenizeBm25 strips stopwords and preserves technical identifiers", () => {
  const toks = tokenizeBm25("IGST 18% SAC 998315 in ap-south-1 for the SLA");
  assert.deepEqual(toks, ["igst", "18", "sac", "998315", "ap", "south", "sla"]);
});

test("searchCorpusBm25 ranks exact SKU, H100, and DPDP chunks #1 and respects token budget", () => {
  assert.equal(RAG_CORPUS_CHUNKS.length, 16);

  const gpuRes = searchCorpusBm25("H100 Spot Mumbai GPU spend", { maxBudgetTokens: 250 });
  assert.ok(gpuRes.totalMatches >= 2);
  assert.equal(gpuRes.packed[0].chunk_id, "q3_saas_metrics::s2");
  assert.equal(gpuRes.packed[0].doc_format, "XLSX");
  assert.ok(gpuRes.packed[0].bm25_score > gpuRes.packed[1].bm25_score);

  const gstRes = searchCorpusBm25("SAC 998315 IGST NEFT", { maxBudgetTokens: 250 });
  assert.equal(gstRes.packed[0].chunk_id, "razorpay_gst_invoice::s1");

  // Tight token budget (70 tokens) drops chunks exceeding remaining window
  const tightBudget = searchCorpusBm25("DPDP Act PII tokenization Mumbai", { maxBudgetTokens: 75 });
  assert.ok(tightBudget.packedTokens <= 75);
  assert.equal(tightBudget.packed.length, 1);
  assert.ok(tightBudget.droppedByBudget.length >= 1);

  // Format filter restricts search to HTML only
  const htmlOnly = searchCorpusBm25("ap-south-1", { formatFilter: "HTML", maxBudgetTokens: 300 });
  assert.ok(htmlOnly.packed.length >= 1);
  assert.ok(htmlOnly.packed.every((c) => c.doc_format === "HTML"));

  // Empty query returns clean empty state
  const empty = searchCorpusBm25("   ");
  assert.equal(empty.totalMatches, 0);
  assert.equal(empty.packedTokens, 0);
});

test("executeUpiSql runs all 4 preset analytical queries including QUALIFY and FILTER", () => {
  const rows = generateSyntheticUpiRows(5000, 20260101);
  assert.equal(rows.length, 5000);

  for (const preset of PRESET_DUCKDB_QUERIES) {
    const res = executeUpiSql(preset.sql, rows);
    assert.ok(res.rows.length > 0, `Preset ${preset.id} should return rows`);
    assert.equal(res.scannedRows, 5000);
  }

  // Preset 1 (QUALIFY RANK() = 1 per corridor) must return exactly 6 corridors
  const q1 = executeUpiSql(PRESET_DUCKDB_QUERIES[0].sql, rows);
  assert.equal(q1.rows.length, 6);
  assert.deepEqual(q1.columns, ["corridor", "psp_app", "ok_txns", "gmv_lakhs", "p95_ms"]);
  assert.ok(q1.rows[0].gmv_lakhs >= q1.rows[1].gmv_lakhs);
});

test("executeUpiSql blocks mutating SQL and exports clean CSV", () => {
  const rows = generateSyntheticUpiRows(200, 42);
  assert.throws(() => executeUpiSql("DROP TABLE upi_txns;", rows), /Read-only SQL sandbox/);
  assert.throws(() => executeUpiSql("DELETE FROM upi_txns;", rows), /Read-only SQL sandbox/);

  const res = executeUpiSql("SELECT corridor, amount_inr FROM upi_txns WHERE status = 'SUCCESS' LIMIT 3", rows);
  assert.equal(res.rows.length, 3);
  const csv = rowsToCsv(res.columns, res.rows);
  const lines = csv.split("\n");
  assert.equal(lines.length, 4);
  assert.equal(lines[0], "corridor,amount_inr");
});

test("URL state helpers parse and serialize clean query strings", () => {
  assert.deepEqual(parseHubUrlState("?filter=fast-data&q=duckdb"), {
    filter: "fast-data",
    q: "duckdb",
  });
  assert.deepEqual(parseHubUrlState("?tag=invalid-cat&q=  uv "), {
    filter: "all",
    q: "uv",
  });
  assert.equal(buildStateSearchString("", { filter: "all", q: "" }), "");
  assert.equal(
    buildStateSearchString("?filter=ai-docs", { filter: "python-dx", q: "pep 723" }),
    "?filter=python-dx&q=pep+723"
  );
});

test("LinkedIn little-text serializer escapes reserved chars while preserving hashtag templates", () => {
  const out = toLittleText("DuckDB (8.6 ms) vs SQLite [1,377 ms]\n#DuckDB #SQL");
  assert.equal(
    out,
    "DuckDB \\(8.6 ms\\) vs SQLite \\[1,377 ms\\]\n{hashtag|\\#|DuckDB} {hashtag|\\#|SQL}"
  );
  assert.equal(
    extractPostUrn("https://www.linkedin.com/feed/update/urn:li:share:7412345678901234567/"),
    "urn:li:share:7412345678901234567"
  );
});

