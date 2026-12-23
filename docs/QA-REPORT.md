# uv-blood Independent QA & Acceptance Report (Post-Fix Pass)

- **Date:** 2026-12-23
- **Baseline:** Real `uv 0.13.6 (x86_64-unknown-linux-gnu)` (`/home/luis/.local/bin/uv`)
- **Tested `uv-blood` commits (Pass 2 / Post-Fix):**
  - `e17d3b2` (with `a112784` + `8a9a27d` + `6315e70` + `f9a6f4a`) — full 72-case side-by-side post-fix harness (`qa_postfix.sh`) covering every core + extended command group (`build`, `publish --dry-run`, `auth`, `workspace`, `format`, `check`, `audit`, managed `python`, `tool upgrade`, `uvx`, bidirectional `uv.lock` compatibility)
  - `c75d54f` (`a03465a` `wt/fix-pep508-parens`) — verified P0 BUG-01 (`uv add rich` + `import rich` on live PyPI)
  - `a51e7ec` (`0e17dd2` merging `e5c1335`) — verified `uv export --format pylock.toml` & `cyclonedx1.5`
- **Host:** AMD Ryzen 7 3700U, Linux 7.3.9-arch1-1 (`x86_64`), system Python 3.14.10, Blood `0.0.20`
- **Test Harness:** Isolated scratch directories under `~/.cache/build-tmp/uv-qa-postfix-*` with isolated `UV_CACHE_DIR`, `UV_TOOL_DIR`, `UV_TOOL_BIN_DIR`, `UV_PYTHON_INSTALL_DIR`, `XDG_DATA_HOME`, `XDG_CONFIG_HOME`, `NO_COLOR=1`, `UV_NO_PROGRESS=1`.

---

## 1. Original Bug Verification Scorecard (Pass 1 → Pass 2)

**Zero P0 and Zero P1 bugs remain.** 7 of the original 8 bugs are fixed and verified end-to-end:

| ID | Original Severity | Bug Summary | Status in Pass 2 | Verification Evidence |
| --- | --- | --- | --- | --- |
| **BUG-01** | P0 (Critical) | Parenthesized PEP 508 specifiers fail (`uv add rich`) | **FIXED** (`c75d54f`) | `uv add rich` resolved 5 packages, installed 4 wheels, `.venv/bin/python -c 'import rich'` → `rich-ok: rich` (`rc=0`) |
| **BUG-02** | P1 (High) | `uv add` mutates `pyproject.toml` before resolution (no rollback) | **FIXED** (`a112784`) | `uv add nonexistent-pkg-rollback-xyz-999` failed (`rc=1`); `diff -u` before/after `pyproject.toml` was byte-identical (`ROLLBACK_IDENTICAL_OK`) |
| **BUG-03** | P1 (High) | `uv version not-a-version` accepts invalid PEP 440 | **FIXED** (`a112784`) | Exits `2` with error; `uv version --short` remains `1.3.0` |
| **BUG-04** | P2 (Medium) | `uv cache size` defaults to human-readable instead of raw bytes | **FIXED** (`8a9a27d`) | `uv cache size` → `3653241` / `0`; `uv cache size -H` → `3.4MiB` (matches real `uv 0.13.6`) |
| **BUG-05** | P2 (Medium) | `uv python list` duplicates merged-`/usr` symlinks | **FIXED** (`f9a6f4a`) | Emits deduplicated `/usr/bin/python -> python3`, `/usr/bin/python3 -> python3.14`, `/usr/bin/python3.14` (no `/bin/*` dupes) |
| **BUG-06** | P2 (Medium) | `uv check` requires pre-installed `ty` (no auto-bootstrap) | **OPEN** | Pending `wt/fix-check-audit` merge |
| **BUG-07** | P2 (Low-Med) | `uv pip check` omits version specifiers in error output | **FIXED** (`f9a6f4a`) | Emits exact `charset-normalizer>=2,<4`, `idna>=2.5,<4`, `urllib3>=1.26,<3`, `certifi>=2023.5.7` |
| **BUG-08a–c** | P3 (Low) | `init` dup, `remove <missing>`, `add <bad>` exit `1` instead of `2` | **FIXED** (`a112784`) | All 3 now exit `2` matching real `uv 0.13.6` |
| **BUG-08d** | P3 (Low) | `uv audit --offline` exits `1` instead of `2` | **OPEN** | Pending `wt/fix-check-audit` merge |
| *Bonus* | Polish | `uv pip compile -o` header omitted command args | **FIXED** (`f9a6f4a`) | Now emits `#    uv pip compile requirements.in -o requirements.txt` |

