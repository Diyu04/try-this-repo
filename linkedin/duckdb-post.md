How long should it take to group 1,000,000 Indian UPI transactions, calculate GMV in Crores, compute exact p95 latency, and rank the #1 payment app per city corridor on a single laptop?

I generated a deterministic 60.71 MB CSV (1M rows across Bengaluru-HSR, Indiranagar, Mumbai-BKC, Delhi-NCR, Hyderabad, and Chennai) and raced four approaches head-to-head in Python 3.12:

1. SQLite3 (CSV import + GROUP BY): 1,377.0 ms (417.0 ms warm query alone)
2. Pure Python `csv.reader` + `defaultdict` loop: 582.1 ms
3. DuckDB 2.0.1 direct `read_csv()` (zero import step): 35.3 ms
4. DuckDB 2.0.1 `read_parquet()` + `quantile_cont(0.95)` + `QUALIFY RANK() = 1`: 8.6 ms

Two numbers made me double-check my timer:
- Converting the 60.71 MB CSV to ZSTD Parquet took one SQL line and shrank the file to 6.32 MB (9.6x smaller).
- Even against an already-loaded warm SQLite table, DuckDB's vectorized columnar scan finished 48.6x faster (and 67.8x faster than pure Python).

One DuckDB 2.0 gotcha I hit while building the generator: `hash()` returns `UBIGINT`, and DuckDB 2.0 enforces stricter implicit casts — so indexing a SQL array like `arr[1 + (hash(i) % 6)]` fails until you cast the index to `BIGINT` (and remember SQL arrays start at 1, not 0!).

Full 5-minute visual guide with a Row-vs-Columnar diagram, interactive E2E vs Warm benchmark toggle, and reproducible script:

Live interactive guide: https://diyu04.github.io/try-this-repo/guides/duckdb.html
Benchmark script: https://github.com/Diyu04/try-this-repo/tree/main/examples/duckdb
Upstream repo: https://github.com/duckdb/duckdb

Have you replaced any local Pandas or SQLite analytics scripts with DuckDB yet?

#DuckDB #DataEngineering #SQL #Python #Analytics #OpenSource
