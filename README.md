# uv-blood

**A from-scratch rewrite of [uv](https://docs.astral.sh/uv/) (the Python package and project manager) in pure [Blood](https://blood-lang.org/).**

- **Live site & interactive benchmarks:** [https://uv-blood.wired.rs/](https://uv-blood.wired.rs/)
- **Repository:** [https://github.com/wired-layer-co-labs/uv-blood](https://github.com/wired-layer-co-labs/uv-blood)
- **Built with:** Blood `0.0.20` — single native x86_64 release executable (`5.14 MB` full 34-module build at `9cc7d7f`, `7.02×` smaller than upstream `uv 0.13.6` at `36.03 MB`; `3.88 MB` at `0030cbf` benchmark snapshot), **0 `unsafe` blocks**, **no garbage collector**, **no Python runtime dependency**.
- **Verification:** **265 / 265** Blood unit, integration, and E2E tests passing (`blood test src/*_tests.blood`) · **118 / 118 (100%)** independent Pass 4 QA parity checks against real `uv 0.13.6` (**118 / 119** total incl. 1 P3 note on `uv pip tree --format json`; **0 P0 / 0 P1 / 0 P2** — [`docs/QA-REPORT.md`](docs/QA-REPORT.md)).

---

## Highlights

- **Pure Blood, zero `unsafe`:** **32,984 lines of Blood** across **67 files** (**34 production modules**, `22,939 LOC` + **33 test suites**, `10,045 LOC`), **265 / 265** passing tests, and **0 `unsafe` blocks** across `src/`.
- **Typed effects & deterministic testing:** Every I/O boundary declares explicit `needs { http.Client, std.sys.Fs, std.sys.Env, std.sys.Process, std.sys.Stdio }` and `fails { uv.Error }` clauses. The resolver, index client, cache, installer, source builder, config loader, exporters, and CLI handlers run offline under `std.sys.MemFs` and `http.Client.Stub`.
- **Full Python packaging standards in pure Blood:**
  - **PEP 440** version parsing, total `std.Ord` ordering, parenthesized specifiers, wildcards (`==1.2.*`), compatible release (`~=`), and prerelease policy (`src/pep440.blood`)
  - **PEP 503** package name normalization + HTML simple-index fallback, and **PEP 508** requirement + environment marker AST parsing & evaluation (`src/pep508.blood`, `src/markers.blood`)
  - **PEP 427** wheel/sdist filename parsing, multi-platform tag sets, and tag priority ranking (`src/tags.blood`)
  - **PEP 517 / 518** sdist source builds (`src/source_build.blood`) wired across `add`, `lock`, `sync`, `pip`, `tool`, and PEP 723 `run` — verified live on sdist-only packages (`docopt==0.6.2`)
  - **PEP 314 / 345 / 566 / 685** RFC 822 `METADATA` parsing and bounded ZIP wheel metadata extraction (`src/metadata.blood`)
  - **PEP 691** Simple Repository JSON API client + **PEP 658** `.metadata` sidecars + SHA-256 verification + offline cache (`src/index.blood`, `src/cache.blood`)
  - **PEP 621 / 735** comment-preserving `pyproject.toml` editing (`[project].dependencies`, `[dependency-groups].dev`), transactional rollback on failed `add`/`remove`, and strict revision-5 `uv.lock` compatibility (`real uv lock --locked` passes `rc=0`) (`src/project.blood`, `src/lockfile.blood`)
  - **PEP 723** inline script metadata (`# /// script` ... `# ///`) execution in cached ephemeral environments (`uv run script.py`)
  - **PEP 751 & CycloneDX 1.5** lockfile exporters (`uv export --format pylock.toml`, `uv export --format cyclonedx1.5`) (`src/export_formats.blood`)
  - **Configuration discovery (`uv.toml` & `[tool.uv]`):** hierarchical user/project discovery, `--config-file`, `UV_CONFIG_FILE`, and `CLI > env > config` precedence (`src/config.blood`)
- **Full CLI parity surface:** `init`, `add`, `remove`, `version`, `lock`, `sync`, `export`, `tree` (`--invert`, `--outdated`, `--format json`, `--prune`), `run`, `venv` (`--seed`, `--system-site-packages`, `--relocatable`, `--no-project`, `-c/--clear`, `CACHEDIR.TAG`), `pip` (`compile`/`install`/`sync`/`uninstall`/`list`/`freeze`/`show`/`tree`/`check`), `python` (managed CPython + system discovery), `tool` + `uvx` (symlink & binary copy `argv[0]` dispatch), `cache`, `build`, `publish`, `auth`, `workspace`, `format` (auto-bootstraps `ruff`), `check` (auto-bootstraps `ty`), `audit` (live OSV API), `self`, and shell completions.
- **Backtracking dependency resolver (`src/resolver.blood`):** DFS solver with MRV package selection, forward checking, `requires-python` filtering, prerelease policy, late extra expansion, mutual cycle handling, yanked wheel policy, and deterministic deps-first topological ordering.

---

## Real Benchmarks (`uv-blood` vs `uv 0.13.6`)

Measured on **AMD Ryzen 7 3700U (8 threads), Linux 7.3.9-arch1-1 (`x86_64`), Blood `0.0.20` (`blood build --release uv.main` at `0030cbf`) vs upstream Rust `uv 0.13.6`** in isolated scratch directories (`UV_CACHE_DIR`, `NO_COLOR=1`, `UV_NO_PROGRESS=1`). Reproducible script: [`site/assets/run_benchmarks.py`](site/assets/run_benchmarks.py) · Raw dataset: [`site/assets/benchmarks.json`](site/assets/benchmarks.json).

### Latency (Median & p95)

| Benchmark | Runs | `uv-blood` median | `uv-blood` p95 | `uv 0.13.6` median | Delta |
| --- | ---: | ---: | ---: | ---: | --- |
| `uv cache size` (warm cache) | 25 | **7.97 ms** | 10.70 ms | 86.51 ms | **10.85× faster** |
| `uv generate-shell-completion bash` | 50 | **8.58 ms** | 17.60 ms | 79.97 ms | **9.32× faster** |
| `uv pip check` (17 pkgs) | 25 | **12.82 ms** | 30.18 ms | 66.33 ms | **5.17× faster** |
| `uv pip list` (17 pkgs) | 25 | **13.82 ms** | 59.89 ms | 66.78 ms | **4.83× faster** |
| `uv tree` (6 pkgs) | 25 | **11.62 ms** | 26.57 ms | 54.85 ms | **4.72× faster** |
| `uv --help` | 60 | **4.74 ms** | 8.88 ms | 18.84 ms | **3.97× faster** |
| `uv self version` | 60 | **6.75 ms** | 13.85 ms | 25.79 ms | **3.82× faster** |
| `uv --version` | 60 | **3.69 ms** | 6.41 ms | 13.17 ms | **3.57× faster** |
| `uv tree` (17 pkgs, Flask+HTTPX+Requests) | 25 | **13.78 ms** | 23.69 ms | 46.98 ms | **3.41× faster** |
| `uv pip freeze` (17 pkgs) | 25 | **19.48 ms** | 38.21 ms | 59.65 ms | **3.06× faster** |
| `uv cache dir` | 50 | **8.53 ms** | 15.21 ms | 25.81 ms | **3.03× faster** |
| `uv sync --offline` (audit 17 pkgs) | 20 | **18.80 ms** | 33.42 ms | 55.55 ms | **2.95× faster** |
| `uv version --bump patch --dry-run` | 30 | **16.61 ms** | 34.04 ms | 42.23 ms | **2.54× faster** |
| `uv export --format requirements-txt` (17 pkgs) | 25 | **24.41 ms** | 31.76 ms | 58.15 ms | **2.38× faster** |
| `uv version --short` | 30 | **15.93 ms** | 26.68 ms | 33.40 ms | **2.10× faster** |
| `uv init <dir>` | 15 | 89.37 ms | 164.31 ms | **63.69 ms** | 1.4× slower *(spawns `python3 --version`)* |
| `uv pip compile` (2 pkgs, warm cache) | 15 | 89.04 ms | 178.06 ms | **36.06 ms** | 2.5× slower |
| `uv venv` (fresh `.venv`) | 5 | 159.43 ms | 209.42 ms | **22.97 ms** | 6.9× slower *(delegates to `python -m venv`)* |
| `uv lock --offline` (6 pkgs) | 15 | 186.54 ms | 266.11 ms | **25.02 ms** | 7.5× slower *(single-threaded JSON cache)* |
| `uv lock --offline` (17 pkgs) | 10 | 384.65 ms | 594.44 ms | **21.14 ms** | 18.2× slower *(single-threaded JSON cache)* |
| `uv pip install --offline` (6 wheels) | 7 | 1.84 s | 4.34 s | **58.71 ms** | 31.4× slower *(serial zip vs hardlink cache)* |

### Peak Memory (RSS via `/usr/bin/time -v`, median of 5 runs) & Binary Size

| Metric | `uv-blood` | `uv 0.13.6` | Delta |
| --- | ---: | ---: | --- |
| Release binary size (`--release`, `0030cbf` benchmark snapshot) | **3.88 MB** | 36.03 MB | **9.28× smaller** |
| Release binary size (`--release`, `9cc7d7f` full 34-module build) | **5.14 MB** | 36.03 MB | **7.02× smaller** |
| Peak RSS: `uv tree` (17 pkgs) | **5.71 MB** | 27.86 MB | **4.88× lower RAM** |
| Peak RSS: `uv cache size` | **5.25 MB** | 24.46 MB | **4.66× lower RAM** |
| Peak RSS: `uv pip list` (17 pkgs) | **5.73 MB** | 23.62 MB | **4.12× lower RAM** |
| Peak RSS: `uv --version` | **4.70 MB** | 13.04 MB | **2.77× lower RAM** |
| Peak RSS: `uv lock --offline` (17 pkgs) | 26.00 MB | **25.52 MB** | 1.02× (parity) |

---

## Independent QA Acceptance (Pass 4)

Verified end-to-end against upstream `uv 0.13.6` across **119 isolated CLI acceptance checks** at `9cc7d7f` (**118 / 118 = 100%** on all commands supported by real `uv 0.13.6`; **118 / 119 = 99.2%** overall with 1 P3 note on `uv pip tree --format json`; **0 P0 / 0 P1 / 0 P2**). See full matrix and verification logs in [`docs/QA-REPORT.md`](docs/QA-REPORT.md):

- **PEP 517 sdist-only installs:** `uv pip install docopt==0.6.2` and `uv add docopt==0.6.2` + `lock` + `sync` build & install `docopt` from its `.tar.gz` sdist cleanly (`import docopt` → `0.6.2`), writing `sdist` hash/URL into revision-5 `uv.lock`
- **Strict bidirectional rev-5 `uv.lock`:** `real uv lock --locked` (`rc=0`) and `real uv tree --frozen` (`rc=0`) accept `uv-blood`'s lockfiles cleanly, and `uv-blood lock --locked` reads real `uv 0.13.6` lockfiles (`rc=0`)
- **`uv tree` & `uv pip tree` flags:** `--invert`, `--outdated`, `--format json` (valid JSON), `--prune`, `-d 1`
- **`uv venv` flags:** `--seed` (`pip 26.2.2`), `--system-site-packages` (`include-system-site-packages = true` + `CACHEDIR.TAG`), `--relocatable` (`relocatable = true` + dynamic `VIRTUAL_ENV`), `-c/--clear`
- Live PyPI wheel installs (`requests`, `six`, `rich`, `click`, `pycowsay`), transactional `pyproject.toml` rollback, `export` (`requirements-txt`, `pylock.toml`, `cyclonedx1.5`), `uv.toml`/`--config-file` precedence, auto-bootstrapped `format` (`ruff`) and `check` (`ty`), `uvx` symlink/copy, `build`, `publish --dry-run`, `auth`, `workspace`, and live OSV `audit` (22 vulnerabilities on `urllib3==1.26.4`)

---

## Build from Source

Requires the **Blood `0.0.20`** toolchain (`~/.blood/bin/blood`) and Clang 16+ on Linux `x86_64`/`arm64` or macOS `arm64`. Package dependencies (`toml`, `zip`, `tar`, `semver`, `regex`, `http`, test dep `verify`) are fetched automatically via `package.blood` / `package.lock`.

```sh
git clone https://github.com/wired-layer-co-labs/uv-blood.git
cd uv-blood

export PATH="$HOME/.blood/bin:$PATH"

# Typecheck the entire package
blood check src/

# Run all 265 unit, integration, and E2E tests
blood test src/*_tests.blood

# Compile an optimized release binary
blood build --release uv.main -o bin/uv
./bin/uv --version
```

---

## Quickstart

```sh
# 1. Initialize a project and install live PyPI dependencies
./bin/uv init myapp && cd myapp
../bin/uv add requests rich
../bin/uv run python -c "import requests, rich; print(requests.__version__, rich.__name__)"

# 2. Inspect dependency tree, bump version, and export (requirements-txt / pylock.toml / cyclonedx1.5)
../bin/uv tree
../bin/uv version --bump minor
../bin/uv export --format pylock.toml -o pylock.toml
../bin/uv export --format cyclonedx1.5 -o sbom.json

# 3. Create a seeded, relocatable virtual environment
../bin/uv venv --seed --relocatable --system-site-packages -c .venv

# 4. Run a standalone PEP 723 inline-metadata script
cat > hello.py <<'EOF'
# /// script
# dependencies = ["six>=1.16"]
# ///
import six
print("PEP 723 ok:", six.__version__)
EOF
../bin/uv run hello.py

# 5. Format, type-check, audit, build, and run tools (or symlink bin/uv -> bin/uvx)
../bin/uv format --check
../bin/uv check
../bin/uv audit
../bin/uv build
../bin/uv tool run pycowsay "hello from Blood"
```

---

## CLI Compatibility Summary

See the full command & flag matrix in [`docs/UV-COMPAT.md`](docs/UV-COMPAT.md), the handler contract in [`docs/COMMANDS.md`](docs/COMMANDS.md), and the 119-check Pass 4 acceptance report in [`docs/QA-REPORT.md`](docs/QA-REPORT.md).

| Group | Commands on `main` | Status |
| --- | --- | --- |
| **Project** | `init`, `add`, `remove`, `version`, `lock` (rev 5), `sync`, `export` (`requirements-txt`, `pylock.toml`, `cyclonedx1.5`), `tree` (`--invert`, `--outdated`, `--format json`, `--prune`), `run` (`--with` & PEP 723) | Implemented (wheels + PEP 517 sdist builds) |
| **Virtualenv** | `venv` (`[PATH]`, `-p/--python`, `-c/--clear`, `--allow-existing`, `--prompt`, `--seed`, `--system-site-packages`, `--relocatable`, `--no-project`, `CACHEDIR.TAG`) | Implemented |
| **Pip** | `pip compile`, `install`, `sync`, `uninstall`, `list`, `freeze`, `show`, `tree`, `check` | Implemented |
| **Python** | `python install`, `upgrade`, `uninstall`, `list`, `find`, `pin`, `dir`, `update-shell` | Implemented (managed CPython + system) |
| **Tools & `uvx`** | `tool run`, `install`, `list`, `upgrade`, `uninstall`, `dir`, `update-shell` + `uvx` symlink/copy dispatch | Implemented |
| **Cache** | `cache dir`, `size` (raw bytes + `-H`), `clean`, `prune` | Implemented |
| **Build & Publish** | `build` (pure-Python `.whl` + `.tar.gz`), `publish` (`--dry-run` & registry upload) | Implemented |
| **Auth & Workspaces** | `auth login`, `token`, `logout`, `dir` · `workspace dir`, `list`, `metadata` | Implemented |
| **Format / Check / Audit** | `format` (auto-bootstraps `ruff`), `check` (auto-bootstraps `ty`), `audit` (live OSV API + `--offline`) | Implemented |
| **Config & Meta** | `uv.toml` / `[tool.uv]` / `--config-file`, `--version`, `self version`, `self update`, `help`, `generate-shell-completion` | Implemented |

---

## Architecture & Module Map

**34 production Blood modules** (`22,939 LOC`) + **33 sibling test suites** (`10,045 LOC`, **265 tests**) = **32,984 total LOC** across **67 `.blood` files**. Full contracts live in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

```text
src/
├── common.blood          Shared uv.Error + filesystem/env helpers
├── pep440.blood          PEP 440 versions, total ordering, and specifiers
├── markers.blood         PEP 508 environment markers AST & evaluator
├── pep508.blood          PEP 508 requirement parsing + PEP 503 normalization
├── tags.blood            Wheel/sdist filenames, multi-platform tags, and ranking
├── metadata.blood        RFC 822 METADATA parsing & wheel ZIP extraction
├── cache.blood           Cache directory layout, size, clean, prune
├── index.blood           PEP 691 JSON + HTML simple-index client, downloads, SHA-256
├── config.blood          uv.toml & [tool.uv] discovery, --config-file, precedence
├── project.blood         pyproject.toml discovery & comment-preserving edits
├── lockfile.blood        uv.lock model, parser & rev-5 writer, lookups
├── export_formats.blood  PEP 751 pylock.toml and CycloneDX 1.5 SBOM exporters
├── venv.blood            Python discovery & virtual environment management
├── source_build.blood    PEP 517/518 sdist extraction & isolated wheel builds
├── install.blood         Bounded wheel extraction, dist-info scan, RECORD uninstall
├── resolver.blood        Backtracking DFS dependency resolver (wheels + sdists)
├── settings.blood        UV_* environment variables & global flags
├── cli.blood             CLI argument parser and help generator
├── cmd.blood             Shared Context, exit codes, and venv env builder
├── cmd_project.blood     init, add, remove, version, lock, sync, export, tree, run
├── cmd_venv.blood        venv (--seed, --system-site-packages, --relocatable, CACHEDIR.TAG)
├── cmd_pip.blood         pip compile/install/sync/uninstall/list/freeze/show/tree/check
├── cmd_python.blood      python install/upgrade/uninstall/list/find/pin/dir/update-shell
├── cmd_tool.blood        tool run/install/list/upgrade/uninstall/dir/update-shell
├── cmd_cache.blood       cache dir/size/clean/prune
├── cmd_build.blood       build (native pure-Python sdist + wheel builder)
├── cmd_publish.blood     publish (--dry-run & PEP 691/PyPI upload)
├── cmd_auth.blood        auth login/token/logout/dir
├── cmd_workspace.blood   workspace dir/list/metadata
├── cmd_format.blood      format (auto-bootstraps ruff)
├── cmd_check.blood       check (auto-bootstraps ty)
├── cmd_audit.blood       audit (OSV vulnerability queries)
├── cmd_misc.blood        self, help, generate-shell-completion
└── main.blood            Root effect wiring (provide { http.Client.Host }) & uvx argv[0] dispatch
```

---

## Development Methodology

`uv-blood` was built using a **parallel multi-agent swarm workflow** combining `opencode` subagents and `agy-acct` (Gemini Neon / Helium orchestrated via `herdr`) across isolated git worktrees (`~/.cache/agent-worktrees/uv-blood-*`):

1. **Contract-first decomposition:** All module boundaries, data types, effect rows (`needs` / `fails`), and shared error conventions were specified upfront in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`docs/COMMANDS.md`](docs/COMMANDS.md).
2. **Parallel module ownership & integration:** Dedicated worker agents implemented and unit-tested independent modules concurrently with zero file-ownership overlap, while an integrator merged worktrees onto `main` behind `blood check src/` + `blood test src/*_tests.blood` (265/265 green).
3. **Independent QA & continuous verification:** A dedicated QA agent built release binaries from `main` and ran side-by-side acceptance suites against upstream `uv 0.13.6` across 4 passes, tracking 11 real-world bugs down to **118 / 118 (100%) parity on real `uv` commands** (0 P0/P1/P2) in [`docs/QA-REPORT.md`](docs/QA-REPORT.md).

---

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — layered architecture and Blood module contracts
- [`docs/COMMANDS.md`](docs/COMMANDS.md) — CLI command handler calling convention
- [`docs/UV-COMPAT.md`](docs/UV-COMPAT.md) — detailed compatibility matrix vs `uv 0.13.6`
- [`docs/UV-CLI-BEHAVIOR.md`](docs/UV-CLI-BEHAVIOR.md) — observed `uv 0.13.6` reference behavior
- [`docs/QA-REPORT.md`](docs/QA-REPORT.md) — independent Pass 4 QA acceptance report (118/118 uv parity)

---

*Built under [wired-layer-co-labs](https://github.com/wired-layer-co-labs/uv-blood) · Live site at [uv-blood.wired.rs](https://uv-blood.wired.rs/) · Powered by [Blood](https://blood-lang.org/)*
