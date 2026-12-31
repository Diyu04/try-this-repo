import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
import { Hono } from "hono";
import { hc } from "hono/client";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

const __dirname = dirname(fileURLToPath(import.meta.url));

interface DocChunk {
  chunk_id: string;
  source_file: string;
  doc_format: string;
  section_title: string;
  content: string;
  est_tokens: number;
}

const stage12Path = join(__dirname, "data_tmp/stage12_index.json");
const stage12 = JSON.parse(readFileSync(stage12Path, "utf8"));
const CHUNKS: DocChunk[] = stage12.chunks;

// Lightweight Okapi BM25 scorer over DuckDB-exported atomic Markdown chunks at the Edge
const K1 = 1.2;
const B = 0.75;
const tokenize = (s: string): string[] =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1);

const docTokens = CHUNKS.map((c) => tokenize(`${c.section_title} ${c.content}`));
const avgDl = docTokens.reduce((acc, t) => acc + t.length, 0) / CHUNKS.length;
const dfMap = new Map<string, number>();
for (const toks of docTokens) {
  for (const uniq of new Set(toks)) {
    dfMap.set(uniq, (dfMap.get(uniq) ?? 0) + 1);
  }
}

function rankChunks(query: string, formats?: string[]) {
  const qTerms = tokenize(query);
  const N = CHUNKS.length;
  const scored: Array<{ chunk: DocChunk; score: number }> = [];

  for (let i = 0; i < N; i++) {
    const chunk = CHUNKS[i];
    if (formats && formats.length > 0 && !formats.includes(chunk.doc_format)) continue;
    const toks = docTokens[i];
    let score = 0;
    for (const term of qTerms) {
      const df = dfMap.get(term) ?? 0;
      if (df === 0) continue;
      let tf = 0;
      for (const t of toks) if (t === term) tf++;
      if (tf === 0) continue;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const denom = tf + K1 * (1 - B + B * (toks.length / avgDl));
      score += idf * ((tf * (K1 + 1)) / denom);
    }
    if (score > 0) scored.push({ chunk, score: Number(score.toFixed(3)) });
  }
  return scored.sort((a, b) => b.score - a.score);
}

const SearchRequestSchema = z.object({
  query: z.string().min(2).max(200),
  formats: z.array(z.enum(["XLSX", "DOCX", "PPTX", "HTML"])).optional(),
  topK: z.number().int().min(1).max(10).default(3),
  maxContextTokens: z.number().int().min(50).max(8000).default(600),
});

export const ragApp = new Hono()
  .get("/v1/corpus", (c) =>
    c.json({
      docs: stage12.docs_ingested as number,
      chunks: CHUNKS.length,
      formats: ["XLSX", "DOCX", "PPTX", "HTML"],
    })
  )
  .post("/v1/search", zValidator("json", SearchRequestSchema), (c) => {
    const t0 = performance.now();
    const { query, formats, topK, maxContextTokens } = c.req.valid("json");
    const matches = rankChunks(query, formats).slice(0, topK);

    let usedTokens = 0;
    const packedCitations = [];
    for (const m of matches) {
      if (usedTokens + m.chunk.est_tokens > maxContextTokens) continue;
      usedTokens += m.chunk.est_tokens;
      packedCitations.push({
        chunkId: m.chunk.chunk_id,
        sourceFile: m.chunk.source_file,
        format: m.chunk.doc_format,
        section: m.chunk.section_title,
        bm25Score: m.score,
        tokens: m.chunk.est_tokens,
        excerpt: m.chunk.content.slice(0, 180),
      });
    }

    return c.json({
      ok: true as const,
      query,
      totalMatches: matches.length,
      packedTokens: usedTokens,
      budgetRemainingTokens: maxContextTokens - usedTokens,
      searchTimeUs: Math.round((performance.now() - t0) * 1000),
      citations: packedCitations,
    });
  });

export type RagAppType = typeof ragApp;

