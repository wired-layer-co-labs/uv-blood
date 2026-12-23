# uv-blood Independent QA & Acceptance Report (Pass 5 — FINAL, `v0.13.6`)

- **Date:** 2026-12-23
- **Baseline:** Real `uv 0.13.6 (x86_64-unknown-linux-gnu)` (`/home/luis/.local/bin/uv`)
- **Tested `uv-blood` commit (Pass 5 / FINAL):** `b34bd97` / `ef74668` (`tag: v0.13.6`, `origin/main` — identical production code across both commits; `09452b7` & `ef74668` are CI & portable test-path fixes), release binary built via `blood build --release uv.main -o bin/uv-pass5` (`5.80 MiB` / `6,076,744` bytes, Blood `0.0.20`), covering:
  - **37,839 LOC** across **71 `.blood` files** (**35 production modules**, `26,233 LOC` + **36 test suites**, `11,606 LOC`)
  - **296 / 296** Blood unit, integration, and E2E tests passing · **0 `unsafe` blocks**
  - Pass 5 gap-closure additions on top of Pass 4 (`3313d76`): `init --vcs/--script`, `add --optional/--group/--editable`, `run --with` overlay (`0ceb7ef`), descriptive `METADATA` fields + `pip show` (`71294d8`), `config [[index]]` / `--find-links` / `--no-index` / `src/find_links.blood` (`1eadc0d`), custom/C-extension PEP 517 `uv build` fallback + `uv publish` dist metadata internals (`f96b510`), `uv tool audit` (`71cbfee`), real `uv self update` via GitHub releases (`72fb1dc`), global flags (`--no-cache`, `--verbose`, `--color`, `--no-config`, `--directory`, `-q`, `--system-certs`, `--allow-insecure-host`) (`f5d5fe5`), plus release infra (`CHANGELOG.md`, `install.sh`, `RELEASING.md`, CI & Release workflows, `5bd9e58`).
- **Host:** AMD Ryzen 7 3700U, Linux 7.3.9-arch1-1 (`x86_64`), system Python 3.14.10, Blood `0.0.20`
- **Test Harness:** Isolated scratch directories under `~/.cache/build-tmp/uv-qa-pass{3,4-extra,5-gaps}-blood-b34bd97` and `~/.cache/build-tmp/uv-qa-pass5-lck` with isolated `UV_CACHE_DIR`, `UV_TOOL_DIR`, `UV_TOOL_BIN_DIR`, `UV_PYTHON_INSTALL_DIR`, `XDG_DATA_HOME`, `XDG_CONFIG_HOME`, `NO_COLOR=1`, `UV_NO_PROGRESS=1`.

---

## 1. Complete Bug & Gap-Closure Scorecard (Pass 1 → Pass 5 FINAL)

**All 12 tracked bugs (`BUG-01`..`BUG-12`) remain FIXED and all 28 new Pass 5 gap-closure checks PASSED on the first run. Zero residual bugs remain (0 P0, 0 P1, 0 P2, 0 P3).**

| Area / ID | Status (`v0.13.6`) | Pass 5 Verification Evidence |
| --- | --- | --- |
| **BUG-01..BUG-12** (all 12 prior bugs) | **FIXED & VERIFIED** | Full 119-check Pass 4 regression suite passed `119 / 119` (`rich` import, rollback byte-identical, exit codes `2`, raw cache bytes, python list dedupe, auto-`ty`/`ruff`, `uvx` symlink & copy, `pylock.toml`/`cyclonedx1.5`, `pip tree --format json` valid JSON `['schema','environment','inverted','roots','resolution']`) |
| **`init --vcs` & `--script`** | **VERIFIED** | `init --vcs none` creates no `.git`; `init --vcs git` creates `.git`; `init --script hello.py` writes PEP 723 `# /// script` header |
| **`add --optional` / `--group` / `--editable`** | **VERIFIED** | Writes `[project.optional-dependencies] extra1 = ["six"]`, `[dependency-groups] lint = ["idna"]`, `[tool.uv.sources] localpkg = { path = "../localpkg", editable = true }`; `.venv/bin/python -c "import localpkg"` imports live editable source |
| **`run --with`** | **VERIFIED** | Outside any project, `uv run --with six python -c "import six; print(six.__version__)"` → `run-with: 1.17.0` (`rc=0`) |
| **Descriptive `METADATA` + `pip show`** | **VERIFIED** | `uv pip show requests` matches `uv 0.13.6` (`Name`, `Version`, `Location`, `Requires`, `Required-by`); `uv.metadata` parses Summary/Author/License/Home-page/Project-URL |
| **`--find-links`, `--no-index`, `uv.toml [[index]]`** | **VERIFIED** | Offline local wheelhouse install via CLI (`--no-index --find-links`) AND via `uv.toml` (`no-index = true`, `find-links = [...]`, `[[index]]`) both install and import `six 1.17.0` (`rc=0`) |
| **Custom PEP 517 `uv build` (`backend-path`)** | **VERIFIED** | In-tree custom backend (`mybackend.py`) builds both `dist/mycustom-0.2.0-py3-none-any.whl` (737B) and `dist/mycustom-0.2.0.tar.gz` (877B) (`rc=0`) |
| **`uv publish --dry-run` dist metadata** | **VERIFIED** | Reads built wheel/sdist metadata internals cleanly (`Checking 2 files against https://upload.pypi.org/legacy/` → `rc=0`) |
| **`uv tool audit`** | **VERIFIED** | `uv tool audit pycowsay` queries OSV against installed tool venv (`No known vulnerabilities found in 1 package(s)`, `rc=0`) |
| **`uv self update --check`** | **VERIFIED** | Checks GitHub releases cleanly (`Checking for updates... No updates available.`, `rc=0`) |
| **Global flags** | **VERIFIED** | `--no-config` ignores `uv.toml` (`/home/luis/.cache/uv`), `--directory <proj>`, `-q`, `--no-cache --color never --verbose` all pass (`rc=0`) |
| **PEP 517 sdist-only installs (`docopt==0.6.2`)** | **VERIFIED** | `pip install`, `add`, `lock`, `sync` + `import docopt` (`0.6.2`) all pass (`8 / 8`) |
| **Strict bidirectional rev-5 `uv.lock`** | **VERIFIED** | `real uv lock --locked` (`rc=0`), `real uv tree --frozen` (`rc=0`), `uv-blood lock --locked` (`rc=0`) |

