#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "pydantic>=2.10",
#   "rich>=13.9",
# ]
# ///
"""Self-contained PEP 723 single-file script: zero manual venv or requirements.txt needed."""
from __future__ import annotations

import json
from pydantic import BaseModel, Field


class PayoutWebhook(BaseModel):
    utr: str = Field(min_length=10, max_length=22)
    merchant: str
    amount_inr: float = Field(gt=0)
    corridor: str


SAMPLE_BATCH = [
    {"utr": "UTR2026BLR00981", "merchant": "Zepto HSR", "amount_inr": 1480.50, "corridor": "BLR-HSR"},
    {"utr": "UTR2026MUM00412", "merchant": "BlueTokai BKC", "amount_inr": 620.00, "corridor": "MUM-BKC"},
    {"utr": "BAD", "merchant": "Broken Hook", "amount_inr": -50.0, "corridor": "DEL-NCR"},
]


def main() -> None:
    valid, rejected = 0, 0
    total_inr = 0.0
    for raw in SAMPLE_BATCH:
        try:
            ev = PayoutWebhook.model_validate(raw)
            valid += 1
            total_inr += ev.amount_inr
        except Exception:
            rejected += 1
    print(json.dumps({"ok": True, "valid": valid, "rejected": rejected, "settled_inr": total_inr}))


if __name__ == "__main__":
    main()