async function main() {
  const honoPkg = JSON.parse(readFileSync(join(__dirname, "node_modules/hono/package.json"), "utf8"));
  const client = hc<RagAppType>("http://rag.edge.local", { fetch: ragApp.request });

  const sampleRes = await client.v1.search.$post({
    json: {
      query: "DPDP Act PII tokenization Mumbai H100 spend",
      topK: 3,
      maxContextTokens: 500,
    },
  });
  const sampleJson = await sampleRes.json();

  // Benchmark 5,000 end-to-end typed RAG search requests through Hono + Zod + BM25 context packer
  const ITER = 5_000;
  const bodyStr = JSON.stringify({
    query: "IGST 18% invoice H100 GPU spend",
    formats: ["XLSX", "HTML"],
    topK: 3,
    maxContextTokens: 450,
  });

  for (let i = 0; i < 300; i++) {
    await ragApp.request("/v1/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: bodyStr,
    });
  }

  const t0 = performance.now();
  for (let i = 0; i < ITER; i++) {
    const r = await ragApp.request("/v1/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: bodyStr,
    });
    if (r.status !== 200) throw new Error(`Status ${r.status}`);
  }
  const honoTotalMs = performance.now() - t0;
  const reqPerSec = Math.round((ITER / honoTotalMs) * 1000);
  const avgSearchUs = Number(((honoTotalMs * 1000) / ITER).toFixed(1));

  const singleQueryE2eMs = Number(
    (
      stage12.stage1_markitdown_ms +
      stage12.stage2_duckdb_fts_index_ms +
      stage12.duckdb_bm25_avg_query_ms +
      avgSearchUs / 1000
    ).toFixed(2)
  );

  const summary = {
    recipe: "doc-rag-edge-stack",
    stack: [
      `microsoft/markitdown v${stage12.markitdown_version}`,
      `duckdb/duckdb v${stage12.duckdb_version}`,
      `honojs/hono v${honoPkg.version}`,
    ],
    machine: `${os.type()} ${os.arch()}`,
    docs_ingested: stage12.docs_ingested,
    chunks_indexed: stage12.chunks_created,
    raw_corpus_bytes: stage12.raw_corpus_bytes,
    parquet_index_bytes: stage12.parquet_index_bytes,
    storage_reduction_pct: stage12.compression_pct,
    pipeline_timings_ms: {
      stage1_markitdown_convert_ms: stage12.stage1_markitdown_ms,
      stage2_duckdb_fts_parquet_ms: stage12.stage2_duckdb_fts_index_ms,
      stage2_duckdb_bm25_sql_ms: stage12.duckdb_bm25_avg_query_ms,
      stage3_hono_rpc_avg_us: avgSearchUs,
      cold_build_to_first_answer_ms: singleQueryE2eMs,
    },
    hono_edge_search_throughput: {
      iterations: ITER,
      total_ms: Number(honoTotalMs.toFixed(2)),
      req_per_sec: reqPerSec,
      avg_us: avgSearchUs,
    },
    duckdb_bm25_top_hits: Object.fromEntries(
      Object.entries(stage12.duckdb_bm25_verified_queries).map(([q, hits]: [string, any]) => [
        q,
        hits.slice(0, 2),
      ])
    ),
    verified_hono_rpc_response: sampleJson,
  };

  writeFileSync(join(__dirname, "results.json"), JSON.stringify(summary, null, 2) + "\n");
  rmSync(join(__dirname, "data_tmp"), { recursive: true, force: true });
  rmSync(join(__dirname, "sample_docs"), { recursive: true, force: true });

  console.log("=".repeat(78));
  console.log("Stack Recipe #1 · Zero-Cloud Document RAG API (MarkItDown + DuckDB + Hono)");
  console.log("=".repeat(78));
  console.log(`Stage 1 (MarkItDown) : 6 messy docs (${stage12.raw_corpus_bytes.toLocaleString()} B) -> ${stage12.chunks_created} chunks in ${stage12.stage1_markitdown_ms} ms`);
  console.log(`Stage 2 (DuckDB FTS) : Parquet (${stage12.parquet_index_bytes.toLocaleString()} B, -${stage12.compression_pct}%) + BM25 index in ${stage12.stage2_duckdb_fts_index_ms} ms (SQL query: ${stage12.duckdb_bm25_avg_query_ms} ms)`);
  console.log(`Stage 3 (Hono + Zod) : ${reqPerSec.toLocaleString()} typed RAG searches/sec (${avgSearchUs} µs/req)`);
  console.log(`Cold Start -> Answer : ${singleQueryE2eMs} ms total (zero cloud vector DB!)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
