#!/usr/bin/env python3
"""CI & local integrity gate for Try This Repo."""
from __future__ import annotations

import json
import re
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

GUIDES = [
    "markitdown",
    "duckdb",
    "hono",
    "doc-rag-edge-stack",
    "arrow-fintech-recon",
]


def read_png_dimensions(png_path: Path) -> tuple[int, int]:
    data = png_path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"{png_path} is not a valid PNG")
    width, height = struct.unpack(">II", data[16:24])
    return width, height


def check_local_links(html_path: Path) -> list[str]:
    errs = []
    content = html_path.read_text(encoding="utf-8")
    for attr_val in re.findall(r'(?:href|src)="([^"]+)"', content):
        if attr_val.startswith(("http://", "https://", "mailto:", "#")):
            continue
        clean_target = attr_val.split("#")[0].split("?")[0]
        if not clean_target:
            continue
        resolved = (html_path.parent / clean_target).resolve()
        if not resolved.exists():
            errs.append(f"{html_path.relative_to(ROOT)} -> broken relative link '{attr_val}'")
    return errs


def main() -> None:
    errors: list[str] = []

    # 1. Verify benchmark JSON files exist and are valid
    bench_file = ROOT / "data" / "benchmarks.json"
    if not bench_file.exists():
        errors.append("Missing data/benchmarks.json")
    else:
        bench = json.loads(bench_file.read_text(encoding="utf-8"))
        if len(bench.get("repos", {})) < 3:
            errors.append("Expected at least 3 single-repo benchmarks in data/benchmarks.json")
        if len(bench.get("recipes", {})) < 2:
            errors.append("Expected at least 2 multi-repo stack recipes in data/benchmarks.json")

    # 2. Verify index.html & all 5 guide pages
    html_files = [ROOT / "index.html"] + [ROOT / "guides" / f"{slug}.html" for slug in GUIDES]
    for hf in html_files:
        if not hf.exists():
            errors.append(f"Missing HTML page: {hf.relative_to(ROOT)}")
            continue
        errors.extend(check_local_links(hf))

    for slug in GUIDES:
        gp = ROOT / "guides" / f"{slug}.html"
        if not gp.exists():
            continue
        txt = gp.read_text(encoding="utf-8")
        if "Why Care in 15 Seconds" not in txt:
            errors.append(f"{slug}.html missing 'Why Care in 15 Seconds' hook")
        if "<svg" not in txt:
            errors.append(f"{slug}.html missing inline <svg> diagram")
        if 'class="copy-btn"' not in txt:
            errors.append(f"{slug}.html missing 1-click Copy buttons")
        if "Gotchas" not in txt:
            errors.append(f"{slug}.html missing Beginner Gotchas section")

    # 3. Verify LinkedIn posts & exact 1200x675 PNG cards
    for slug in GUIDES:
        post_md = ROOT / "linkedin" / f"{slug}-post.md"
        card_png = ROOT / "linkedin" / f"{slug}-card.png"
        if not post_md.exists():
            errors.append(f"Missing LinkedIn post: linkedin/{slug}-post.md")
        else:
            p_txt = post_md.read_text(encoding="utf-8")
            if f"https://diyu04.github.io/try-this-repo/guides/{slug}.html" not in p_txt:
                errors.append(f"linkedin/{slug}-post.md missing live guide URL")
            if "https://github.com/Diyu04/try-this-repo" not in p_txt:
                errors.append(f"linkedin/{slug}-post.md missing GitHub repo URL")

        if not card_png.exists():
            errors.append(f"Missing LinkedIn card PNG: linkedin/{slug}-card.png")
        else:
            w, h = read_png_dimensions(card_png)
            if (w, h) != (1200, 675):
                errors.append(f"linkedin/{slug}-card.png has dimensions {w}x{h}, expected 1200x675")

    # 4. Ensure no .venv or node_modules are tracked by git
    tracked = subprocess.check_output(
        ["git", "-C", str(ROOT), "ls-files"], text=True
    ).splitlines()
    for path_str in tracked:
        if "node_modules/" in path_str or ".venv/" in path_str:
            errors.append(f"Forbidden environment file tracked in git: {path_str}")

    if errors:
        print("INTEGRITY CHECK FAILED:", file=sys.stderr)
        for e in errors:
            print(f"  [x] {e}", file=sys.stderr)
        sys.exit(1)

    print(
        f"INTEGRITY CHECK PASSED: {len(html_files)} HTML pages, 0 broken links, "
        f"5 inline SVGs, 5 LinkedIn posts + 5 verified 1200x675 PNG cards!"
    )


if __name__ == "__main__":
    main()
