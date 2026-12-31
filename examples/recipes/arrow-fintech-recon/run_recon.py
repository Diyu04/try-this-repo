"""Stack Recipe #2: Zero-Copy Fintech Recon & Fraud Velocity Pipeline
Combines Pydantic v2 (Rust validation) + Polars (Rust rolling/window expressions) +
DuckDB 2.0 (Zero-Copy Apache Arrow ASOF JOIN against dynamic RBI/MDR fee schedules).
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import json
import platform
import random
import time
from typing import Annotated
from pathlib import Path

import duckdb
import polars as pl
from pydantic import BaseModel, Field, PositiveFloat, StringConstraints, ValidationError


TOTAL_WEBHOOKS = 100_000


class UpiSettlementWebhook(BaseModel):
    utr: Annotated[str, StringConstraints(pattern=r"^UTR\d{9}$")]
    merchant_id: Annotated[str, StringConstraints(min_length=4, max_length=24)]
    psp_network: Annotated[str, StringConstraints(pattern=r"^(PhonePe|GPay|Paytm|CRED)$")]
    amount_inr: PositiveFloat = Field(le=200_000.0)
    event_epoch_s: int = Field(ge=1_750_000_000, le=1_900_000_000)


def generate_raw_webhooks(n: int) -> list[dict]:
    rng = random.Random(42)
    merchants = [
        "BLR_ZEPTO_HSR",
        "BLR_SWIGGY_KOR",
        "MUM_RAZOR_BKC",
        "HYD_APOLLO_HIT",
        "BLR_ATHER_IND",
        "DEL_ZOMATO_GGN",
    ]
    networks = ["PhonePe", "GPay", "Paytm", "CRED"]
    base_ts = 1_761_900_000  # Oct 2025/2026 window

    events: list[dict] = []
    for i in range(1, n + 1):
        ts = base_ts + i * 2
        m = merchants[(i * 7) % len(merchants)]
        net = networks[(i * 5) % len(networks)]

        # Inject ~2.5% realistic malformed partner webhook payloads for Pydantic DLQ test
        mod = i % 40
        if mod == 0:
            # Corrupted negative refund sent on settlement topic
            events.append(
                {
                    "utr": f"UTR{i:09d}",
                    "merchant_id": m,
                    "psp_network": net,
                    "amount_inr": -450.0,
                    "event_epoch_s": ts,
                }
            )
        elif mod == 19 and i % 120 == 19:
            # Malformed UTR prefix from legacy bank switch
            events.append(
                {
                    "utr": f"BAD-{i}",
                    "merchant_id": m,
                    "psp_network": net,
                    "amount_inr": 820.0,
                    "event_epoch_s": ts,
                }
            )
        else:
            # Inject occasional high-value velocity spikes
            is_spike = (i % 499 == 0)
            amt = round(rng.uniform(42_000.0, 95_000.0), 2) if is_spike else round(rng.uniform(120.0, 3_400.0), 2)
            events.append(
                {
                    "utr": f"UTR{i:09d}",
                    "merchant_id": m,
                    "psp_network": net,
                    "amount_inr": amt,
                    "event_epoch_s": ts,
                }
            )
    return events


def build_mdr_rate_schedule(base_ts: int) -> pl.DataFrame:
    """Dynamic interchange / MDR fee tiers changing intraday per PSP network."""
    rows = []
    tiers = {
        "PhonePe": [0.0028, 0.0032, 0.0025],
        "GPay": [0.0026, 0.0030, 0.0024],
        "Paytm": [0.0031, 0.0035, 0.0029],
        "CRED": [0.0045, 0.0048, 0.0042],
    }
    for net, rates in tiers.items():
        for step_idx, rate in enumerate(rates):
            rows.append(
                {
                    "psp_network": net,
                    "effective_ts": datetime.fromtimestamp(base_ts + step_idx * 65_000, tz=timezone.utc),
                    "mdr_rate": rate,
                    "tier_code": f"{net.upper()}_T{step_idx + 1}",
                }
            )
    return pl.DataFrame(rows).sort("effective_ts")


def main() -> None:
    base_dir = Path(__file__).parent
    tmp_dir = base_dir / "data_tmp"
    tmp_dir.mkdir(parents=True, exist_ok=True)

    print(f"Generating {TOTAL_WEBHOOKS:,} raw fintech webhook payloads (with ~3.3% malformed noise)...")
    raw_events = generate_raw_webhooks(TOTAL_WEBHOOKS)
    mdr_schedule_df = build_mdr_rate_schedule(1_761_900_000)

    # -------------------------------------------------------------------------
    # Stage 1: Pydantic v2 (Rust pydantic-core) Validation + Dead-Letter Queue
    # -------------------------------------------------------------------------
    t_s1 = time.perf_counter()
    clean_rows: list[dict] = []
    dlq_reasons: dict[str, int] = {}
    validate = UpiSettlementWebhook.model_validate

    for payload in raw_events:
        try:
            ev = validate(payload)
            clean_rows.append(
                {
                    "utr": ev.utr,
                    "merchant_id": ev.merchant_id,
                    "psp_network": ev.psp_network,
                    "amount_inr": ev.amount_inr,
                    "event_epoch_s": ev.event_epoch_s,
                }
            )
        except ValidationError as err:
            first_field = str(err.errors()[0]["loc"][0])
            dlq_reasons[first_field] = dlq_reasons.get(first_field, 0) + 1

    pydantic_ms = round((time.perf_counter() - t_s1) * 1000.0, 2)
    pydantic_eps = round((TOTAL_WEBHOOKS / pydantic_ms) * 1000)

    # -------------------------------------------------------------------------
    # Stage 2: Polars Lazy Rust Expressions (Merchant Z-Score & Burst Tagging)
    # -------------------------------------------------------------------------
    t_s2 = time.perf_counter()
    enriched_df = (
        pl.DataFrame(clean_rows)
        .lazy()
        .with_columns(
            pl.from_epoch("event_epoch_s", time_unit="s").dt.replace_time_zone("UTC").alias("event_ts")
        )
        .with_columns(
            [
                pl.col("amount_inr").mean().over("merchant_id").alias("merchant_mean_inr"),
                pl.col("amount_inr").std().over("merchant_id").alias("merchant_std_inr"),
                pl.col("amount_inr").cum_count().over("merchant_id").alias("merchant_seq"),
            ]
        )
        .with_columns(
            ((pl.col("amount_inr") - pl.col("merchant_mean_inr")) / pl.col("merchant_std_inr"))
            .round(2)
            .alias("velocity_zscore")
        )
        .with_columns((pl.col("velocity_zscore") >= 4.5).alias("is_anomaly_spike"))
        .sort("event_ts")
        .collect()
    )
    polars_ms = round((time.perf_counter() - t_s2) * 1000.0, 2)

    # -------------------------------------------------------------------------
    # Stage 3A (Baseline Anti-Pattern): Serialize Polars -> CSV -> DuckDB Read
    # -------------------------------------------------------------------------
    csv_handoff = tmp_dir / "handoff_enriched.csv"
    csv_mdr = tmp_dir / "handoff_mdr.csv"
    con = duckdb.connect()

    recon_sql_template = """
        SELECT
            e.merchant_id,
            COUNT(*) AS settled_txns,
            ROUND(SUM(e.amount_inr) / 1e5, 2) AS gross_lakhs_inr,
            ROUND(SUM(e.amount_inr * m.mdr_rate), 2) AS total_mdr_fee_inr,
            ROUND(SUM(e.amount_inr * (1.0 - m.mdr_rate)) / 1e5, 2) AS net_payout_lakhs_inr,
            COUNT(*) FILTER (WHERE e.is_anomaly_spike) AS flagged_spikes
        FROM {events_src} AS e
        ASOF JOIN {mdr_src} AS m
            ON e.psp_network = m.psp_network
           AND e.event_ts >= m.effective_ts
        GROUP BY e.merchant_id
        ORDER BY gross_lakhs_inr DESC;
    """

    t_csv = time.perf_counter()
    enriched_df.write_csv(csv_handoff)
    mdr_schedule_df.write_csv(csv_mdr)
    _ = con.execute(
        recon_sql_template.format(
            events_src=f"read_csv('{csv_handoff.as_posix()}')",
            mdr_src=f"read_csv('{csv_mdr.as_posix()}')",
        )
    ).fetchall()
    csv_roundtrip_ms = round((time.perf_counter() - t_csv) * 1000.0, 2)

    # -------------------------------------------------------------------------
    # Stage 3B (The Zero-Copy Arrow Magic!): DuckDB queries `enriched_df` directly!
    # -------------------------------------------------------------------------
    zero_copy_sql = recon_sql_template.format(events_src="enriched_df", mdr_src="mdr_schedule_df")
    con.execute(zero_copy_sql).fetchall()  # warmup Arrow bridge

    timings = []
    merchant_recon_rows = []
    for _ in range(5):
        t0 = time.perf_counter()
        merchant_recon_rows = con.execute(zero_copy_sql).fetchall()
        timings.append((time.perf_counter() - t0) * 1000.0)
    timings.sort()
    duckdb_zero_copy_ms = round(timings[2], 2)

    handoff_speedup_x = round(csv_roundtrip_ms / duckdb_zero_copy_ms, 1)
    total_e2e_ms = round(pydantic_ms + polars_ms + duckdb_zero_copy_ms, 2)

    for p in (csv_handoff, csv_mdr):
        if p.exists():
            p.unlink()
    if tmp_dir.exists():
        tmp_dir.rmdir()

    import pydantic

    summary = {
        "recipe": "arrow-fintech-recon",
        "stack": [
            f"pydantic/pydantic v{pydantic.__version__}",
            f"pola-rs/polars v{pl.__version__}",
            f"duckdb/duckdb v{duckdb.__version__}",
        ],
        "python": platform.python_version(),
        "machine": f"{platform.system()} {platform.machine()}",
        "total_raw_webhooks": TOTAL_WEBHOOKS,
        "valid_events": len(clean_rows),
        "quarantined_dlq_events": TOTAL_WEBHOOKS - len(clean_rows),
        "dlq_breakdown_by_field": dlq_reasons,
        "stage_timings_ms": {
            "stage1_pydantic_rust_validation_ms": pydantic_ms,
            "stage1_throughput_events_per_sec": pydantic_eps,
            "stage2_polars_lazy_window_ms": polars_ms,
            "stage3_duckdb_zero_copy_asof_ms": duckdb_zero_copy_ms,
            "anti_pattern_csv_handoff_ms": csv_roundtrip_ms,
            "zero_copy_handoff_speedup_x": handoff_speedup_x,
            "total_pipeline_e2e_ms": total_e2e_ms,
        },
        "merchant_settlement_ledger": [
            {
                "merchant_id": r[0],
                "settled_txns": r[1],
                "gross_lakhs_inr": float(r[2]),
                "total_mdr_fee_inr": float(r[3]),
                "net_payout_lakhs_inr": float(r[4]),
                "flagged_spikes": int(r[5]),
            }
            for r in merchant_recon_rows
        ],
    }

    (base_dir / "results.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")

    print("=" * 78)
    print("Stack Recipe #2 · Zero-Copy Fintech Recon (Pydantic v2 + Polars + DuckDB 2.0)")
    print("=" * 78)
    print(
        f"Stage 1 (Pydantic v2) : {TOTAL_WEBHOOKS:,} webhooks validated in {pydantic_ms} ms "
        f"({pydantic_eps:,} ev/s) | {summary['quarantined_dlq_events']:,} quarantined to DLQ {dlq_reasons}"
    )
    print(
        f"Stage 2 (Polars Rust) : 96k+ events rolling z-score & anomaly flags in {polars_ms} ms"
    )
    print(
        f"Stage 3 (DuckDB ASOF) : Zero-Copy Arrow ASOF JOIN in {duckdb_zero_copy_ms} ms "
        f"(vs {csv_roundtrip_ms} ms CSV handoff -> {handoff_speedup_x}x faster handoff!)"
    )
    print(f"Total End-to-End      : {total_e2e_ms} ms for 100,000 raw fintech webhooks!")


if __name__ == "__main__":
    main()
