#!/usr/bin/env python3
"""
Reproducible real benchmark harness comparing uv-blood vs upstream uv 0.13.6.
Measures wall-clock median, p95, min, max across repeated runs, Peak RSS via
`/usr/bin/time -v`, binary footprint, and pure-Blood codebase metrics.

Usage:
  BLOOD_UV=/path/to/uv-blood REAL_UV=/path/to/uv uv run site/assets/run_benchmarks.py
"""
import json
import math
import os
import platform
import re
import shutil
import statistics
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

HOME = Path.home()
REPO_ROOT = Path(__file__).resolve().parents[2]
REAL_UV = Path(os.environ.get("REAL_UV", "/home/luis/.local/bin/uv"))
BLOOD_UV = Path(os.environ.get("BLOOD_UV", str(HOME / ".cache/build-tmp/uv-bench2/uv-blood")))
WORK = HOME / ".cache/build-tmp/uv-bench2-work"
OUT_JSON = REPO_ROOT / "site/assets/benchmarks.json"


def get_cpu_model():
    try:
        for line in Path("/proc/cpuinfo").read_text().splitlines():
            if line.startswith("model name"):
                return line.split(":", 1)[1].strip()
    except Exception:
        pass
    return platform.processor() or "x86_64"


def get_cmd_out(cmd, cwd=None):
    return subprocess.check_output(cmd, text=True, stderr=subprocess.STDOUT, cwd=cwd).strip()


def with_pwd(env, cwd):
    e = env.copy()
    e["PWD"] = str(cwd)
    return e


def percentile(sorted_vals, p):
    if not sorted_vals:
        return 0.0
    k = (len(sorted_vals) - 1) * (p / 100.0)
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return sorted_vals[int(k)]
    return sorted_vals[f] + (k - f) * (sorted_vals[c] - sorted_vals[f])


