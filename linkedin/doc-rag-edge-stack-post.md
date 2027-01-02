Do you actually need a $200/month cloud vector DB for 500 internal docs?
I wired MarkItDown, DuckDB 2.0 BM25, and Hono v5 together locally: cold start from raw Office files on disk to ranked JSON citations took 200.8 ms.

Dense embedding models routinely fumble exact identifiers like "SAC 998315", "IGST 18%", or "DPDP Act PII" across vendor SLAs and Excel sheets.

For internal runbooks, contracts, and invoices, three lightweight open-source tools click together cleanly with zero external daemons:

1. microsoft/markitdown (v0.1.10): converts .xlsx, .docx, .pptx, and bloated .html into 16 heading-split Markdown chunks (177.21 ms) so pipe tables never tear mid-row.
2. duckdb/duckdb (v2.0.1): packs the 133.9 KB corpus into a 4.1 KB ZSTD Parquet file (-96.9% size) and builds a native Okapi BM25 FTS index in 17.36 ms (6.18 ms SQL search).
3. honojs/hono (v5.0.7) + Zod: serves typed POST /v1/search citations at 67,859 req/s while enforcing maxContextTokens so prompts never overflow.

One DuckDB 2.0 FTS gotcha: filtering match_bm25() directly inside WHERE throws a side-effect Binder Error. Compute bm25_score inside a WITH scored AS (...) CTE first.

Try typing custom queries into the live in-browser Okapi BM25 + token-budget search engine in the guide:

Live recipe + BM25 search playground: https://diyu04.github.io/try-this-repo/guides/doc-rag-edge-stack.html
Full 3-repo code: https://github.com/Diyu04/try-this-repo/tree/main/examples/recipes/doc-rag-edge-stack

#RAG #DuckDB #Python #TypeScript #SystemDesign #OpenSource
