# uv-blood Independent QA & Acceptance Report (Pass 4 — Final)

- **Date:** 2026-12-23
- **Baseline:** Real `uv 0.13.6 (x86_64-unknown-linux-gnu)` (`/home/luis/.local/bin/uv`)
- **Tested `uv-blood` commit (Pass 4 / Final):** `9cc7d7f` (`origin/main`), release binary built via `blood build --release uv.main -o bin/uv-pass4` (`5.14 MiB` / `5,384,520` bytes, Blood `0.0.20`), covering:
  - **32,984 LOC** across **67 `.blood` files** (**34 production modules**, `22,939 LOC` + **33 test suites**, `10,045 LOC`)
  - **265 / 265** Blood unit, integration, and E2E tests passing (`blood test src/*_tests.blood` with fresh `bin/uv`), **0 `unsafe` blocks**
  - Pass 4 additions on top of Pass 3 (`64505aa`): PEP 517 sdist source builds (`6100080` / `3697432` / `9cc7d7f`), `uv tree` & `uv pip tree` flags (`75f66a2` / `dfeb431` / `5f7bf1f`), `uv venv` flags (`24a4386` / `ca92d93` / `18297ca`), and revision-5 `uv.lock` writer (`5f7bf1f`).
- **Host:** AMD Ryzen 7 3700U, Linux 7.3.9-arch1-1 (`x86_64`), system Python 3.14.10, Blood `0.0.20`
- **Test Harness:** Isolated scratch directories under `~/.cache/build-tmp/uv-qa-pass3-blood-9cc7d7f`, `~/.cache/build-tmp/uv-qa-pass4-extra-blood-9cc7d7f`, and `~/.cache/build-tmp/uv-qa-pass4-lck` with isolated `UV_CACHE_DIR`, `UV_TOOL_DIR`, `UV_TOOL_BIN_DIR`, `UV_PYTHON_INSTALL_DIR`, `XDG_DATA_HOME`, `XDG_CONFIG_HOME`, `NO_COLOR=1`, `UV_NO_PROGRESS=1`.

---

## 1. Complete Bug Verification Scorecard (Pass 1 → Pass 4)

**All 11 bugs tracked in Passes 1–3 (`BUG-01`..`BUG-11`) remain FIXED and VERIFIED at `9cc7d7f`. Zero P0, P1, or P2 bugs remain.** One P3 minor note (`BUG-12`) was identified on the extension flag `uv pip tree --format json` (which upstream `uv 0.13.6` itself rejects with exit 2).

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
| **BUG-12** | P3 (Minor) | `uv pip tree --format json` accepts flag but emits ASCII tree | **OPEN (P3)** | Upstream `uv 0.13.6` rejects `--format` on `uv pip tree` (`exit 2`); `uv-blood` CLI accepts `--format` (`rc=0`), but `src/cmd_pip.blood:cmd_tree` ignores it and prints ASCII |

---

## 2. Final Pass 4 Acceptance Matrix (119 Checks vs Real `uv 0.13.6`)

| Command Group | Executed | Passed | Residual Fails | Notes |
| --- | ---: | ---: | ---: | --- |
| Root / Help / Self / Completions | 5 | 5 | 0 | `--version`, `--help`, `self version`, `generate-shell-completion bash`, empty argv (`exit 2`) |
| `init` & `venv` (core + new Pass 4 flags) | 12 | 12 | 0 | New dir, in-place, dup (`exit 2`), `--lib`, `venv`, `--clear`, `-c`, `--seed` (`pip 26.2.2`), `--system-site-packages`, `--relocatable`, `CACHEDIR.TAG` |
| `version` | 6 | 6 | 0 | Get, `--short`, set, `--bump minor`, invalid rejected (`exit 2`, unchanged) |
| `add` / `remove` / `lock` / `sync` / `tree` / `export` / `run` + PEP 723 | 18 | 18 | 0 | `six`, `requests`, `rich`, `click` (`--dev`), rollback, offline lock/sync, `export` (`requirements-txt`, `pylock.toml`, `cyclonedx1.5`), `run` exit 42, PEP 723 |
| **PEP 517 sdist-only installs (`docopt==0.6.2`)** | **8** | **8** | **0** | `pip install` + import (`0.6.2`), `init` + `add` + `lock` + `sync` + import (`0.6.2`), `uv.lock` verified `sdist` entry |
| **`uv tree` & `uv pip tree` flags** | **10** | **9** | **1 (P3)** | `uv tree --invert/--outdated/--format json/--prune` (4/4 pass, valid JSON); `pip tree -d 1/--invert/--prune/--outdated` (4/4 pass); `pip tree --format json` (**BUG-12**, P3; unsupported in real `uv`) |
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
| **Total** | **119** | **118** | **1 (P3)** | **99.2% overall · 118 / 118 (100%) on all commands supported by real `uv 0.13.6` · 0 P0 / 0 P1 / 0 P2** |

---

## 3. Residual Minor Note (P3)

#### BUG-12 (P3 — Low): `uv pip tree --format json` accepts `--format` without emitting JSON
- **Repro:**
  ```sh
  bin/uv pip tree --format json
  ```
- **Observed:** Real `uv 0.13.6` exits `2` (`unexpected argument '--format' found`, since `--format json` is only on `uv tree`). `uv-blood` accepts `--format` in `src/cli.blood` (`rc=0`), but `src/cmd_pip.blood:cmd_tree` does not read `--format` and prints the ASCII tree instead.
- **Suggested fix:** Either wire JSON rendering in `src/cmd_pip.blood:cmd_tree` when `--format json` is passed (matching `uv tree --format json`), or remove `--format` from `uv pip tree` to match `uv 0.13.6` (`exit 2`).
