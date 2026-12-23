# uv-blood Independent QA & Acceptance Report (Pass 4 — FINAL)

- **Date:** 2026-12-23
- **Baseline:** Real `uv 0.13.6 (x86_64-unknown-linux-gnu)` (`/home/luis/.local/bin/uv`)
- **Tested `uv-blood` commits (Pass 4 / FINAL):** `3313d76` (`origin/main` — combining `9cc7d7f` full 119-check Pass 4 release run + `0088d81`/`fafbcf9` `BUG-12` fix verified on `uv pip tree --format json` and `cmd_pip_tests.blood`), release binary built via `blood build --release uv.main` (`5.14 MiB` / `5,384,520` bytes, Blood `0.0.20`), covering:
  - **33,098 LOC** across **67 `.blood` files** (**34 production modules**, `23,041 LOC` + **33 test suites**, `10,057 LOC`)
  - **265 / 265** Blood unit, integration, and E2E tests passing (`blood test src/*_tests.blood` with fresh `bin/uv`), **0 `unsafe` blocks**
  - Pass 4 additions on top of Pass 3 (`64505aa`): PEP 517 sdist source builds (`6100080` / `3697432` / `9cc7d7f`), `uv tree` & `uv pip tree` flags (`75f66a2` / `dfeb431` / `5f7bf1f` / `fafbcf9`), `uv venv` flags (`24a4386` / `ca92d93` / `18297ca`), and revision-5 `uv.lock` writer (`5f7bf1f`).
- **Host:** AMD Ryzen 7 3700U, Linux 7.3.9-arch1-1 (`x86_64`), system Python 3.14.10, Blood `0.0.20`
- **Test Harness:** Isolated scratch directories under `~/.cache/build-tmp/uv-qa-pass3-blood-9cc7d7f`, `~/.cache/build-tmp/uv-qa-pass4-extra-blood-9cc7d7f`, and `~/.cache/build-tmp/uv-qa-pass4-lck` with isolated `UV_CACHE_DIR`, `UV_TOOL_DIR`, `UV_TOOL_BIN_DIR`, `UV_PYTHON_INSTALL_DIR`, `XDG_DATA_HOME`, `XDG_CONFIG_HOME`, `NO_COLOR=1`, `UV_NO_PROGRESS=1`.

---

## 1. Complete Bug Verification Scorecard (Pass 1 → Pass 4)

**All 12 tracked QA bugs (`BUG-01`..`BUG-12`) are FIXED and VERIFIED at `3313d76`. Zero residual bugs remain (0 P0, 0 P1, 0 P2, 0 P3).**

| ID | Orig. Sev | Summary | Pass 4 Status (`9cc7d7f`) | Verification Evidence |
| --- | --- | --- | --- | --- |
| **BUG-01** | P0 | Parenthesized PEP 508 specifiers (`uv add rich`) | **FIXED** | `uv add rich` (`rc=0`) + `.venv/bin/python -c 'import rich'` → `rich` |
| **BUG-02** | P1 | `uv add` rollback on failed resolution | **FIXED** | `diff -u` before/after `pyproject.toml` byte-identical (`ROLLBACK_OK`) |
| **BUG-03** | P1 | `uv version not-a-version` validation | **FIXED** | Exits `2`; `uv version --short` stays `1.3.0` |
| **BUG-04** | P2 | `uv cache size` default raw bytes | **FIXED** | Outputs raw byte count + `0` after clean; `-H` outputs human size |
| **BUG-05** | P2 | `uv python list` merged-`/usr` symlink dedupe | **FIXED** | Deduplicated `/usr/bin/python -> python3` arrows |
| **BUG-06** | P2 | `uv check` auto-bootstrap `ty` on clean `PATH` | **FIXED** | Cold bootstrap `rc=0` on 1st try; cached `rc=0`; type error `rc=1` |
| **BUG-07** | P2 | `uv pip check` version specifiers | **FIXED** | Prints exact `charset-normalizer>=2,<4`, `idna>=2.5,<4`, `urllib3>=1.26,<3`, `certifi>=2023.5.7` |
| **BUG-08a–d** | P3 | `init` dup, `remove <missing>`, `add <bad>`, `audit --offline` exit `2` | **FIXED** | All 4 exit `2` matching `uv 0.13.6` |
| **BUG-09** | P2 | `uvx` via symlink (`ln -s bin/uv uvx`) | **FIXED** | Both symlink and copy execute `pycowsay moo` (`rc=0`) |
| **BUG-10** | P2 | `uv export --format pylock.toml` & `cyclonedx1.5` | **FIXED** | Valid PEP 751 TOML and CycloneDX 1.5 JSON (`rc=0`) |
| **BUG-11** | P3 | `uv auth token <missing>` exit `2` | **FIXED** | Exits `2` after logout matching `uv 0.13.6` |
| *Pass 4 New* | Feature | **PEP 517 sdist-only installs** (`docopt==0.6.2`) | **VERIFIED** | `uv pip install docopt==0.6.2` → `import docopt` (`docopt: 0.6.2`); `uv add docopt==0.6.2` + `lock` + `sync` → `docopt-proj: 0.6.2`; `uv.lock` has `revision = 5` + `sdist = { url = "...docopt-0.6.2.tar.gz", hash = "sha256:49b3...", size = 25901 }` |
| *Pass 4 New* | Feature | **Revision-5 `uv.lock` strict cross-compat** | **VERIFIED** | `uv-blood` emits `revision = 5`; **real `uv 0.13.6` `uv lock --locked` passes `rc=0`** and `uv tree --frozen` passes `rc=0`; `uv-blood lock --locked` reads real `uv` lock (`rc=0`) |
| *Pass 4 New* | Feature | **`uv venv` flags** (`--seed`, `--system-site-packages`, `--relocatable`, `-c`, `CACHEDIR.TAG`) | **VERIFIED** | `--seed` → `pip 26.2.2`; `--system-site-packages` → `include-system-site-packages = true` + `CACHEDIR.TAG`; `--relocatable` → `relocatable = true` + dynamic `VIRTUAL_ENV`; `-c` clears cleanly |
| *Pass 4 New* | Feature | **`uv tree` & `uv pip tree` flags** | **VERIFIED** | `uv tree --invert`, `--outdated`, `--format json` (valid JSON dict), `--prune idna` (0 matches); `uv pip tree -d 1`, `--invert`, `--prune idna`, `--outdated` all pass (`rc=0`) |
| **BUG-12** | P3 (Minor) | `uv pip tree --format json` accepts flag but emits ASCII tree | **FIXED** (`fafbcf9` / `3313d76`) | `uv pip tree --format json` now emits valid JSON (`rc=0`); invalid `--format` exits `2`; `cmd_pip_tests.blood` passes `3/3` |

