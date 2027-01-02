I expected SQLite to be ~5x slower than DuckDB on 1,000,000 UPI rows.
End-to-end, it was 160x slower (1,377 ms vs 8.6 ms). Even warm, it was 48.6x slower.

SQLite isn't slow. It is a row store built for finding or updating one user's record in microseconds. My mistake was using a row store to read a 60.7 MB analytical table sideways.

To see where the curve bends, I generated 1M and 10M realistic Indian UPI transactions on my Mac and raced 4 approaches in Python 3.12 (no database server):

• SQLite3 (CSV import + GROUP BY): 1,377.0 ms
• Warm SQLite3 (already-loaded table, query only): 417.0 ms
• Pure Python (csv.reader + defaultdict): 582.1 ms
• DuckDB 2.0 direct read_csv() (zero import): 35.3 ms
• DuckDB 2.0 ZSTD Parquet + exact p95 + QUALIFY RANK() = 1: 8.6 ms

Notice the kicker: DuckDB actually did harder math (exact p95 latency quantile + window ranking per city corridor) and still finished in 8.6 ms, while shrinking the 60.71 MB CSV down to a 6.32 MB Parquet file (9.6x smaller).

When I scaled 10x to 10,000,000 rows (495.6 MB CSV -> 39.8 MB Parquet):
• SQLite3 took 11.63 seconds.
• DuckDB Parquet took 35.7 milliseconds (325.8x faster).

One DuckDB 2.0 gotcha that bit me: hash() returns UBIGINT, and array indexing rejects implicit unsigned casts, so arr[1 + (hash(i) % 6)] fails until you wrap the index in CAST(... AS BIGINT) (and SQL lists are 1-indexed, not 0-indexed).

I put together a 5-minute visual guide with a Row-vs-Columnar cache diagram, a 100K/1M/10M scale explorer, and a live in-browser SQL studio where you can run QUALIFY queries yourself:

Live guide + SQL playground: https://diyu04.github.io/try-this-repo/guides/duckdb.html
Benchmark code: https://github.com/Diyu04/try-this-repo/tree/main/examples/duckdb

Where has DuckDB replaced SQLite, Pandas, or Spark in your stack?

#DuckDB #DataEngineering #SQL #Python #Analytics #OpenSource
