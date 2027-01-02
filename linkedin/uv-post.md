Creating a clean Python 3.13 virtualenv + installing 16 cached wheels took 3,838.8 ms with venv + pip.
Astral's uv finished the exact same job in 128.9 ms (29.8x faster).

To eliminate Wi-Fi noise, I pre-warmed both pip and uv caches locally on my Mac before timing a 16-wheel stack (pydantic, httpx, rich, click):

• Empty virtualenv: python3 -m venv took 1,325.4 ms vs uv venv in 37.7 ms (35.1x faster)
• Warm 16-wheel install: pip install took 2,513.3 ms vs uv pip in 91.2 ms (27.6x faster)
• PEP 723 single-file script (uv run pep723_demo.py): 97.4 ms with zero manual venv folders

Why is uv nearly 30x faster even when pip already has every wheel cached?
pip boots Python, imports pip, unzips 16 .whl ZIP archives, and copies thousands of files into site-packages. uv keeps pre-unpacked wheel trees in a global cache and uses APFS clonefile() / Linux hardlinks to wire your .venv with zero duplicate disk bytes.

3 practical gotchas before switching your CI:
1. Don't mix "uv pip install" with "uv add" inside lockfile-managed projects.
2. Set UV_LINK_MODE=copy in Docker when --mount=type=cache,target=/root/.cache/uv lives on a separate filesystem from /app/.venv.
3. Add exclude-newer inside PEP 723 "# /// script" blocks so standalone ops scripts resolve identical wheels next year.

Interactive guide + CI wait-time calculator: https://diyu04.github.io/try-this-repo/guides/uv.html
Benchmark sandbox: https://github.com/Diyu04/try-this-repo/tree/main/examples/uv

#Python #DevTools #Rust #SoftwareEngineering #OpenSource
