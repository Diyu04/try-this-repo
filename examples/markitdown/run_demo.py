"""Run real MarkItDown conversions across XLSX, DOCX, PPTX, and bloated HTML."""
from __future__ import annotations

import importlib.metadata
import json
import platform
import time
from pathlib import Path

from markitdown import MarkItDown
from generate_docs import build_sample_docs


def est_tokens(char_count: int) -> int:
    return max(1, round(char_count / 4))


def main() -> None:
    base_dir = Path(__file__).parent
    sample_dir = base_dir / "sample_docs"
    files = build_sample_docs(sample_dir)

    md = MarkItDown(enable_plugins=False)
    version = importlib.metadata.version("markitdown")

    # Warmup import/converter path once
    _ = md.convert(str(files[-1]))

    records = []
    t_total_start = time.perf_counter()
    for path in files:
        raw_bytes = path.stat().st_size
        t0 = time.perf_counter()
        result = md.convert(str(path))
        elapsed_ms = (time.perf_counter() - t0) * 1000.0

        markdown_text = result.text_content.strip()
        md_bytes = len(markdown_text.encode("utf-8"))
        savings_pct = round((1.0 - (md_bytes / raw_bytes)) * 100.0, 1)

        records.append(
            {
                "file": path.name,
                "format": path.suffix.lstrip(".").upper(),
                "raw_bytes": raw_bytes,
                "markdown_bytes": md_bytes,
                "est_llm_tokens": est_tokens(len(markdown_text)),
                "size_reduction_pct": savings_pct,
                "latency_ms": round(elapsed_ms, 2),
                "markdown_preview": markdown_text,
            }
        )
    total_ms = round((time.perf_counter() - t_total_start) * 1000.0, 2)

    raw_total = sum(r["raw_bytes"] for r in records)
    md_total = sum(r["markdown_bytes"] for r in records)
    overall_reduction_pct = round((1.0 - (md_total / raw_total)) * 100.0, 1)

    html_rec = next(r for r in records if r["format"] == "HTML")
    html_raw_tokens = est_tokens(html_rec["raw_bytes"])
    html_token_reduction_pct = round(
        (1.0 - (html_rec["est_llm_tokens"] / html_raw_tokens)) * 100.0, 1
    )

    summary = {
        "tool": "microsoft/markitdown",
        "version": version,
        "python": platform.python_version(),
        "machine": f"{platform.system()} {platform.machine()}",
        "files_converted": len(records),
        "total_latency_ms": total_ms,
        "total_raw_bytes": raw_total,
        "total_markdown_bytes": md_total,
        "overall_byte_reduction_pct": overall_reduction_pct,
        "html_raw_est_tokens": html_raw_tokens,
        "html_clean_est_tokens": html_rec["est_llm_tokens"],
        "html_token_savings_pct": html_token_reduction_pct,
        "files": records,
    }

    out_json = base_dir / "results.json"
    out_json.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    print(f"MarkItDown v{version} · Verified Multi-Format Conversion Benchmark")
    print("=" * 76)
    print(f"{'File':<28} {'Fmt':<6} {'Raw Bytes':>10} {'MD Bytes':>10} {'Tokens':>8} {'Time':>9}")
    print("-" * 76)
    for r in records:
        print(
            f"{r['file']:<28} {r['format']:<6} {r['raw_bytes']:>10,} "
            f"{r['markdown_bytes']:>10,} {r['est_llm_tokens']:>8,} {r['latency_ms']:>7.2f}ms"
        )
    print("-" * 76)
    print(
        f"TOTAL ({len(records)} messy docs -> LLM Markdown): {raw_total:,} B -> {md_total:,} B "
        f"({overall_reduction_pct}% smaller) in {total_ms:.2f} ms"
    )
    print(
        f"HTML Invoice Token Diet: ~{html_raw_tokens:,} raw DOM tokens -> "
        f"{html_rec['est_llm_tokens']} clean Markdown tokens ({html_token_reduction_pct}% saved!)"
    )


if __name__ == "__main__":
    main()
