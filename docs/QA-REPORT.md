# uv-blood Independent QA & Acceptance Report (Pass 3 — Final)

- **Date:** 2026-12-23
- **Baseline:** Real `uv 0.13.6 (x86_64-unknown-linux-gnu)` (`/home/luis/.local/bin/uv`)
- **Tested `uv-blood` commit (Pass 3 / Final):** `64505aa` (`origin/main`), release binary built via `blood build --release uv.main -o bin/uv-pass3` (`5.1 MiB`, Blood `0.0.20`), incorporating all Pass 2 & Pass 3 fixes:
  - `a03465a` / `c75d54f` (`BUG-01` parenthesized PEP 508 specifiers)
  - `06367fe` / `a112784` (`BUG-02` rollback, `BUG-03` version validation, `BUG-08a–c` exit codes)
  - `8a9a27d` (`BUG-04` raw cache size bytes, `uvx`, `tool upgrade`)
  - `f9a6f4a` (`BUG-05` python list dedupe/arrows, `BUG-07` pip check specifiers, pip compile header)
  - `d8ca23d` (`BUG-10` `pylock.toml` / `cyclonedx1.5` export wiring + `uv.toml` / `--config-file` precedence)
  - `75f8c34` (`BUG-06` `uv check` auto-bootstrap `ty`, `BUG-08d` `uv audit --offline` exit 2)
  - `5d0569c` (`BUG-09` `uvx` symlink detection via `argv[0]`)
  - `bdb50cf` / `1a0edd8` (`uv format` auto-bootstrap `ruff`)
  - `6892527` / `e1784bb` (`BUG-11` `uv auth token` missing exit 2)
- **Host:** AMD Ryzen 7 3700U, Linux 7.3.9-arch1-1 (`x86_64`), system Python 3.14.10, Blood `0.0.20`
- **Test Harness:** Isolated scratch directories under `~/.cache/build-tmp/uv-qa-pass3-*` with isolated `UV_CACHE_DIR`, `UV_TOOL_DIR`, `UV_TOOL_BIN_DIR`, `UV_PYTHON_INSTALL_DIR`, `XDG_DATA_HOME`, `XDG_CONFIG_HOME`, `NO_COLOR=1`, `UV_NO_PROGRESS=1`.

---

## 1. Complete Bug Verification Scorecard (Pass 1 → Pass 3)

**All 11 tracked QA bugs (BUG-01 through BUG-11) are FIXED and VERIFIED end-to-end. Zero residual bugs remain (0 P0, 0 P1, 0 P2, 0 P3).**