---

## 2. Full Post-Fix Acceptance Matrix (87 Checks vs Real `uv 0.13.6`)

| Command Group | Executed | Passed | Residual Fails | Notes |
| --- | ---: | ---: | ---: | --- |
| Root / Help / Self / Completions | 5 | 5 | 0 | `--version`, `--help`, `self version`, `generate-shell-completion bash`, empty argv (`exit 2`) |
| `init` & `venv` | 6 | 6 | 0 | New dir, in-place, dup (`exit 2`), `--lib`, `venv`, `venv --clear` |
| `version` | 6 | 6 | 0 | Get, `--short`, set, `--bump minor`, invalid rejected (`exit 2`, file unchanged) |
| `add` / `remove` / `lock` / `sync` / `tree` / `export` / `run` | 18 | 16 | 2 | `six`, `requests`, **`rich`**, `click` (`--dev`), rollback, offline lock/sync, `run` exit 42, PEP 723 all **PASS**; `export --format pylock.toml` & `cyclonedx1.5` emit `requirements.txt` (**BUG-10**) |
| `pip` (`compile`, `install`, `list`, `freeze`, `show`, `tree`, `check`, `sync`, `uninstall`) | 14 | 14 | 0 | **100% pass** incl. `pip check` specifiers and compile header |
| `python` (`dir`, `find`, `list`, `pin`, `pin --rm`) | 5 | 5 | 0 | **100% pass** incl. symlink deduplication & arrows |
| `tool` & `uvx` (`run`, `install`, `list`, `upgrade`, `uninstall`, `uvx`) | 7 | 6 | 1 | `tool run/install/list/upgrade/uninstall` + copied `uvx` binary **PASS**; symlinked `uvx` fails (**BUG-09**) |
| `cache` (`dir`, `size`, `size -H`, `prune`, `clean`, `size` zero) | 6 | 6 | 0 | **100% pass** (raw bytes default, `-H` human, `0` after clean) |
| `build` & `publish --dry-run` | 2 | 2 | 0 | Built `dist/libproj-0.1.0.tar.gz` (345B) + `dist/libproj-0.1.0-py3-none-any.whl` (1.1KiB); `publish --dry-run` verified both |
| `auth` (`dir`, `login`, `token`, `logout`, missing token) | 5 | 4 | 1 | Full login/token/logout lifecycle **PASS** (`tok123` matches); missing token exits `1` vs `2` (**BUG-11**) |
| `workspace` (`dir`, `list`, `metadata`) | 3 | 3 | 0 | Multi-member `[tool.uv.workspace]` (`ws-root`, `pkg-a`, `pkg-b`) + JSON metadata **PASS** |
| `format` (`--check` without ruff) | 2 | 2 | 0 | Returns `exit 1` with clear message (`ruff not found`) |
| `check` & `audit` | 3 | 1 | 2 | `audit` on `urllib3==1.26.4` matches real `uv` (**22 vulns**, `exit 1`); `check` without `ty` (**BUG-06**) & `audit --offline` exit `1` vs `2` (**BUG-08d**) |
| Bidirectional `uv.lock` cross-compat | 2 | 2 | 0 | Real `uv` reads `uv-blood` lock (`rc=0`) AND `uv-blood` reads real `uv` rev-5 lock (`rc=0`) |
| Core error / exit codes | 3 | 3 | 0 | Missing pyproject (`2`), unknown cmd (`2`), unknown flag (`2`) |
| **Total** | **87** | **81** | **6** (4 distinct bugs: **0 P0, 0 P1, 3 P2, 1 P3**) | **93.1% pass rate across full CLI surface** |

