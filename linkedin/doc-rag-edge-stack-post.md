Before spinning up a $200/month cloud vector database just to search 500 internal engineering runbooks, vendor SLAs, Excel budgets, and GST invoices — try wiring these 3 open-source repos together:

1. `microsoft/markitdown` (v0.1.10) — turns `.xlsx`, `.docx`, `.pptx`, and bloated `.html` into clean Markdown while keeping pipe tables intact.
2. `duckdb/duckdb` (v2.0.1) — stores heading-split chunks in ZSTD Parquet and builds a native Okapi BM25 Full-Text Search (`fts`) index in SQL.
3. `honojs/hono` (v5.0.7) + `zod` — wraps the index behind a typed `POST /v1/search` RPC endpoint that packs top citations up to the caller's exact `maxContextTokens` budget.

Why BM25 + heading-split Markdown works so well on enterprise docs:
Dense embeddings routinely fumble exact strings like `SAC 998315`, `IGST 18%`, or `DPDP Act`. Splitting on `#` / `##` headings keeps Excel & invoice pipe headers attached to every row, and BM25 nails exact technical/legal terms for $0 in API calls.

Verified timings from running all 3 stages cold on my laptop:
- 6 multi-format docs (133.9 KB) -> 16 Markdown chunks in 177.21 ms
- DuckDB ZSTD Parquet (4,121 B, -96.9% size) + BM25 index build in 17.36 ms (6.18 ms SQL query)
- Hono + Zod token-budgeted search API: 67,859 req/s (14.7 µs/req)
- Cold start from raw Office files on disk to first typed HTTP citation JSON: 200.76 ms total.

Watch out for one DuckDB 2.0 quirk: filtering `match_bm25()` directly in `WHERE` throws a side-effect Binder Error — compute the score inside a `WITH` CTE first!

Interactive pipeline diagram + live token-budget packer demo:
https://diyu04.github.io/try-this-repo/guides/doc-rag-edge-stack.html

Full multi-repo code:
https://github.com/Diyu04/try-this-repo/tree/main/examples/recipes/doc-rag-edge-stack

#RAG #DuckDB #Python #TypeScript #SystemDesign #OpenSource
