"""Reproducible local benchmark: astral-sh/uv vs python -m venv + pip on Apple Silicon.

Measures three real developer workflows with warm local wheel caches (zero Wi-Fi noise):
1. Empty virtualenv creation: `python3 -m venv` vs `uv venv`
2. Installing a 4-top-level / ~16-wheel Python stack (`pydantic`, `httpx`, `rich`, `click`)
   into a brand-new virtualenv: `pip install` vs `uv pip install`
3. Running a zero-setup PEP 723 inline-metadata script (`uv run pep723_demo.py`)
"""
from __future__ import annotations

import json
import platform
import shutil
import statistics
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
PACKAGES = ["pydantic==2.11.3", "httpx==0.28.1", "rich==14.0.0", "click==8.1.8"]
RUNS = 3


def run_cmd(cmd: list[str], cwd: Path | None = None) -> tuple[float, str]:
    t0 = time.perf_counter()
    proc = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, check=True)
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    return elapsed_ms, proc.stdout.strip()


def main() -> None:
    uv_bin = shutil.which("uv")
    if not uv_bin:
        raise RuntimeError("uv binary not found on PATH")

    _, uv_ver_raw = run_cmd([uv_bin, "--version"])
    uv_version = uv_ver_raw.split()[1]
    py_version = platform.python_version()

    with tempfile.TemporaryDirectory(prefix="ttr_uv_bench_") as tmp_root_str:
        tmp_root = Path(tmp_root_str)

        # Warm both pip wheel cache and uv global cache once before timing
        warm_venv = tmp_root / "warm_std"
        run_cmd([sys.executable, "-m", "venv", str(warm_venv)])
        pip_bin = warm_venv / "bin" / "pip"
        run_cmd([str(pip_bin), "install", "--quiet", "--upgrade", "pip"])
        run_cmd([str(pip_bin), "install", "--quiet", *PACKAGES])

        warm_uv = tmp_root / "warm_uv"
        run_cmd([uv_bin, "venv", "--quiet", "--python", sys.executable, str(warm_uv)])
        run_cmd([uv_bin, "pip", "install", "--quiet", "--python", str(warm_uv / "bin" / "python"), *PACKAGES])

        # Count installed distributions in the resolved stack
        _, freeze_out = run_cmd([uv_bin, "pip", "list", "--format=json", "--python", str(warm_uv / "bin" / "python")])
        installed_wheels = len(json.loads(freeze_out))

        # Warm PEP 723 script cache once
        pep_script = HERE / "pep723_demo.py"
        run_cmd([uv_bin, "run", "--quiet", str(pep_script)])

        std_venv_times: list[float] = []
        uv_venv_times: list[float] = []
        pip_install_times: list[float] = []
        uv_install_times: list[float] = []
        pep723_run_times: list[float] = []

        for i in range(RUNS):
            v_std = tmp_root / f"std_venv_{i}"
            ms_std_venv, _ = run_cmd([sys.executable, "-m", "venv", str(v_std)])
            std_venv_times.append(ms_std_venv)

            ms_pip_inst, _ = run_cmd(
                [str(v_std / "bin" / "pip"), "install", "--quiet", "--no-input", *PACKAGES]
            )
            pip_install_times.append(ms_pip_inst)

            v_uv = tmp_root / f"uv_venv_{i}"
            ms_uv_venv, _ = run_cmd([uv_bin, "venv", "--quiet", "--python", sys.executable, str(v_uv)])
            uv_venv_times.append(ms_uv_venv)

            ms_uv_inst, _ = run_cmd(
                [uv_bin, "pip", "install", "--quiet", "--python", str(v_uv / "bin" / "python"), *PACKAGES]
            )
            uv_install_times.append(ms_uv_inst)

            ms_pep, pep_stdout = run_cmd([uv_bin, "run", "--quiet", str(pep_script)])
            pep723_run_times.append(ms_pep)

    std_venv_med = round(statistics.median(std_venv_times), 2)
    uv_venv_med = round(statistics.median(uv_venv_times), 2)
    pip_inst_med = round(statistics.median(pip_install_times), 2)
    uv_inst_med = round(statistics.median(uv_install_times), 2)
    std_total_med = round(std_venv_med + pip_inst_med, 2)
    uv_total_med = round(uv_venv_med + uv_inst_med, 2)
    pep723_med = round(statistics.median(pep723_run_times), 2)

    results = {
        "tool": "astral-sh/uv",
        "version": uv_version,
        "python": py_version,
        "machine": f"{platform.system()} {platform.machine()}",
        "runs": RUNS,
        "packages_requested": PACKAGES,
        "resolved_wheel_count": installed_wheels,
        "benchmarks_ms": {
            "python_m_venv_ms": std_venv_med,
            "uv_venv_ms": uv_venv_med,
            "pip_warm_install_ms": pip_inst_med,
            "uv_warm_install_ms": uv_inst_med,
            "stdlib_venv_plus_pip_e2e_ms": std_total_med,
            "uv_venv_plus_install_e2e_ms": uv_total_med,
            "uv_run_pep723_warm_ms": pep723_med,
        },
        "speedups": {
            "venv_creation_x": round(std_venv_med / uv_venv_med, 1),
            "warm_install_x": round(pip_inst_med / uv_inst_med, 1),
            "end_to_end_env_ready_x": round(std_total_med / uv_total_med, 1),
        },
        "verified_pep723_stdout": json.loads(pep_stdout),
    }

    out_path = HERE / "results.json"
    out_path.write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")

    print(f"astral-sh/uv v{uv_version} · Verified Sandbox Benchmark ({results['machine']}, Python {py_version})")
    print("=" * 76)
    print(f"Stack: {', '.join(PACKAGES)} ({installed_wheels} total wheels, warm local cache)")
    print(f"1. Empty venv creation : python -m venv {std_venv_med:.1f} ms  vs  uv venv {uv_venv_med:.1f} ms  ({results['speedups']['venv_creation_x']}x faster)")
    print(f"2. Warm wheel install  : pip install    {pip_inst_med:.1f} ms  vs  uv pip  {uv_inst_med:.1f} ms  ({results['speedups']['warm_install_x']}x faster)")
    print(f"3. End-to-end env ready: venv + pip     {std_total_med:.1f} ms  vs  uv E2E  {uv_total_med:.1f} ms  ({results['speedups']['end_to_end_ready_x'] if 'end_to_end_ready_x' in results['speedups'] else results['speedups']['end_to_end_env_ready_x']}x faster)")
    print(f"4. PEP 723 single-file : uv run pep723_demo.py -> {pep723_med:.1f} ms ({pep_stdout})")


if __name__ == "__main__":
    main()
