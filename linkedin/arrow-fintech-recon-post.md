Everyone argues "Polars OR DuckDB?" like you have to pick one team.
Pass the table via Zero-Copy Apache Arrow in the same Python process, and 100,000 fintech webhooks reconcile in 91.16 ms with 0 bytes of disk I/O.

Writing rolling window z-scores in SQL takes clunky nested CTEs. Writing temporal ASOF JOIN fee lookups in DataFrame code feels backwards. Combining Pydantic v2, Polars, and DuckDB lets each library handle the 10 lines where it shines brightest:

• Stage 1 (Pydantic v2.14 Rust core): Validates 100,000 raw webhook dicts in 58.82 ms (1.70M events/sec), quarantining 3,334 malformed records to a Dead-Letter Queue.
• Stage 2 (Polars v2.2 lazy expressions): Computes per-merchant rolling z-scores (.over("merchant_id")) across 96,666 clean rows in 23.81 ms.
• Stage 3 (DuckDB v2.0 ASOF JOIN): Queries the Python variable enriched_df directly in SQL ("FROM enriched_df ASOF JOIN mdr_schedule_df") in 8.53 ms.

The coolest number from the benchmark:
Writing Polars to a temp CSV for SQL took 57.79 ms. Letting DuckDB scan Polars' Arrow memory pointers directly took 8.53 ms (6.8x faster handoff, 0 disk bytes).

Two gotchas to remember: install pyarrow explicitly in your venv so the zero-copy PyCapsule bridge activates, and align both DataFrames to explicit UTC before running ASOF JOIN.

Interactive 3-stage pipeline stepper + Zero-Copy vs CSV race:
Live recipe: https://diyu04.github.io/try-this-repo/guides/arrow-fintech-recon.html
Source code: https://github.com/Diyu04/try-this-repo/tree/main/examples/recipes/arrow-fintech-recon

#DataEngineering #Polars #DuckDB #Pydantic #Fintech #Python #ApacheArrow