| ID | Orig. Sev | Bug Summary | Pass 3 Status | Verification Evidence (`64505aa`) |
| --- | --- | --- | --- | --- |
| **BUG-01** | P0 | Parenthesized PEP 508 specifiers fail (`uv add rich`) | **FIXED** | `uv add rich` (`rc=0`) + `.venv/bin/python -c 'import rich'` → `rich` |
| **BUG-02** | P1 | `uv add` mutates `pyproject.toml` on failed resolution | **FIXED** | `uv add nonexistent-pkg-rollback-xyz-999` (`rc=1`); `diff -u` before/after `pyproject.toml` byte-identical |
| **BUG-03** | P1 | `uv version not-a-version` accepts invalid PEP 440 | **FIXED** | Exits `2`; `uv version --short` remains `1.3.0` |
| **BUG-04** | P2 | `uv cache size` defaults to human-readable instead of raw bytes | **FIXED** | `uv cache size` → `5488419` / `0`; `-H` → `5.2MiB` |
| **BUG-05** | P2 | `uv python list` duplicates merged-`/usr` symlinks | **FIXED** | Deduplicated `/usr/bin/python -> python3`, `/usr/bin/python3 -> python3.14`, `/usr/bin/python3.14` |
| **BUG-06** | P2 | `uv check` requires pre-installed `ty` (no auto-bootstrap) | **FIXED** | Clean `PATH=/usr/bin:/bin`: cold auto-bootstrap `ty` v1.5.0 → `All checks passed!` (`rc=0`, 8.1s); warm cached → `98ms` (`rc=0`); type error `x: int = "not-an-int"` → `error[invalid-assignment]` (`rc=1`) |
| **BUG-07** | P2 | `uv pip check` omits version specifiers | **FIXED** | Prints exact `charset-normalizer>=2,<4`, `idna>=2.5,<4`, `urllib3>=1.26,<3`, `certifi>=2023.5.7` (`rc=1`) |
| **BUG-08a–d** | P3 | `init` dup, `remove <missing>`, `add <bad>`, `audit --offline` exit `1` vs `2` | **FIXED** | All 4 now exit `2` matching real `uv 0.13.6` |
| **BUG-09** | P2 | `uvx` fails via symlink (`ln -s bin/uv uvx`) on Linux | **FIXED** | Both symlink (`ln -sf bin/uv uvx && ./uvx pycowsay moo`) and binary copy succeed (`rc=0`, cow rendered) |
| **BUG-10** | P2 | `uv export --format pylock.toml` & `cyclonedx1.5` emit `requirements.txt` | **FIXED** | `--format pylock.toml` emits PEP 751 (`lock-version = "1.0"`, `[[packages]]` + hashes); `--format cyclonedx1.5` emits valid CycloneDX 1.5 JSON (`"bomFormat": "CycloneDX"`, `"specVersion": "1.5"`) |
| **BUG-11** | P3 | `uv auth token <missing>` exits `1` instead of `2` | **FIXED** | Exits `2` with `error: Failed to fetch credentials for 'https://test.invalid/'` |
| *Bonus 1* | Polish | `uv pip compile -o` header omitted CLI args | **FIXED** | Emits `#    uv pip compile requirements.in -o requirements.txt` |
| *Bonus 2* | Feature | `uv format` auto-bootstrap `ruff` (`bdb50cf`) | **VERIFIED** | Clean `PATH=/usr/bin:/bin`: `format --check` detects `x=1+2` (`rc=1`), `format` reformats to `x = 1 + 2` (`rc=0`), re-check → `1 file already formatted` (`rc=0`) |
| *Bonus 3* | Feature | `uv.toml` + `--config-file` precedence (`d8ca23d`) | **VERIFIED** | `CFG01` (`uv.toml`), `CFG02` (`--config-file`), `CFG03` (`UV_CACHE_DIR` > `uv.toml`), `CFG04` (`--cache-dir` > env > `uv.toml`) all match real `uv 0.13.6` |

---

## 2. Final Pass 3 Acceptance Matrix (94 Checks vs Real `uv 0.13.6`)

