"""Stage 1 & 2 of Stack Recipe #1:
Convert messy multi-format enterprise docs via MarkItDown -> Heading-aware chunks ->
DuckDB 2.0 native FTS (Okapi BM25) index + ZSTD Parquet export.
"""
from __future__ import annotations

import importlib.metadata
import json
import re
import sys
import time
from pathlib import Path

import duckdb
from docx import Document
from markitdown import MarkItDown

# Reuse the 4 core enterprise docs generator + add 2 extra domain docs
REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO_ROOT / "examples" / "markitdown"))
from generate_docs import build_sample_docs  # noqa: E402


def build_corpus(out_dir: Path) -> list[Path]:
    files = build_sample_docs(out_dir)

    # 5. Incident Postmortem HTML
    postmortem = out_dir / "redis_failover_postmortem.html"
    postmortem.write_text(
        """<!DOCTYPE html><html><head><style>.nav{display:flex;padding:12px;}</style></head>
        <body>
          <h1>SEV-2 Postmortem: Webhook Queue Stall in ap-south-1</h1>
          <h2>Root Cause & Recovery</h2>
          <p>Connection pool exhaustion during IPL peak traffic spiked webhook p99 to 4.8s.
          Switching batch ingestion to DuckDB ZSTD Parquet reduced memory pressure by 78% and restored p99 to 19ms.</p>
          <h2>Action Items</h2>
          <ul>
            <li>Enforce Zod payload caps (max 256 KB) at the Hono edge gateway.</li>
            <li>Keep Redis maxclients alert threshold at 70% capacity.</li>
          </ul>
        </body></html>""",
        encoding="utf-8",
    )
    files.append(postmortem)

    # 6. Rate-Limit Policy DOCX
    policy_doc = Document()
    policy_doc.add_heading("Edge Gateway Rate-Limit & Token Quota Policy", level=1)
    policy_doc.add_paragraph(
        "All external RAG API tenants authenticate via HMAC-SHA256 bearer keys at the Hono edge worker."
    )
    policy_doc.add_heading("Burst Quotas by Plan", level=2)
    policy_doc.add_paragraph(
        "Enterprise AI orgs receive 1,200 RPM and 4,000,000 prompt tokens/min; Growth RAG orgs receive 300 RPM."
    )
    policy_path = out_dir / "edge_gateway_quota_policy.docx"
    policy_doc.save(policy_path)
    files.append(policy_path)

    return files


def chunk_markdown(md_text: str, source_file: str, doc_format: str) -> list[dict]:
    sections = re.split(r"(?m)^(?=#+\s)", md_text.strip())
    chunks = []
    for idx, raw_sec in enumerate(sections):
        sec = raw_sec.strip()
        if not sec:
            continue
        lines = sec.splitlines()
        first_line = lines[0].lstrip("#").strip() if lines[0].startswith("#") else source_file
        body = sec
        est_tokens = max(1, round(len(body) / 4))
        chunks.append(
            {
                "chunk_id": f"{Path(source_file).stem}::s{idx}",
                "source_file": source_file,
                "doc_format": doc_format,
                "section_title": first_line[:90],
                "content": body,
                "est_tokens": est_tokens,
            }
        )
    return chunks


