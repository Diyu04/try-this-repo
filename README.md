# Try This Repo (`try-this-repo` · v1)

> **Field-tested 5-minute visual tutorials, live browser playgrounds & multi-repo stack recipes** for high-velocity open-source developer tools, built and benchmarked locally by **Diya Bajaj** ([Portfolio](https://diyu04.github.io/) · [GitHub](https://github.com/Diyu04) · [LinkedIn](https://www.linkedin.com/in/diya-bajaj-740839261/) · [RSS Feed](https://diyu04.github.io/try-this-repo/feed.xml)).

**Live Site:** [https://diyu04.github.io/try-this-repo/](https://diyu04.github.io/try-this-repo/)

---

## Why This Exists

Every week, trending GitHub repositories flood developer feeds, yet most tutorials just copy-paste `README.md` snippets with toy strings. **Try This Repo** installs each tool inside a clean isolated sandbox (`uv` venv or `npm` folder), runs realistic domain workloads, measures real wall-clock timings, documents the exact gotchas that bite beginners, and embeds live in-browser SQL and Okapi BM25 playgrounds.

## Verified Benchmarks (Apple Silicon `Darwin arm64`)

### Flagship Multi-Repo Stack Recipes

| Recipe | Combined Stack | Workload | Verified Result | Code |
| :--- | :--- | :--- | :--- | :--- |
| **[Zero-Cloud Document Search & RAG API](https://diyu04.github.io/try-this-repo/guides/doc-rag-edge-stack.html)** | `markitdown` v0.1.10 + `duckdb` v2.0.1 (`fts` BM25) + `hono` v5.0.7 + `zod` | 6 Office/HTML docs (`133.9 KB`) -> 16 heading chunks -> Parquet BM25 -> Typed RPC | **`200.76 ms`** cold build to answer · **`-96.9%`** index size · **`67,859`** req/s | [`examples/recipes/doc-rag-edge-stack/`](./examples/recipes/doc-rag-edge-stack/) |
| **[Zero-Copy Fintech Recon Pipeline](https://diyu04.github.io/try-this-repo/guides/arrow-fintech-recon.html)** | `pydantic` v2.14.4 + `polars` v2.2.0 + `duckdb` v2.0.1 (`ASOF JOIN`) | 100,000 raw UPI webhooks (w/ malformed DLQ) + rolling z-scores + intraday MDR `ASOF JOIN` | **`91.16 ms`** end-to-end · **`1.70M`** validations/s · **`6.8x`** faster Zero-Copy Arrow handoff vs CSV | [`examples/recipes/arrow-fintech-recon/`](./examples/recipes/arrow-fintech-recon/) |

### Single-Repo Deep Dives

| Tool | Stars / Tested Version | Workload | Verified Result | Code |
| :--- | :--- | :--- | :--- | :--- |
| **[Microsoft MarkItDown](https://diyu04.github.io/try-this-repo/guides/markitdown.html)** | `205.7K ★` · `v0.1.10` | `.xlsx` (2 tabs), `.docx` SLA, `.pptx` + speaker notes, bloated `.html` GST invoice | **`96,440 B -> 2,471 B`** (`-97.4%`) in **`124.07 ms`** · HTML tokens **`-97.2%`** | [`examples/markitdown/`](./examples/markitdown/) |
| **[DuckDB 2.0](https://diyu04.github.io/try-this-repo/guides/duckdb.html)** | `44.7K ★` · `v2.0.1` | 1,000,000 Indian UPI rows (`60.71 MB` CSV -> `6.32 MB` ZSTD Parquet) vs Python & SQLite | **`8.6 ms`** Parquet window SQL (**`67.8x`** vs Python loop, **`160.4x`** vs SQLite E2E) | [`examples/duckdb/`](./examples/duckdb/) |
| **[Hono v5](https://diyu04.github.io/try-this-repo/guides/hono.html)** | `33.8K ★` · `v5.0.7` | 49-line strict TypeScript API + `@hono/zod-validator` + `hc<AppType>` RPC (10K reqs) | **`374,964 req/s`** GET (`2.7 µs`) · **`95,599 req/s`** Zod POST (`9.1 µs` p50) | [`examples/hono/`](./examples/hono/) |
| **[Astral uv](https://diyu04.github.io/try-this-repo/guides/uv.html)** | `94.2K ★` · `v0.11.11` | Clean Python 3.13 venv + 16 cached wheels (`pydantic`, `httpx`, `rich`, `click`) + PEP 723 | **`128.92 ms`** E2E (**`29.8x`** vs `venv + pip`) · **`97.39 ms`** PEP 723 script | [`examples/uv/`](./examples/uv/) |
| **[Biome](https://diyu04.github.io/try-this-repo/guides/biome.html)** | `26.7K ★` · `v1.9.4` | 120 TypeScript files (`18,930 LOC`, `517 KB`, 60 lint errors) vs Prettier v3.10 + ESLint v9 | **`127.57 ms`** single-pass check (**`10.6x`** faster than Prettier + ESLint `1,347.73 ms`) | [`examples/biome/`](./examples/biome/) |

---

## Repository Structure

```text
try-this-repo/
├── index.html                        # Editorial hub with Light/Dark mode, URL-synced filters & search
├── feed.xml                          # RSS 2.0 feed for all 7 guides
├── assets/                           # Design system, og-hub.png & live SQL/BM25 playground modules
├── guides/                           # 7 standalone 5-minute interactive visual guides
│   ├── markitdown.html
│   ├── duckdb.html
│   ├── hono.html
│   ├── uv.html
│   ├── biome.html
│   ├── doc-rag-edge-stack.html
│   └── arrow-fintech-recon.html
├── data/benchmarks.json              # Machine-verified benchmark outputs across all 7 runs
├── examples/                         # Isolated per-project sandboxes (zero global pollution)
│   ├── markitdown/
│   ├── duckdb/
│   ├── hono/
│   ├── uv/
│   ├── biome/
│   └── recipes/
│       ├── doc-rag-edge-stack/
│       └── arrow-fintech-recon/
├── linkedin/                         # Ready-to-publish LinkedIn posts + 1200x675 PNG cards
├── tests/playground.test.mjs         # Node unit tests for BM25, live SQL engine, CSV & URL state
├── scripts/verify_site.py            # CI HTML, RSS, OG, link, SVG, em-dash & asset integrity gate
└── .github/workflows/deploy.yml      # Automated CI test gate + GitHub Pages deployment
```

## Run & Verify Locally

```bash
# Run unit tests & site integrity gate
node --test tests/playground.test.mjs
python3 scripts/verify_site.py

# Run Playwright visual & layout QA (Desktop 1440x900 + Mobile 390x844, Light + Dark)
node scripts/visual_qa.mjs

# Re-run any isolated benchmark (requires uv / Node 20+)
python3 examples/uv/benchmark_uv.py
npm --prefix examples/biome run bench
npm --prefix examples/hono run bench
uv run --project examples/markitdown examples/markitdown/run_demo.py
uv run --project examples/duckdb examples/duckdb/benchmark_upi.py
uv run --project examples/recipes/arrow-fintech-recon examples/recipes/arrow-fintech-recon/run_recon.py
```

---

Created by **Diya Bajaj** · `diyabajaj04@gmail.com`
