# LinkedIn Launch Pack: Astral uv (`astral-sh/uv` v0.11.11)

**Card Image:** `linkedin/uv-card.png` (1200x675)

---

I pre-warmed both `pip` and `uv` wheel caches on my Mac so Wi-Fi speed wouldn't skew the test, then timed creating a clean Python 3.13 virtualenv + installing 16 wheels (`pydantic`, `httpx`, `rich`, `click`):

- `python3 -m venv` + `pip install`: **3,838.8 ms**
- `uv venv` + `uv pip install`: **128.9 ms** (**29.8x faster**)

Why is it nearly 30x faster even when `pip` already has every wheel cached locally?

`pip` spawns Python, imports `pip`, unzips 16 `.whl` archives, and copies thousands of files into `.venv/lib/site-packages`.

`uv` keeps pre-unpacked wheel trees in a global cache and uses APFS `clonefile()` / Linux hardlinks to wire your `.venv` in milliseconds with **0 duplicate disk bytes**.

Even better: with **PEP 723 inline script metadata** (`# /// script`), you can declare dependencies in a comment at the top of a single `.py` file and run `uv run pep723_demo.py` in **97.4 ms** with zero manual `venv` or `requirements.txt` clutter.

3 gotchas worth knowing before switching CI:
1. Don't mix `uv pip install` with `uv add` inside lockfile-managed repos.
2. Set `UV_LINK_MODE=copy` in Docker when `--mount=type=cache,target=/root/.cache/uv` lives on a separate filesystem from `/app/.venv`.
3. Add `exclude-newer` in standalone ops scripts so dependency resolution stays reproducible next year.

Interactive guide + CI time-saved calculator: https://diyu04.github.io/try-this-repo/guides/uv.html
Reproducible benchmark code: https://github.com/Diyu04/try-this-repo

#Python #DevTools #Rust #SoftwareEngineering #OpenSource
