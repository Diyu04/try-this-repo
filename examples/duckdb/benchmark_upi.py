"""Real 1,000,000-row Indian UPI analytics benchmark: Python vs SQLite3 vs DuckDB."""
from __future__ import annotations

from collections import defaultdict
import csv
import json
import platform
import sqlite3
import time
from pathlib import Path

import duckdb


ROW_COUNT = 1_000_000


def generate_dataset(con: duckdb.DuckDBPyConnection, csv_path: Path, parquet_path: Path) -> None:
    csv_path.parent.mkdir(parents=True, exist_ok=True)
    con.execute("SELECT setseed(0.42);")
    con.execute(
        f"""
        CREATE OR REPLACE TEMP TABLE upi_txns AS
        SELECT
            'UTR' || lpad(CAST(i AS VARCHAR), 9, '0') AS utr_id,
            (['Bengaluru-HSR', 'Bengaluru-Indiranagar', 'Mumbai-BKC', 'Delhi-NCR', 'Hyderabad-Hitech', 'Chennai-OMR'])[CAST(1 + (hash(i * 3) % 6) AS BIGINT)] AS corridor,
            (['PhonePe', 'GPay', 'Paytm', 'CRED', 'BHIM'])[CAST(1 + (hash(i * 7) % 5) AS BIGINT)] AS psp_app,
            (['Food_Delivery', 'Groceries', 'SaaS_Billing', 'Fuel', 'Electronics'])[CAST(1 + (hash(i * 11) % 5) AS BIGINT)] AS category,
            ROUND(45.0 + CAST(hash(i * 13) % 4800 AS DOUBLE) + (CAST(hash(i * 17) % 100 AS DOUBLE) / 100.0), 2) AS amount_inr,
            CASE
                WHEN (hash(i * 19) % 100) < 93 THEN 'SUCCESS'
                WHEN (hash(i * 19) % 100) < 98 THEN 'DECLINED'
                ELSE 'TIMEOUT'
            END AS status,
            CAST(85 + (hash(i * 23) % 640) AS INTEGER) AS latency_ms
        FROM range(1, {ROW_COUNT} + 1) AS t(i);
        """
    )
    con.execute(f"COPY upi_txns TO '{csv_path.as_posix()}' (HEADER, DELIMITER ',');")
    con.execute(f"COPY upi_txns TO '{parquet_path.as_posix()}' (FORMAT PARQUET, COMPRESSION ZSTD);")
    con.execute("DROP TABLE upi_txns;")


def bench_python_csv(csv_path: Path) -> tuple[float, list[tuple]]:
    t0 = time.perf_counter()
    counts: dict[tuple[str, str], int] = defaultdict(int)
    sums: dict[tuple[str, str], float] = defaultdict(float)

    with csv_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.reader(f)
        next(reader)  # skip header
        for row in reader:
            # utr_id, corridor, psp_app, category, amount_inr, status, latency_ms
            if row[5] == "SUCCESS":
                key = (row[1], row[2])
                counts[key] += 1
                sums[key] += float(row[4])

    ranked = sorted(
        (
            (corridor, psp, cnt, round(sums[(corridor, psp)] / 1e7, 2), round(sums[(corridor, psp)] / cnt, 2))
            for (corridor, psp), cnt in counts.items()
        ),
        key=lambda x: x[3],
        reverse=True,
    )[:6]
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    return elapsed_ms, ranked