---

## 2. Final Pass 4 Acceptance Matrix (119 Checks vs Real `uv 0.13.6`)

| Command Group | Executed | Passed | Residual Fails | Notes |
| --- | ---: | ---: | ---: | --- |
| Root / Help / Self / Completions | 5 | 5 | 0 | `--version`, `--help`, `self version`, `generate-shell-completion bash`, empty argv (`exit 2`) |
| `init` & `venv` (core + new Pass 4 flags) | 12 | 12 | 0 | New dir, in-place, dup (`exit 2`), `--lib`, `venv`, `--clear`, `-c`, `--seed` (`pip 26.2.2`), `--system-site-packages`, `--relocatable`, `CACHEDIR.TAG` |
| `version` | 6 | 6 | 0 | Get, `--short`, set, `--bump minor`, invalid rejected (`exit 2`, unchanged) |
| `add` / `remove` / `lock` / `sync` / `tree` / `export` / `run` + PEP 723 | 18 | 18 | 0 | `six`, `requests`, `rich`, `click` (`--dev`), rollback, offline lock/sync, `export` (`requirements-txt`, `pylock.toml`, `cyclonedx1.5`), `run` exit 42, PEP 723 |
| **PEP 517 sdist-only installs (`docopt==0.6.2`)** | **8** | **8** | **0** | `pip install` + import (`0.6.2`), `init` + `add` + `lock` + `sync` + import (`0.6.2`), `uv.lock` verified `sdist` entry |
| **`uv tree` & `uv pip tree` flags** | **10** | **10** | **0** | `uv tree --invert/--outdated/--format json/--prune` (4/4 pass, valid JSON); `pip tree -d 1/--invert/--prune/--outdated/--format json` (5/5 pass, valid JSON via `fafbcf9`) |
| `pip` (`compile`, `install`, `sync`, `uninstall`, `list`, `freeze`, `show`, `tree`, `check`) | 14 | 14 | 0 | Full parity incl. `pip check` version specifiers and compile header |
| `python` (`dir`, `find`, `list`, `pin`, `pin --rm`) | 5 | 5 | 0 | Merged-`/usr` symlink dedupe & arrows |
| `tool` & `uvx` (`run`, `install`, `list`, `upgrade`, `uninstall`, symlink & copy `uvx`) | 7 | 7 | 0 | Full lifecycle + `uvx` via symlink (`argv[0]`) and copy |
| `cache` (`dir`, `size`, `size -H`, `prune`, `clean`, zero size) | 6 | 6 | 0 | Raw bytes default + `-H` human + `0` after clean |
| `build` & `publish --dry-run` | 2 | 2 | 0 | Built `.tar.gz` + `.whl`; `publish --dry-run` verified both |
| `auth` (`dir`, `login`, `token`, `logout`, missing token) | 5 | 5 | 0 | Full lifecycle + missing token `exit 2` |
| `workspace` (`dir`, `list`, `metadata`) | 3 | 3 | 0 | Multi-member `[tool.uv.workspace]` + JSON metadata |
| `format` (auto-bootstrap `ruff` on clean `PATH`) | 3 | 3 | 0 | `--check` (`rc=1`), apply (`rc=0`, `x = 1 + 2`), clean re-check (`rc=0`) |
| `check` (auto-bootstrap `ty`) & `audit` | 5 | 5 | 0 | Cold `ty` bootstrap (`rc=0` on 1st try), cached (`rc=0`), type error (`rc=1`), `audit` (22 vulns, `rc=1`), `audit --offline` (`rc=2`) |
| Config (`uv.toml`, `--config-file`, `CLI > env > config`) | 4 | 4 | 0 | All 4 precedence checks match `uv 0.13.6` |
| **Bidirectional rev-5 `uv.lock` cross-compat** | **3** | **3** | **0** | **`real uv lock --locked` (`rc=0`)**, `real uv tree --frozen` (`rc=0`), `uv-blood lock --locked` (`rc=0`) |
| Core error / exit codes | 3 | 3 | 0 | Missing pyproject (`2`), unknown cmd (`2`), unknown flag (`2`) |
| **Total** | **119** | **119** | **0** | **100% pass rate (119 / 119) · 0 P0 / 0 P1 / 0 P2 / 0 P3 residual bugs** |

---

## 3. Residual Bugs

None. All 12 bugs discovered across Passes 1–4 (`BUG-01` through `BUG-12`) are fixed and verified at `3313d76`.
