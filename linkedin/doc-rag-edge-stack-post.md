Do you actually need a $200/month cloud vector DB for 500 internal docs? Wiring MarkItDown, DuckDB 2.0 BM25, and Hono v5 together went cold from raw Office files on disk to ranked JSON citations in 200.8 ms.

Splitting on Markdown headings keeps Excel and GST tables 100% atomic while DuckDB shrinks the corpus by 96.9% into a 4.1 KB Parquet index.

Full 3-repo visual recipe and live in-browser Okapi BM25 search engine:
https://diyu04.github.io/try-this-repo/guides/doc-rag-edge-stack.html

Code: https://github.com/Diyu04/try-this-repo

#RAG #DuckDB #Python #TypeScript #OpenSource