def main() -> None:
    base_dir = Path(__file__).parent
    sample_dir = base_dir / "sample_docs"
    tmp_dir = base_dir / "data_tmp"
    tmp_dir.mkdir(parents=True, exist_ok=True)

    files = build_corpus(sample_dir)
    raw_corpus_bytes = sum(f.stat().st_size for f in files)

    md = MarkItDown(enable_plugins=False)
    _ = md.convert(str(files[-2]))  # warmup

    # Stage 1: MarkItDown multi-format normalization + heading chunking
    t_s1 = time.perf_counter()
    all_chunks: list[dict] = []
    for f in files:
        res = md.convert(str(f))
        all_chunks.extend(chunk_markdown(res.text_content, f.name, f.suffix.lstrip(".").upper()))
    stage1_ms = round((time.perf_counter() - t_s1) * 1000.0, 2)

    # Stage 2: DuckDB 2.0 Table + Native Okapi BM25 FTS Index + ZSTD Parquet Export
    con = duckdb.connect()
    con.execute("INSTALL fts; LOAD fts;")

    t_s2 = time.perf_counter()
    con.execute(
        """
        CREATE TABLE doc_chunks (
            chunk_id VARCHAR,
            source_file VARCHAR,
            doc_format VARCHAR,
            section_title VARCHAR,
            content VARCHAR,
            est_tokens INTEGER
        );
        """
    )
    con.executemany(
        "INSERT INTO doc_chunks VALUES (?, ?, ?, ?, ?, ?);",
        [
            (c["chunk_id"], c["source_file"], c["doc_format"], c["section_title"], c["content"], c["est_tokens"])
            for c in all_chunks
        ],
    )
    parquet_path = tmp_dir / "rag_chunks.parquet"
    con.execute(f"COPY doc_chunks TO '{parquet_path.as_posix()}' (FORMAT PARQUET, COMPRESSION ZSTD);")
    con.execute(
        "PRAGMA create_fts_index('doc_chunks', 'chunk_id', 'section_title', 'content', overwrite=1);"
    )
    stage2_index_ms = round((time.perf_counter() - t_s2) * 1000.0, 2)
    parquet_bytes = parquet_path.stat().st_size

    # Run verified BM25 hybrid SQL queries in DuckDB
    sample_queries = [
        "DPDP Act PII tokenization vector indexing",
        "H100 Spot Mumbai GPU spend",
        "IGST 18% invoice payable NEFT",
        "Hono edge gateway Zod payload Redis",
    ]
    bm25_results = {}
    query_timings_ms = []
    sql = """
        WITH scored AS (
            SELECT
                chunk_id,
                source_file,
                doc_format,
                section_title,
                est_tokens,
                ROUND(fts_main_doc_chunks.match_bm25(chunk_id, ?), 3) AS bm25_score,
                content
            FROM doc_chunks
        )
        SELECT chunk_id, source_file, doc_format, section_title, est_tokens, bm25_score, content
        FROM scored
        WHERE bm25_score IS NOT NULL
        ORDER BY bm25_score DESC
        LIMIT 3;
    """
    # warmup
    con.execute(sql, [sample_queries[0]]).fetchall()

    for q in sample_queries:
        t0 = time.perf_counter()
        rows = con.execute(sql, [q]).fetchall()
        q_ms = (time.perf_counter() - t0) * 1000.0
        query_timings_ms.append(q_ms)
        bm25_results[q] = [
            {
                "chunk_id": r[0],
                "source_file": r[1],
                "doc_format": r[2],
                "section_title": r[3],
                "est_tokens": r[4],
                "bm25_score": float(r[5]),
                "snippet": r[6][:220],
            }
            for r in rows
        ]

    avg_bm25_ms = round(sum(query_timings_ms) / len(query_timings_ms), 2)

    # Export clean chunk index JSON for Stage 3 Hono Edge RPC Gateway
    stage12_payload = {
        "markitdown_version": importlib.metadata.version("markitdown"),
        "duckdb_version": duckdb.__version__,
        "docs_ingested": len(files),
        "chunks_created": len(all_chunks),
        "raw_corpus_bytes": raw_corpus_bytes,
        "parquet_index_bytes": parquet_bytes,
        "compression_pct": round((1.0 - parquet_bytes / raw_corpus_bytes) * 100.0, 1),
        "stage1_markitdown_ms": stage1_ms,
        "stage2_duckdb_fts_index_ms": stage2_index_ms,
        "duckdb_bm25_avg_query_ms": avg_bm25_ms,
        "chunks": all_chunks,
        "duckdb_bm25_verified_queries": bm25_results,
    }
    (tmp_dir / "stage12_index.json").write_text(json.dumps(stage12_payload, indent=2), encoding="utf-8")

    if parquet_path.exists():
        parquet_path.unlink()

    print(
        f"[Stage 1+2 OK] {len(files)} docs ({raw_corpus_bytes:,} B) -> {len(all_chunks)} Markdown chunks "
        f"({parquet_bytes:,} B Parquet, -{stage12_payload['compression_pct']}%) | "
        f"MarkItDown: {stage1_ms}ms | DuckDB FTS Index: {stage2_index_ms}ms | BM25 SQL avg: {avg_bm25_ms}ms"
    )


if __name__ == "__main__":
    main()
