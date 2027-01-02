I expected SQLite to be 5x slower than DuckDB on 1,000,000 UPI rows.
It was 160x slower end-to-end (1,377 ms vs 8.6 ms), and 48.6x slower even on a warm table.

SQLite is not slow.
It is a row store built for finding or updating one user's record in microseconds.

My mistake was using a row store to scan a 60.7 MB analytical table sideways.

To see where the curve bends, I generated 1M and 10M realistic Indian UPI rows on my Mac and raced 4 approaches in Python 3.12 (zero database server):

1. SQLite3 (CSV import + GROUP BY): 1,377.0 ms
2. Pure Python (csv.reader loop): 582.1 ms
3. Warm SQLite3 (query only): 417.0 ms
4. DuckDB 2.0 direct read_csv(): 35.3 ms
5. DuckDB 2.0 Parquet + p95 + QUALIFY: 8.6 ms

Notice the kicker:
DuckDB ran harder math (exact p95 latency + window ranking per city) and still finished in 8.6 ms, while shrinking the 60.7 MB CSV to a 6.3 MB Parquet file (9.6x smaller).

At 10,000,000 rows (495.6 MB CSV):
- SQLite3 took 11.63 seconds.
- DuckDB Parquet took 35.7 milliseconds (325.8x faster).

One DuckDB 2.0 gotcha that bit me:
hash() returns an unsigned 64-bit integer (UBIGINT), and SQL list indexing rejects implicit unsigned casts. Wrap computed list indexes in CAST(... AS BIGINT), and remember SQL lists start at 1, not 0.

Full 5-minute visual guide with a Row-vs-Columnar diagram, 100K/1M/10M scale toggle, and a live in-browser SQL studio:

Live guide: https://diyu04.github.io/try-this-repo/guides/duckdb.html
Benchmark code: https://github.com/Diyu04/try-this-repo/tree/main/examples/duckdb

Where has DuckDB replaced SQLite, Pandas, or Spark in your stack?

#DuckDB #DataEngineering #SQL #Python #Analytics #OpenSource