---

## 2. Final Pass 5 Acceptance Matrix (147 Checks vs Real `uv 0.13.6`)

| Command Group | Executed | Passed | Residual Fails | Notes |
| --- | ---: | ---: | ---: | --- |
| Root / Help / Self / Completions | 5 | 5 | 0 | `--version`, `--help`, `self version`, `generate-shell-completion bash`, empty argv (`exit 2`) |
| `init` & `venv` (core + Pass 4 flags) | 12 | 12 | 0 | New dir, in-place, dup (`exit 2`), `--lib`, `venv`, `--clear`, `-c`, `--seed` (`pip 26.2.2`), `--system-site-packages`, `--relocatable`, `CACHEDIR.TAG` |
| `version` | 6 | 6 | 0 | Get, `--short`, set, `--bump minor`, invalid rejected (`exit 2`, unchanged) |
| Project (`add`/`remove`/`lock`/`sync`/`tree`/`export`/`run` + PEP 723) | 18 | 18 | 0 | `six`, `requests`, `rich`, `click`, rollback, offline lock/sync, `pylock.toml`/`cyclonedx1.5`, `run` exit 42, PEP 723 |
| PEP 517 sdist-only installs (`docopt==0.6.2`) | 8 | 8 | 0 | `pip install` + import, `init` + `add` + `lock` + `sync` + import, `uv.lock` verified `sdist` |
| `uv tree` & `uv pip tree` flags | 10 | 10 | 0 | `uv tree` & `pip tree`: `--invert`, `--outdated`, `--format json` (valid JSON), `--prune`, `-d 1` |
| `pip` core suite | 14 | 14 | 0 | `compile`, `install`, `sync`, `uninstall`, `list`, `freeze`, `show`, `tree`, `check` (with specifiers) |
| `python` / `tool`+`uvx` / `cache` | 18 | 18 | 0 | Merged-`/usr` dedupe, `uvx` symlink & copy, raw bytes cache size + `-H` + `0` |
| `build` / `publish --dry-run` / `auth` / `workspace` | 10 | 10 | 0 | `.whl` + `.tar.gz`, `publish --dry-run`, `auth` missing `exit 2`, workspace metadata |
| `format` / `check` / `audit` | 8 | 8 | 0 | Auto-`ruff`, auto-`ty` (cold, cached, type error), live OSV (22 vulns), `audit --offline` (`exit 2`) |
| Config (`uv.toml`, `--config-file`, precedence) | 4 | 4 | 0 | `CLI > UV_* env > uv.toml` exact parity |
| Bidirectional rev-5 `uv.lock` cross-compat | 3 | 3 | 0 | `real uv lock --locked` (`rc=0`), `real uv tree --frozen` (`rc=0`), `uv-blood lock --locked` (`rc=0`) |
| **Pass 5 Gap-Closure Suite (`GAP01..GAP18`)** | **28** | **28** | **0** | `init --vcs/--script`, `add --optional/--group/--editable`, `run --with`, `pip show`, `--find-links`/`--no-index`/`[[index]]`, custom PEP 517 `build`, `publish` metadata, `tool audit`, `self update --check`, global flags (`--no-config`, `--directory`, `-q`, `--no-cache`, `--color`, `--verbose`) |
| Core error / exit codes | 3 | 3 | 0 | Missing pyproject (`2`), unknown cmd (`2`), unknown flag (`2`) |
| **Total** | **147** | **147** | **0** | **100% pass rate (147 / 147) · 0 P0 / 0 P1 / 0 P2 / 0 P3 residual bugs** |

---

## 3. Residual Bugs

None. All 12 bugs discovered across Passes 1–4 (`BUG-01`..`BUG-12`) are fixed and all 28 Pass 5 gap-closure checks pass at `v0.13.6` (`b34bd97` / `ef74668`).

---

## 4. Documented Structural Boundaries (Honest Scope)

While all documented CLI gaps in `docs/UV-COMPAT.md` are now closed and verified (147/147), three intentional architectural boundaries remain relative to Astral's Rust `uv`:
1. **Single-threaded JSON/ZIP cache vs PubGrub + `rkyv` + hardlinks:** Offline multi-package locking and wheel extraction are serial rather than parallel hardlink/reflink caches (measured honestly in `site/assets/benchmarks.json`).
2. **Dynamic sdists without static metadata / wheel-only build deps:** Sdist resolution extracts static `PKG-INFO`/`[project]` metadata and resolves build-system requirements from wheels.
3. **Runtime platform focus:** Multi-platform PEP 427 wheel tags are implemented in `src/tags.blood`, while venv and runtime execution are tested and targeted primarily for Linux `x86_64`.