def bench_sqlite(csv_path: Path, db_path: Path) -> tuple[float, float, list[tuple]]:
    if db_path.exists():
        db_path.unlink()

    t_total = time.perf_counter()
    conn = sqlite3.connect(str(db_path))
    cur = conn.cursor()
    cur.execute("PRAGMA synchronous = OFF;")
    cur.execute("PRAGMA journal_mode = MEMORY;")
    cur.execute(
        """
        CREATE TABLE upi_txns (
            utr_id TEXT,
            corridor TEXT,
            psp_app TEXT,
            category TEXT,
            amount_inr REAL,
            status TEXT,
            latency_ms INTEGER
        );
        """
    )
    with csv_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.reader(f)
        next(reader)
        cur.executemany("INSERT INTO upi_txns VALUES (?, ?, ?, ?, ?, ?, ?);", reader)
    conn.commit()

    t_query = time.perf_counter()
    rows = cur.execute(
        """
        SELECT
            corridor,
            psp_app,
            COUNT(*) AS ok_txns,
            ROUND(SUM(amount_inr) / 1e7, 2) AS gmv_crores,
            ROUND(AVG(amount_inr), 2) AS avg_ticket_inr
        FROM upi_txns
        WHERE status = 'SUCCESS'
        GROUP BY corridor, psp_app
        ORDER BY gmv_crores DESC
        LIMIT 6;
        """
    ).fetchall()
    query_only_ms = (time.perf_counter() - t_query) * 1000.0
    total_ms = (time.perf_counter() - t_total) * 1000.0
    conn.close()
    if db_path.exists():
        db_path.unlink()
    return total_ms, query_only_ms, rows


def bench_duckdb_csv(con: duckdb.DuckDBPyConnection, csv_path: Path) -> tuple[float, list[tuple]]:
    # Warmup once then median of 3 runs
    sql = f"""
        SELECT
            corridor,
            psp_app,
            COUNT(*) AS ok_txns,
            ROUND(SUM(amount_inr) / 1e7, 2) AS gmv_crores,
            ROUND(AVG(amount_inr), 2) AS avg_ticket_inr
        FROM read_csv('{csv_path.as_posix()}')
        WHERE status = 'SUCCESS'
        GROUP BY corridor, psp_app
        ORDER BY gmv_crores DESC
        LIMIT 6;
    """
    con.execute(sql).fetchall()
    timings = []
    rows = []
    for _ in range(3):
        t0 = time.perf_counter()
        rows = con.execute(sql).fetchall()
        timings.append((time.perf_counter() - t0) * 1000.0)
    timings.sort()
    return timings[1], rows


def bench_duckdb_parquet_window(con: duckdb.DuckDBPyConnection, parquet_path: Path) -> tuple[float, list[dict]]:
    sql = f"""
        WITH rollup AS (
            SELECT
                corridor,
                psp_app,
                COUNT(*) FILTER (WHERE status = 'SUCCESS') AS ok_txns,
                ROUND(SUM(amount_inr) FILTER (WHERE status = 'SUCCESS') / 1e7, 2) AS gmv_crores,
                ROUND(AVG(amount_inr) FILTER (WHERE status = 'SUCCESS'), 2) AS avg_ticket_inr,
                CAST(ROUND(quantile_cont(latency_ms, 0.95)) AS INTEGER) AS p95_latency_ms
            FROM read_parquet('{parquet_path.as_posix()}')
            GROUP BY corridor, psp_app
        )
        SELECT
            corridor,
            psp_app,
            ok_txns,
            gmv_crores,
            avg_ticket_inr,
            p95_latency_ms,
            RANK() OVER (PARTITION BY corridor ORDER BY gmv_crores DESC) AS corridor_rank
        FROM rollup
        QUALIFY corridor_rank = 1
        ORDER BY gmv_crores DESC;
    """
    con.execute(sql).fetchall()
    timings = []
    raw_rows = []
    for _ in range(5):
        t0 = time.perf_counter()
        raw_rows = con.execute(sql).fetchall()
        timings.append((time.perf_counter() - t0) * 1000.0)
    timings.sort()
    formatted = [
        {
            "corridor": r[0],
            "top_psp": r[1],
            "ok_txns": r[2],
            "gmv_crores": float(r[3]),
            "avg_ticket_inr": float(r[4]),
            "p95_latency_ms": int(r[5]),
            "corridor_rank": int(r[6]),
        }
        for r in raw_rows
    ]
    return timings[2], formatted


