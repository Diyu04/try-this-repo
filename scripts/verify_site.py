#!/usr/bin/env python3
"""CI & local integrity gate for Try This Repo v1."""
from __future__ import annotations

import json
import re
import struct
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

GUIDES = [
    "markitdown",
    "duckdb",
    "hono",
    "uv",
    "biome",
    "doc-rag-edge-stack",
    "arrow-fintech-recon",
]

CF_BEACON_TOKEN = "9e5a9ba1da314895b0d8b322be661e80"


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
        raw_bench = bench_file.read_text(encoding="utf-8")
        if "—" in raw_bench or "\\u2014" in raw_bench:
            errors.append("data/benchmarks.json contains forbidden em-dash")
        bench = json.loads(raw_bench)
        if len(bench.get("repos", {})) < 5:
            errors.append("Expected at least 5 single-repo benchmarks in data/benchmarks.json")
        if len(bench.get("recipes", {})) < 2:
            errors.append("Expected at least 2 multi-repo stack recipes in data/benchmarks.json")

    # 2. Verify RSS 2.0 feed (feed.xml)
    feed_path = ROOT / "feed.xml"
    if not feed_path.exists():
        errors.append("Missing feed.xml RSS feed")
    else:
        feed_txt = feed_path.read_text(encoding="utf-8")
        if "—" in feed_txt or "&mdash;" in feed_txt:
            errors.append("feed.xml contains forbidden em-dash")
        root_el = ET.fromstring(feed_txt)
        items = root_el.findall("./channel/item")
        if len(items) != len(GUIDES):
            errors.append(f"feed.xml has {len(items)} <item> nodes, expected {len(GUIDES)}")

    # 3. Verify Hub OG image
    hub_og = ROOT / "assets" / "og-hub.png"
    if not hub_og.exists():
        errors.append("Missing assets/og-hub.png")
    elif read_png_dimensions(hub_og) != (1200, 675):
        errors.append(f"assets/og-hub.png must be 1200x675, got {read_png_dimensions(hub_og)}")

    # 4. Verify index.html, linkedin/preview.html & all 7 guide pages
    html_files = (
        [ROOT / "index.html", ROOT / "linkedin" / "preview.html"]
        + [ROOT / "guides" / f"{slug}.html" for slug in GUIDES]
    )
    for hf in html_files:
        if not hf.exists():
            errors.append(f"Missing HTML page: {hf.relative_to(ROOT)}")
            continue
        errors.extend(check_local_links(hf))
        txt = hf.read_text(encoding="utf-8")
        if "—" in txt or "&mdash;" in txt:
            errors.append(f"{hf.relative_to(ROOT)} contains forbidden em-dash")
        if 'data-theme="light"' not in txt or "prefers-color-scheme: dark" in txt:
            errors.append(f"{hf.relative_to(ROOT)} must default unconditionally to data-theme=\"light\"")
        if CF_BEACON_TOKEN not in txt or "static.cloudflareinsights.com/beacon.min.js" not in txt:
            errors.append(f"{hf.relative_to(ROOT)} missing Cloudflare Web Analytics beacon")
        if 'property="og:image"' not in txt or 'name="twitter:card"' not in txt:
            errors.append(f"{hf.relative_to(ROOT)} missing OpenGraph / Twitter image metadata")
        if 'application/rss+xml' not in txt:
            errors.append(f"{hf.relative_to(ROOT)} missing RSS autodiscovery link")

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
        if "data-copy-permalink" not in txt or "data-export-bench" not in txt:
            errors.append(f"{slug}.html missing v1 Permalink / Export JSON toolbar")

    # 5. Verify LinkedIn posts & exact 1200x675 PNG cards
    for slug in GUIDES:
        post_md = ROOT / "linkedin" / f"{slug}-post.md"
        card_png = ROOT / "linkedin" / f"{slug}-card.png"
        if not post_md.exists():
            errors.append(f"Missing LinkedIn post: linkedin/{slug}-post.md")
        else:
            p_txt = post_md.read_text(encoding="utf-8")
            if "—" in p_txt or "&mdash;" in p_txt:
                errors.append(f"linkedin/{slug}-post.md contains forbidden em-dash")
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

    # 6. Ensure no .venv or node_modules are tracked by git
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
        f"INTEGRITY CHECK PASSED: {len(html_files)} HTML pages, feed.xml RSS, 0 em-dashes, "
        f"Cloudflare beacon intact, {len(GUIDES)} SVGs + {len(GUIDES)} LinkedIn 1200x675 cards + og-hub.png!"
    )


if __name__ == "__main__":
    main()