def time_cmd(cmd, cwd, env, runs=20, warmup=3, setup_fn=None):
    run_env = with_pwd(env, cwd)
    cold_ms = None
    for i in range(warmup):
        if setup_fn:
            setup_fn()
        t0 = time.perf_counter()
        r = subprocess.run(cmd, cwd=cwd, env=run_env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        t1 = time.perf_counter()
        if r.returncode != 0:
            raise RuntimeError(f"warmup failed ({r.returncode}): {' '.join(cmd)}")
        if i == 0:
            cold_ms = round((t1 - t0) * 1000.0, 2)

    samples = []
    for _ in range(runs):
        if setup_fn:
            setup_fn()
        t0 = time.perf_counter()
        r = subprocess.run(cmd, cwd=cwd, env=run_env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        t1 = time.perf_counter()
        if r.returncode != 0:
            raise RuntimeError(f"bench failed ({r.returncode}): {' '.join(cmd)}")
        samples.append((t1 - t0) * 1000.0)

    samples.sort()
    return {
        "median_ms": round(statistics.median(samples), 2),
        "p95_ms": round(percentile(samples, 95), 2),
        "min_ms": round(samples[0], 2),
        "max_ms": round(samples[-1], 2),
        "cold_ms": cold_ms,
        "runs": runs,
    }


def measure_rss_kb(cmd, cwd, env, runs=5):
    run_env = with_pwd(env, cwd)
    vals = []
    for _ in range(runs):
        r = subprocess.run(
            ["/usr/bin/time", "-v", *cmd],
            cwd=cwd,
            env=run_env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            text=True,
        )
        if r.returncode != 0:
            raise RuntimeError(f"rss measure failed ({r.returncode}): {' '.join(cmd)}")
        m = re.search(r"Maximum resident set size \(kbytes\):\s*(\d+)", r.stderr)
        if not m:
            raise RuntimeError(f"could not parse RSS from /usr/bin/time -v for {cmd}")
        vals.append(int(m.group(1)))
    vals.sort()
    return int(statistics.median(vals))


def collect_codebase_stats():
    src = REPO_ROOT / "src"
    prod_files = []
    test_files = []
    prod_loc = 0
    test_loc = 0
    test_cases = 0
    unsafe_hits = 0

    for p in sorted(src.glob("*.blood")):
        text = p.read_text(encoding="utf-8", errors="ignore")
        lines = text.splitlines()
        if p.name.endswith("_tests.blood"):
            test_files.append(p.name)
            test_loc += len(lines)
            test_cases += sum(1 for ln in lines if re.match(r"^\s*test\s+\"", ln))
        else:
            prod_files.append(p.name)
            prod_loc += len(lines)
            unsafe_hits += sum(1 for ln in lines if re.search(r"\bunsafe\b", ln) and not ln.strip().startswith("//"))

    return {
        "prod_files": len(prod_files),
        "test_files": len(test_files),
        "total_files": len(prod_files) + len(test_files),
        "prod_loc": prod_loc,
        "test_loc": test_loc,
        "total_loc": prod_loc + test_loc,
        "test_cases": test_cases,
        "unsafe_blocks": unsafe_hits,
    }


def main():
    if WORK.exists():
        shutil.rmtree(WORK)
    WORK.mkdir(parents=True)

    base_env = os.environ.copy()
    base_env.pop("VIRTUAL_ENV", None)
    base_env["NO_COLOR"] = "1"
    base_env["UV_NO_PROGRESS"] = "1"

    env_real = base_env.copy()
    env_real["UV_CACHE_DIR"] = str(WORK / "cache-real")
    env_blood = base_env.copy()
    env_blood["UV_CACHE_DIR"] = str(WORK / "cache-blood")
    (WORK / "cache-real").mkdir()
    (WORK / "cache-blood").mkdir()

    # 1. Small warm project: six + requests (6 packages total)
    proj_s_r = WORK / "proj-small-real"
    proj_s_b = WORK / "proj-small-blood"
    subprocess.run([str(REAL_UV), "init", str(proj_s_r), "--vcs", "none"], cwd=WORK, env=with_pwd(env_real, WORK), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    subprocess.run([str(REAL_UV), "add", "six", "requests"], cwd=proj_s_r, env=with_pwd(env_real, proj_s_r), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    subprocess.run([str(BLOOD_UV), "init", str(proj_s_b)], cwd=WORK, env=with_pwd(env_blood, WORK), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    subprocess.run([str(BLOOD_UV), "add", "six", "requests"], cwd=proj_s_b, env=with_pwd(env_blood, proj_s_b), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # 2. Larger warm project: flask + httpx + requests (multi-layer dependency graph)
    proj_m_r = WORK / "proj-med-real"
    proj_m_b = WORK / "proj-med-blood"
    subprocess.run([str(REAL_UV), "init", str(proj_m_r), "--vcs", "none"], cwd=WORK, env=with_pwd(env_real, WORK), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    subprocess.run([str(REAL_UV), "add", "flask", "httpx", "requests"], cwd=proj_m_r, env=with_pwd(env_real, proj_m_r), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    subprocess.run([str(BLOOD_UV), "init", str(proj_m_b)], cwd=WORK, env=with_pwd(env_blood, WORK), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    subprocess.run([str(BLOOD_UV), "add", "flask", "httpx", "requests"], cwd=proj_m_b, env=with_pwd(env_blood, proj_m_b), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # Count packages in medium project lockfile
    med_pkg_count = (proj_m_b / "uv.lock").read_text().count("[[package]]") - 1
    small_pkg_count = (proj_s_b / "uv.lock").read_text().count("[[package]]") - 1
    print(f"Prepared small ({small_pkg_count} pkgs) and medium ({med_pkg_count} pkgs) warm projects.", flush=True)

    # Prepare requirements.in files for pip compile
    pip_dir = WORK / "pip-bench"
    pip_dir.mkdir()
    (pip_dir / "small.in").write_text("six>=1.16\nidna>=3.0\n")
    (pip_dir / "med.in").write_text("flask\nrequests\n")

    # Prepare clean template venvs for pure wheel install benchmarks (excluding venv creation)
    tmpl_venv = WORK / "tmpl-venv"
    subprocess.run(["python3", "-m", "venv", "--without-pip", str(tmpl_venv)], check=True)
    inst_dir_r = WORK / "inst-real"
    inst_dir_b = WORK / "inst-blood"
    inst_dir_r.mkdir()
    inst_dir_b.mkdir()

    def reset_install_venv(target_dir):
        v = target_dir / ".venv"
        if v.exists():
            shutil.rmtree(v)
        shutil.copytree(tmpl_venv, v, symlinks=True)

    results = []

    def add_bench(category, id_, label, cmd_display, detail, blood_cmd, real_cmd, blood_cwd, real_cwd,
                  runs=25, warmup=3, blood_setup=None, real_setup=None, note=""):
        print(f"Bench [{category}] {id_}: {label} ({runs} runs)...", flush=True)
        b = time_cmd(blood_cmd, blood_cwd, env_blood, runs=runs, warmup=warmup, setup_fn=blood_setup)
        r = time_cmd(real_cmd, real_cwd, env_real, runs=runs, warmup=warmup, setup_fn=real_setup)
        ratio = round(r["median_ms"] / b["median_ms"], 2) if b["median_ms"] > 0 else 1.0
        print(f"  blood={b['median_ms']}ms (p95={b['p95_ms']}) | uv={r['median_ms']}ms (p95={r['p95_ms']}) | {ratio}x", flush=True)
        results.append({
            "category": category,
            "id": id_,
            "label": label,
            "command": cmd_display,
            "detail": detail,
            "note": note,
            "blood_ms": b["median_ms"],
            "blood_p95_ms": b["p95_ms"],
            "blood_min_ms": b["min_ms"],
            "blood_max_ms": b["max_ms"],
            "blood_cold_ms": b["cold_ms"],
            "real_ms": r["median_ms"],
            "real_p95_ms": r["p95_ms"],
            "real_min_ms": r["min_ms"],
            "real_max_ms": r["max_ms"],
            "real_cold_ms": r["cold_ms"],
            "runs": runs,
            "ratio": ratio,
        })

    # === 1. STARTUP & CLI (60 runs) ===
    add_bench("startup", "version-flag", "uv --version", "uv --version",
              "cold binary startup & version string",
              [str(BLOOD_UV), "--version"], [str(REAL_UV), "--version"], WORK, WORK, runs=60, warmup=5)
    add_bench("startup", "help-flag", "uv --help", "uv --help",
              "root CLI parser & help output",
              [str(BLOOD_UV), "--help"], [str(REAL_UV), "--help"], WORK, WORK, runs=60, warmup=5)
    add_bench("startup", "self-version", "uv self version", "uv self version",
              "subcommand dispatch + version",
              [str(BLOOD_UV), "self", "version"], [str(REAL_UV), "self", "version"], WORK, WORK, runs=60, warmup=5)
    add_bench("startup", "completion", "generate-shell-completion", "uv generate-shell-completion bash",
              "emit complete bash completion script",
              [str(BLOOD_UV), "generate-shell-completion", "bash"], [str(REAL_UV), "generate-shell-completion", "bash"],
              WORK, WORK, runs=50, warmup=5)
    add_bench("startup", "cache-dir", "uv cache dir", "uv cache dir",
              "settings & XDG cache path resolution",
              [str(BLOOD_UV), "cache", "dir"], [str(REAL_UV), "cache", "dir"], WORK, WORK, runs=50, warmup=5)
    add_bench("startup", "cache-size", "uv cache size", "uv cache size",
              "recursive warm cache directory walk",
              [str(BLOOD_UV), "cache", "size"], [str(REAL_UV), "cache", "size"], WORK, WORK, runs=25, warmup=3)

    # === 2. PROJECT & PIP INSPECTION ===
    add_bench("project", "version-read", "uv version --short", "uv version --short",
              "discover & parse pyproject.toml",
              [str(BLOOD_UV), "version", "--short"], [str(REAL_UV), "version", "--short"],
              proj_s_b, proj_s_r, runs=30, warmup=3)
    add_bench("project", "version-bump", "uv version --bump patch", "uv version --bump patch --dry-run",
              "PEP 440 parse & patch increment",
              [str(BLOOD_UV), "version", "--bump", "patch", "--dry-run"],
              [str(REAL_UV), "version", "--bump", "patch", "--dry-run"],
              proj_s_b, proj_s_r, runs=30, warmup=3)
    add_bench("project", "pip-list", f"uv pip list ({med_pkg_count} pkgs)", "uv pip list",
              f"scan .venv dist-info ({med_pkg_count} packages)",
              [str(BLOOD_UV), "pip", "list"], [str(REAL_UV), "pip", "list"],
              proj_m_b, proj_m_r, runs=25, warmup=3)
    add_bench("project", "pip-freeze", f"uv pip freeze ({med_pkg_count} pkgs)", "uv pip freeze",
              f"emit sorted pins from .venv ({med_pkg_count} packages)",
              [str(BLOOD_UV), "pip", "freeze"], [str(REAL_UV), "pip", "freeze"],
              proj_m_b, proj_m_r, runs=25, warmup=3)
    add_bench("project", "pip-check", f"uv pip check ({med_pkg_count} pkgs)", "uv pip check",
              f"verify all Requires-Dist edges ({med_pkg_count} packages)",
              [str(BLOOD_UV), "pip", "check"], [str(REAL_UV), "pip", "check"],
              proj_m_b, proj_m_r, runs=25, warmup=3)
    add_bench("project", "tree-small", f"uv tree ({small_pkg_count} pkgs)", "uv tree --offline",
              f"render ASCII tree from uv.lock ({small_pkg_count} pkgs)",
              [str(BLOOD_UV), "tree"], [str(REAL_UV), "tree", "--offline"],
              proj_s_b, proj_s_r, runs=25, warmup=3)
    add_bench("project", "tree-med", f"uv tree ({med_pkg_count} pkgs)", "uv tree --offline",
              f"render flask + httpx + requests tree ({med_pkg_count} pkgs)",
              [str(BLOOD_UV), "tree"], [str(REAL_UV), "tree", "--offline"],
              proj_m_b, proj_m_r, runs=25, warmup=3)
    add_bench("project", "export", f"uv export ({med_pkg_count} pkgs)", "uv export --format requirements-txt",
              f"export {med_pkg_count} locked packages + SHA-256 hashes",
              [str(BLOOD_UV), "export", "--format", "requirements-txt"],
              [str(REAL_UV), "export", "--format", "requirements-txt", "--frozen"],
              proj_m_b, proj_m_r, runs=25, warmup=3)

    init_b = WORK / "init-b"
    init_r = WORK / "init-r"
    add_bench("project", "init", "uv init <dir>", "uv init <dir>",
              "scaffold pyproject.toml + .python-version + README",
              [str(BLOOD_UV), "init", str(init_b)],
              [str(REAL_UV), "init", str(init_r), "--vcs", "none"],
              WORK, WORK, runs=15, warmup=2,
              blood_setup=lambda: shutil.rmtree(init_b, ignore_errors=True),
              real_setup=lambda: shutil.rmtree(init_r, ignore_errors=True),
              note="uv-blood spawns `python3 --version` to detect default Python; native binary inspection will remove this subprocess.")

    # === 3. RESOLVE, LOCK & INSTALL (warm cache, offline) ===
    add_bench("resolve", "sync-audit", f"uv sync --offline (audit, {med_pkg_count} pkgs)", "uv sync --offline",
              f"verify synced .venv matches {med_pkg_count}-pkg uv.lock",
              [str(BLOOD_UV), "sync", "--offline"], [str(REAL_UV), "sync", "--offline"],
              proj_m_b, proj_m_r, runs=20, warmup=3)
    add_bench("resolve", "pip-compile-small", "uv pip compile (2 pkgs, warm cache)", "uv pip compile small.in --offline",
              "resolve six + idna from local PEP 691 cache",
              [str(BLOOD_UV), "pip", "compile", str(pip_dir / "small.in"), "--offline"],
              [str(REAL_UV), "pip", "compile", str(pip_dir / "small.in"), "--offline"],
              pip_dir, pip_dir, runs=15, warmup=2,
              note="Warm-cache offline resolution; uv-blood probes interpreter version via subprocess.")
    add_bench("resolve", "lock-small", f"uv lock --offline ({small_pkg_count} pkgs)", "uv lock --offline",
              f"resolve six + requests ({small_pkg_count} pkgs, warm cache)",
              [str(BLOOD_UV), "lock", "--offline"], [str(REAL_UV), "lock", "--offline"],
              proj_s_b, proj_s_r, runs=15, warmup=2,
              note="Single-threaded backtracking solver over cached PEP 691 JSON + PEP 658 metadata.")
    add_bench("resolve", "lock-med", f"uv lock --offline ({med_pkg_count} pkgs)", "uv lock --offline",
              f"resolve flask + httpx + requests ({med_pkg_count} pkgs, warm cache)",
              [str(BLOOD_UV), "lock", "--offline"], [str(REAL_UV), "lock", "--offline"],
              proj_m_b, proj_m_r, runs=10, warmup=2,
              note="Warm-cache offline resolution; upstream uv uses PubGrub + mmap binary cache.")
    # Pre-warm pip install caches for both tools against the same Python 3.14 interpreter
    reset_install_venv(inst_dir_r)
    subprocess.run([str(REAL_UV), "pip", "install", "-p", str(inst_dir_r / ".venv/bin/python"), "six", "requests"],
                   cwd=inst_dir_r, env=with_pwd(env_real, inst_dir_r), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    reset_install_venv(inst_dir_b)
    subprocess.run([str(BLOOD_UV), "pip", "install", "-p", str(inst_dir_b / ".venv/bin/python"), "six", "requests"],
                   cwd=inst_dir_b, env=with_pwd(env_blood, inst_dir_b), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    add_bench("resolve", "pip-install-warm", f"uv pip install --offline ({small_pkg_count} wheels)", "uv pip install --offline six requests",
              f"extract {small_pkg_count} cached wheels into existing .venv (no venv create)",
              [str(BLOOD_UV), "pip", "install", "--offline", "-p", str(inst_dir_b / ".venv/bin/python"), "six", "requests"],
              [str(REAL_UV), "pip", "install", "--offline", "-p", str(inst_dir_r / ".venv/bin/python"), "six", "requests"],
              inst_dir_b, inst_dir_r, runs=7, warmup=1,
              blood_setup=lambda: reset_install_venv(inst_dir_b),
              real_setup=lambda: reset_install_venv(inst_dir_r),
              note="Pure wheel unzip + SHA-256 + RECORD into pre-created .venv; upstream uv uses hardlink/reflink unzipped wheel cache.")

    venv_b = WORK / "venv-b"
    venv_r = WORK / "venv-r"
    add_bench("resolve", "venv-create", "uv venv (fresh environment)", "uv venv <path>",
              "create empty POSIX virtual environment",
              [str(BLOOD_UV), "venv", str(venv_b)],
              [str(REAL_UV), "venv", str(venv_r)],
              WORK, WORK, runs=5, warmup=1,
              blood_setup=lambda: shutil.rmtree(venv_b, ignore_errors=True),
              real_setup=lambda: shutil.rmtree(venv_r, ignore_errors=True),
              note="uv-blood currently delegates to `python3 -m venv --without-pip` (~2.8s in CPython); upstream uv writes symlinks & pyvenv.cfg natively.")

    # === 4. PEAK RSS MEMORY (/usr/bin/time -v) ===
    rss_targets = [
        ("rss-version", "uv --version", [str(BLOOD_UV), "--version"], [str(REAL_UV), "--version"], WORK, WORK),
        ("rss-pip-list", f"uv pip list ({med_pkg_count} pkgs)", [str(BLOOD_UV), "pip", "list"], [str(REAL_UV), "pip", "list"], proj_m_b, proj_m_r),
        ("rss-tree", f"uv tree ({med_pkg_count} pkgs)", [str(BLOOD_UV), "tree"], [str(REAL_UV), "tree", "--offline"], proj_m_b, proj_m_r),
        ("rss-lock", f"uv lock --offline ({med_pkg_count} pkgs)", [str(BLOOD_UV), "lock", "--offline"], [str(REAL_UV), "lock", "--offline"], proj_m_b, proj_m_r),
        ("rss-cache", "uv cache size", [str(BLOOD_UV), "cache", "size"], [str(REAL_UV), "cache", "size"], WORK, WORK),
    ]
    rss_results = []
    for rid, rlabel, bcmd, rcmd, bcwd, rcwd in rss_targets:
        print(f"RSS {rid}: {rlabel}...", flush=True)
        bkb = measure_rss_kb(bcmd, bcwd, env_blood, runs=5)
        rkb = measure_rss_kb(rcmd, rcwd, env_real, runs=5)
        ratio = round(rkb / bkb, 2) if bkb > 0 else 1.0
        print(f"  blood={bkb} KB ({bkb/1024:.2f} MB) | uv={rkb} KB ({rkb/1024:.2f} MB) | {ratio}x", flush=True)
        rss_results.append({
            "id": rid,
            "label": rlabel,
            "blood_kb": bkb,
            "real_kb": rkb,
            "blood_mb": round(bkb / 1024.0, 2),
            "real_mb": round(rkb / 1024.0, 2),
            "ratio": ratio,
            "runs": 5,
        })

    # === 5. BINARY SIZE, CODEBASE & SELF-BUILD ===
    blood_size = BLOOD_UV.stat().st_size
    real_size = REAL_UV.stat().st_size
    blood_ver = get_cmd_out([str(HOME / ".blood/bin/blood"), "--version"])
    real_uv_ver = get_cmd_out([str(REAL_UV), "--version"])
    py_ver = get_cmd_out(["/usr/bin/python3", "--version"])
    git_sha = get_cmd_out(["git", "rev-parse", "--short", "HEAD"], cwd=REPO_ROOT)

    codebase = collect_codebase_stats()
    blood_check_ms = int(os.environ.get("BLOOD_CHECK_MS", "0"))
    blood_build_ms = int(os.environ.get("BLOOD_BUILD_RELEASE_MS", "0"))

    payload = {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "commit": git_sha,
        "environment": {
            "cpu": get_cpu_model(),
            "cores": os.cpu_count(),
            "os": f"{platform.system()} {platform.release()} ({platform.machine()})",
            "python": py_ver,
            "blood_compiler": blood_ver,
            "real_uv": real_uv_ver,
            "build_flags": "blood build --release uv.main",
        },
        "binary_size": {
            "blood_bytes": blood_size,
            "real_bytes": real_size,
            "blood_mb": round(blood_size / (1024 * 1024), 2),
            "real_mb": round(real_size / (1024 * 1024), 2),
            "ratio": round(real_size / blood_size, 2),
        },
        "self_build": {
            "blood_check_ms": blood_check_ms,
            "blood_build_release_ms": blood_build_ms,
        },
        "codebase": codebase,
        "memory_rss": rss_results,
        "benchmarks": results,
        "methodology": (
            "All numbers measured locally in isolated scratch directories under ~/.cache/build-tmp/ "
            "with dedicated UV_CACHE_DIR, NO_COLOR=1, UV_NO_PROGRESS=1. Warmup runs are discarded; "
            "each row reports median, p95, min, and max via Python time.perf_counter(). Peak RSS is "
            "the median Maximum resident set size from `/usr/bin/time -v` across 5 runs. Resolve and "
            "install timings use pre-warmed offline caches so network jitter is excluded; wheel install "
            "uses a pre-created empty .venv so extraction is measured separately from venv creation."
        ),
    }

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, indent=2) + "\n")
    print(f"\nBinary: uv-blood={payload['binary_size']['blood_mb']} MB vs uv={payload['binary_size']['real_mb']} MB ({payload['binary_size']['ratio']}x smaller)")
    print(f"Codebase: {codebase}")
    print(f"Wrote {OUT_JSON}")


if __name__ == "__main__":
    main()