| Command Group | Executed | Passed | Residual Fails | Notes |
| --- | ---: | ---: | ---: | --- |
| Root / Help / Self / Completions | 5 | 5 | 0 | `--version`, `--help`, `self version`, `generate-shell-completion bash`, empty argv (`exit 2`) |
| `init` & `venv` | 6 | 6 | 0 | New dir, in-place, dup (`exit 2`), `--lib`, `venv`, `venv --clear` |
| `version` | 6 | 6 | 0 | Get, `--short`, set, `--bump minor`, invalid rejected (`exit 2`, file unchanged) |
| `add` / `remove` / `lock` / `sync` / `tree` / `export` / `run` | 18 | 18 | 0 | `six`, `requests`, `rich` (PyPI + import), `click` (`--dev`), rollback, offline lock/sync, `export` (`requirements-txt`, `pylock.toml`, `cyclonedx1.5`), `run` exit 42, PEP 723 |
| `pip` (`compile`, `install`, `list`, `freeze`, `show`, `tree`, `check`, `sync`, `uninstall`) | 14 | 14 | 0 | Full parity incl. `pip check` version specifiers and compile command header |
| `python` (`dir`, `find`, `list`, `pin`, `pin --rm`) | 5 | 5 | 0 | Symlink deduplication & arrows matching `uv 0.13.6` |
| `tool` & `uvx` (`run`, `install`, `list`, `upgrade`, `uninstall`, symlink + copy `uvx`) | 7 | 7 | 0 | Full lifecycle + `uvx` via both symlink (`argv[0]`) and binary copy |
| `cache` (`dir`, `size`, `size -H`, `prune`, `clean`, zero size) | 6 | 6 | 0 | Raw bytes default (`5488419`, `0`) + `-H` (`5.2MiB`) |
| `build` & `publish --dry-run` | 2 | 2 | 0 | Built `libproj-0.1.0.tar.gz` (345B) + `libproj-0.1.0-py3-none-any.whl` (1194B); `publish --dry-run` verified both |
| `auth` (`dir`, `login`, `token`, `logout`, missing token) | 5 | 5 | 0 | Full credential lifecycle + missing token `exit 2` |
| `workspace` (`dir`, `list`, `metadata`) | 3 | 3 | 0 | Multi-member `[tool.uv.workspace]` (`ws-root`, `pkg-a`, `pkg-b`) + JSON metadata |
| `format` (auto-bootstrap `ruff` on clean `PATH`) | 3 | 3 | 0 | `--check` unformatted (`rc=1`), `format` apply (`rc=0`, `x = 1 + 2`), `--check` clean (`rc=0`) |
| `check` (auto-bootstrap `ty`) & `audit` | 5 | 5 | 0 | Cold `ty` bootstrap (`rc=0`), warm cache (`98ms`, `rc=0`), type error (`rc=1`), `audit` on `urllib3==1.26.4` (22 vulns, `rc=1`), `audit --offline` (`rc=2`) |
| Config (`uv.toml`, `--config-file`, `CLI > env > config`) | 4 | 4 | 0 | All 4 precedence levels verified against real `uv 0.13.6` |
| Bidirectional `uv.lock` cross-compat | 2 | 2 | 0 | `real uv tree --frozen` reads `uv-blood` lock (`rc=0`); `uv-blood lock --locked` reads real `uv` rev-5 lock (`rc=0`) |
| Core error / exit codes | 3 | 3 | 0 | Missing pyproject (`2`), unknown cmd (`2`), unknown flag (`2`) |
| **Total** | **94** | **94** | **0** | **100% pass rate — 0 P0, 0 P1, 0 P2, 0 P3 residual bugs** |

---

## 3. Residual Bugs

None. All 11 bugs discovered across Pass 1 and Pass 2 are resolved and verified at `64505aa`.

---

## 4. Operational Observations & Known Scope Boundaries

These are non-blocking observations for future polish rather than acceptance failures:

1. **HTTP total timeout on large tool wheel downloads:** During the first cold `uv check` bootstrap of `ty-1.5.0` (~18 MiB wheel), a slower download hit `timed out during total`; an immediate retry succeeded in 8.1s (and cached runs take 98ms). Raising the HTTP client's total timeout for large wheel downloads will improve resilience on slow connections.
2. **Lockfile writer revision (`3` vs `5`):** `uv-blood` parses real `uv 0.13.6` revision-5 lockfiles cleanly (`uv-blood lock --locked` → `rc=0`) and real `uv 0.13.6` parses `uv-blood`'s lockfiles cleanly (`uv tree --frozen` → `rc=0`). Because `uv-blood` writes `revision = 3` (without `[package.metadata] requires-dist` or `upload-time`), real `uv 0.13.6`'s strict `uv lock --locked` requests a `3 → 5` revision upgrade.
3. **Documented scope boundaries (per `docs/UV-COMPAT.md`):** Wheel-only resolution/installation (no PEP 517/518 sdist build backend execution during `add`/`lock`/`pip install`, though `uv build` builds pure-Python `.tar.gz` and `.whl` natively) and partial prerelease `--bump` component support (`major`/`minor`/`patch` supported).