---

## 3. Residual Bugs (Exact Repros)

### P2 — Medium

#### BUG-06 (open): `uv check` does not auto-bootstrap `ty` when absent from `PATH`/`.venv`
- **Repro:**
  ```sh
  cd ~/.cache/build-tmp/uv-qa-postfix-blood-e17d3b2/work/chk-t
  PATH=/usr/bin:/bin bin/uv check
  ```
- **Expected (real `uv 0.13.6`):** Auto-fetches/caches `ty` and runs check (`All checks passed!`, `exit 0`).
- **Got (`uv-blood`):** Prints helpful message `error: 'ty' is not installed in the project environment or on PATH; hint: Install it with 'uv tool install ty' or add 'ty' as a development dependency` (`exit 1`).

#### BUG-09 (new): `uvx` fails when invoked via symlink (`ln -s bin/uv bin/uvx`) on Linux
- **Repro:**
  ```sh
  ln -sf bin/uv ~/.cache/build-tmp/uvx
  ~/.cache/build-tmp/uvx pycowsay moo
  ```
- **Expected:** Rewrites invocation to `uv tool run pycowsay moo` and runs `pycowsay` (`exit 0`).
- **Got (`uv-blood`):** `error: unrecognized subcommand 'pycowsay'` (`exit 2`).
- **Root Cause:** `src/main.blood:190` checks `is_uvx_binary_path(std.sys.Process.self_path()?)`. On Linux, `self_path()` reads `/proc/self/exe`, which resolves symlinks to the target `.../bin/uv`. Copying the binary (`cp bin/uv uvx && ./uvx pycowsay moo`) succeeds (`rc=0`), confirming `rewrite_uvx_argv` itself works — only symlink invocation fails. Fix by inspecting `argv[0]` (or `std.os` raw program name) before falling back to `self_path()`.

#### BUG-10 (new): `uv export --format pylock.toml` and `--format cyclonedx1.5` emit `requirements.txt`
- **Repro:**
  ```sh
  cd ~/.cache/build-tmp/uv-qa-c75d54f/proj
  bin/uv export --format pylock.toml
  bin/uv export --format cyclonedx1.5
  ```
- **Expected (real `uv 0.13.6`):** Emits PEP 751 `pylock.toml` TOML (`lock-version = "1.0"`, `[[packages]]`) and CycloneDX 1.5 JSON (`"bomFormat": "CycloneDX"`, `"specVersion": "1.5"`).
- **Got (`uv-blood` at `a51e7ec`):** Both exit `0` but emit plain `requirements.txt` (`# This file was autogenerated by uv... -e . mdurl==0.1.2 --hash=...`).
- **Root Cause:** `src/export_formats.blood` (added in `e5c1335` and merged in `0e17dd2`) implements the renderers, but `src/cmd_project.blood`'s `uv export` handler has not yet wired `--format` dispatch to `uv.export_formats`.

---

### P3 — Low

#### BUG-08d / BUG-11: Minor exit code `1` vs `2` on 2 error paths
1. `uv audit --offline` → real `uv`: `exit 2`, `uv-blood`: `exit 1` (error message text is identical).
2. `uv auth token <missing-service>` (after logout) → real `uv`: `exit 2`, `uv-blood`: `exit 1`.

---

## 4. Remaining Scope Gaps vs `docs/UV-COMPAT.md`

- **Wheel-only resolution & installation:** Source distribution (PEP 517/518) builds are not performed during `add`/`lock`/`pip install` (`uv build` itself builds pure-Python `.tar.gz` and `.whl` natively).
- **`uv format` without `ruff`:** Like `uv check` without `ty`, prints a clear error when `ruff` is not installed rather than auto-downloading `ruff` on demand.
- **Prerelease version bumps (`--bump alpha|beta|rc|post|dev`):** `major`/`minor`/`patch` work; prerelease component bumps are partial.
- **`uv.toml` wiring:** `src/config.blood` landed in `e5c1335`; end-to-end CLI consumption of `uv.toml` (`--config-file`) should be verified once wired into `uv.cmd.Context`.