def main() -> None:
    base_dir = Path(__file__).parent
    tmp_dir = base_dir / "data_tmp"
    csv_path = tmp_dir / "upi_1m.csv"
    parquet_path = tmp_dir / "upi_1m.parquet"
    sqlite_path = tmp_dir / "upi_1m.sqlite"

    con = duckdb.connect()
    print(f"Generating {ROW_COUNT:,} realistic Indian UPI rows (CSV + ZSTD Parquet)...")
    generate_dataset(con, csv_path, parquet_path)

    csv_mb = round(csv_path.stat().st_size / (1024 * 1024), 2)
    parquet_mb = round(parquet_path.stat().st_size / (1024 * 1024), 2)
    compression_ratio = round(csv_mb / parquet_mb, 1)

    print("1/4 Running Pure Python csv.reader loop...")
    py_ms, _ = bench_python_csv(csv_path)

    print("2/4 Running SQLite3 CSV import + GROUP BY SQL...")
    sqlite_total_ms, sqlite_query_ms, _ = bench_sqlite(csv_path, sqlite_path)

    print("3/4 Running DuckDB zero-import read_csv() SQL...")
    duck_csv_ms, _ = bench_duckdb_csv(con, csv_path)

    print("4/4 Running DuckDB zero-copy read_parquet() + QUALIFY window SQL...")
    duck_pq_ms, top_corridors = bench_duckdb_parquet_window(con, parquet_path)

    speedup_vs_python = round(py_ms / duck_pq_ms, 1)
    speedup_vs_sqlite_e2e = round(sqlite_total_ms / duck_pq_ms, 1)
    speedup_vs_sqlite_warm = round(sqlite_query_ms / duck_pq_ms, 1)

    summary = {
        "tool": "duckdb/duckdb",
        "version": duckdb.__version__,
        "python": platform.python_version(),
        "machine": f"{platform.system()} {platform.machine()}",
        "rows": ROW_COUNT,
        "csv_size_mb": csv_mb,
        "parquet_size_mb": parquet_mb,
        "storage_compression_x": compression_ratio,
        "benchmarks_ms": {
            "sqlite_load_plus_query_ms": round(sqlite_total_ms, 1),
            "python_csv_loop_ms": round(py_ms, 1),
            "sqlite_warm_query_only_ms": round(sqlite_query_ms, 1),
            "duckdb_direct_csv_ms": round(duck_csv_ms, 1),
            "duckdb_parquet_window_ms": round(duck_pq_ms, 1),
        },
        "speedups": {
            "vs_python_csv_x": speedup_vs_python,
            "vs_sqlite_end_to_end_x": speedup_vs_sqlite_e2e,
            "vs_sqlite_warm_query_x": speedup_vs_sqlite_warm,
        },
        "corridor_leaders": top_corridors,
    }

    out_path = base_dir / "results.json"
    out_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    # Clean up bulky temp files so working tree stays lightweight
    for p in (csv_path, parquet_path, sqlite_path):
        if p.exists():
            p.unlink()

    print("\n" + "=" * 76)
    print(f"DuckDB v{duckdb.__version__} · 1,000,000-Row UPI Analytics Benchmark ({summary['machine']})")
    print("=" * 76)
    print(f"Dataset Size  : {csv_mb} MB raw CSV  ->  {parquet_mb} MB ZSTD Parquet ({compression_ratio}x smaller)")
    print(f"SQLite (E2E)  : {sqlite_total_ms:>8.1f} ms  (CSV import + GROUP BY; warm SQL alone: {sqlite_query_ms:.1f} ms)")
    print(f"Python Loop   : {py_ms:>8.1f} ms  (stdlib csv.reader + defaultdict)")
    print(f"DuckDB CSV    : {duck_csv_ms:>8.1f} ms  (zero-import parallel read_csv)")
    print(f"DuckDB Parquet: {duck_pq_ms:>8.1f} ms  (read_parquet + p95 quantile + QUALIFY window!)")
    print("-" * 76)
    print(
        f"Headline Win  : {speedup_vs_python}x faster than Python CSV loop · "
        f"{speedup_vs_sqlite_e2e}x faster than SQLite end-to-end ({speedup_vs_sqlite_warm}x vs warm SQLite)!"
    )


if __name__ == "__main__":
    main()
