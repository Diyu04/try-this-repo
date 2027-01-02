I expected SQLite to be 5x slower than DuckDB on 1,000,000 Indian UPI rows. It was 160x slower end-to-end (1,377 ms vs 8.6 ms), and 48.6x slower even on a warm table.

SQLite is unbeatable for single-row lookups, not scanning a 60 MB analytical table sideways. At 10M rows, the gap widened to 325x (11.63s vs 35.7 ms).

Full 5-minute visual breakdown, Row-vs-Columnar diagram, and a live in-browser SQL playground:
https://diyu04.github.io/try-this-repo/guides/duckdb.html

Code: https://github.com/Diyu04/try-this-repo

#DuckDB #DataEngineering #SQL #Python #OpenSource
