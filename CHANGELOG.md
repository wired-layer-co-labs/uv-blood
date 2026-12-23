# Changelog

All notable changes to `uv-blood` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
`uv-blood` version numbers are aligned with the upstream `uv` CLI version they target
(`uv.cmd.UV_VERSION` and `package.blood` `version`).

## [Unreleased]

Ongoing work toward full `uv 0.13.6` parity: remaining documented scope boundaries in
[`docs/UV-COMPAT.md`](docs/UV-COMPAT.md) (for example richer `uv.toml` index and source
configuration, additional `uv run`/`uv add` flags, and multi-platform runtime paths).
See [`docs/RELEASING.md`](docs/RELEASING.md) for how release notes are collected from this
section.

## [0.13.6] - 2026-12-23

First public release of `uv-blood`: a from-scratch rewrite of
[uv](https://docs.astral.sh/uv/) (the Python package and project manager) in pure
[Blood](https://blood-lang.org/).

### Added

- **Pure Blood implementation:** 33,098 lines of Blood across 67 `.blood` files
  (34 production modules, 23,041 LOC + 33 test suites, 10,057 LOC), 0 `unsafe` blocks,
  no garbage collector, and no Python runtime dependency. Release builds are a single
  native `x86_64` executable (`5.14 MB` full 34-module build vs `36.03 MB` for upstream
  `uv 0.13.6`).
- **Test suite:** 265 unit, integration, and E2E tests (`blood test src/*_tests.blood`),
  with deterministic in-memory (`std.sys.MemFs`) and stubbed (`http.Client.Stub`) coverage
  for typed effects and `uv.Error` failure paths.
- **CLI surface:** 24 top-level commands plus `uvx` dispatch: `init`, `add`, `remove`,
  `version`, `lock`, `sync`, `export`, `tree`, `run`, `venv`, `pip`, `python`, `tool`,
  `cache`, `self`, `help`, `generate-shell-completion`, `check`, `audit`, `build`,
  `publish`, `auth`, `workspace`, and `format`.
- **Python packaging standards in pure Blood:**
  - PEP 440 version parsing, total ordering, wildcard/compatible specifiers, and
    prerelease policy (`src/pep440.blood`).
  - PEP 503 name normalization, PEP 508 requirement and environment marker AST parsing
    and evaluation (`src/pep508.blood`, `src/markers.blood`).
  - PEP 427 wheel/sdist filename parsing, multi-platform tag sets for Linux, macOS, and
    Windows, and wheel tag ranking (`src/tags.blood`).
  - PEP 517/518 isolated sdist source builds wired through `add`, `lock`, `sync`, `pip`,
    `tool`, and PEP 723 `run`, verified with sdist-only `docopt==0.6.2`
    (`src/source_build.blood`).
  - PEP 314/345/566/685 RFC 822 `METADATA` parsing and bounded ZIP wheel metadata
    extraction (`src/metadata.blood`).
  - PEP 691 Simple Repository JSON API client with PEP 503 HTML simple-index fallback,
    PEP 658 `.metadata` sidecars, SHA-256 verification, and offline cache
    (`src/index.blood`, `src/cache.blood`).
  - PEP 621/735 comment-preserving `pyproject.toml` editing for `[project].dependencies`
    and `[dependency-groups].dev`, with transactional rollback on failed `add`/`remove`
    (`src/project.blood`).
  - PEP 723 inline script metadata execution in cached ephemeral environments
    (`uv run script.py`).
  - PEP 751 `pylock.toml` and CycloneDX 1.5 JSON lockfile exporters via `uv export`
    (`src/export_formats.blood`).
- **Backtracking dependency resolver (`src/resolver.blood`):** DFS solver with MRV package
  selection, forward checking, `requires-python` filtering, prerelease policy, late extra
  expansion, cycle handling, yanked-wheel policy, sdist-only candidate fallback, and
  deterministic dependencies-first topological ordering.
- **Lockfile compatibility (`src/lockfile.blood`):** revision-5 `uv.lock` writer with root
  metadata (`requires-dist`/`requires-dev`) and parser support for real `uv 0.13.6`
  revision 3–5 lockfiles; bidirectional compatibility verified (`real uv lock --locked`
  and `real uv tree --frozen` pass; `uv-blood lock --locked` reads real `uv` locks).
- **Project commands:** `init` (new/in-place, `--lib`, `--bare`, `--no-readme`, Python
  pinning), `add`/`remove` (dev groups, markers, comments preserved), `version`
  (PEP 440 validation, `--bump`, `--short`, `--dry-run`, JSON output), `lock` (check,
  dry-run, no-dev, refresh, pre, extra, offline), `sync` (frozen, locked, dry-run,
  offline, no-install-project), `export` (`requirements-txt`, `pylock.toml`,
  `cyclonedx1.5`), `tree` (`--depth`, `--prune`, `--invert`, `--outdated`, `--format
  text|json`, `--no-dedupe`, `--no-project`), and `run` (scripts, `-m`, child flag
  passthrough, exit-code propagation).
- **Virtual environments:** `uv venv` with `--seed`, `--system-site-packages`,
  `--relocatable`, `--no-project`, `-c/--clear`, `--allow-existing`, `--prompt`, and
  `CACHEDIR.TAG`.
- **Pip interface:** `uv pip compile`, `install`, `sync`, `uninstall`, `list`, `freeze`,
  `show`, `tree` (`-d/--depth`, `--prune`, `--invert`, `--outdated`, `--format json`),
  and `check`.
- **Python management:** `uv python` `install`, `upgrade`, `uninstall`, `list`, `find`,
  `pin`, `dir`, and `update-shell` with managed CPython standalone builds and system
  discovery.
- **Tools and `uvx`:** `uv tool run`, `install`, `list`, `upgrade`, `uninstall`, `dir`,
  and `update-shell`; `uvx` works as a symlink or binary copy via `argv[0]` dispatch.
- **Cache management:** `uv cache dir`, `size` (raw bytes default, `-H` human-readable),
  `clean`, and `prune`.
- **Build and publish:** native pure-Python wheel and sdist `uv build` (`--sdist`,
  `--wheel`, `--out-dir`, `--all-packages`), and `uv publish` with registry upload,
  `--dry-run`, `--check-url`, and `--skip-existing`.
- **Auth, workspaces, format/check/audit:** `uv auth` credential store (`login`, `token`,
  `logout`, `dir`), `uv workspace` (`dir`, `list`, `metadata`), `uv format`
  (auto-bootstraps `ruff`), `uv check` (auto-bootstraps `ty`), and `uv audit` against the
  live OSV API (text/json, `--ignore`, `--output-file`, `--offline` exits `2`).
- **Configuration and meta commands:** hierarchical `uv.toml` / `[tool.uv]` discovery,
  `--config-file`, `UV_CONFIG_FILE`, `--no-config`, and `CLI > env > config > defaults`
  precedence; `UV_*` settings; `self version`, honest source-build `self update` notice,
  `help`, `--version`, and `generate-shell-completion` for bash, zsh, fish, powershell,
  elvish, and nushell.
- **Verification, benchmarks, and docs:** independent Pass 4 QA acceptance report
  (`119/119` checks against real `uv 0.13.6`, 0 residual bugs), reproducible benchmark
  dataset and live presentation site (`https://uv-blood.wired.rs/`), architecture and
  command contracts, CLI behavior notes, and the compatibility matrix in
  [`docs/UV-COMPAT.md`](docs/UV-COMPAT.md).
- **Release engineering:** GitHub Actions CI (`ci.yml`) and tag-driven release
  (`release.yml`) workflows, POSIX `install.sh` for Linux x86_64 releases with fail-closed
  SHA-256 verification, changelog release notes extraction (`tools/release-notes.sh`),
  and [`docs/RELEASING.md`](docs/RELEASING.md).

### Changed

- First public version is tagged `v0.13.6`, matching the upstream `uv 0.13.6` CLI
  version, with `package.blood` `version: "0.13.6"` aligned to `uv.cmd.UV_VERSION`.
- Lockfile writer upgraded to revision 5 with root `[package.metadata]`
  (`requires-dist`/`requires-dev`), while remaining readable by real `uv 0.13.6`.
- Resolver and installer extended to select, build, and install sdist-only packages
  through PEP 517/518 isolated builds instead of failing on missing wheels.
- `uv tree` and `uv pip tree` gained `--invert`, `--outdated`, `--format json`, and
  `--prune` support; `uv venv` gained `--seed`, `--system-site-packages`,
  `--relocatable`, `--no-project`, `-c/--clear`, and `CACHEDIR.TAG`.
- `uv export` now emits `requirements.txt`, PEP 751 `pylock.toml`, or CycloneDX 1.5 JSON.

### Fixed

All 12 QA-tracked bugs from the Pass 1–4 acceptance audits against `uv 0.13.6` are fixed:

- **BUG-01:** parenthesized PEP 508 version specifiers (for example `uv add rich`) now
  parse and resolve correctly.
- **BUG-02:** failed `uv add` resolution rolls back edits so `pyproject.toml` is left
  byte-identical.
- **BUG-03:** `uv version not-a-version` is rejected with exit code `2` and leaves the
  project version unchanged.
- **BUG-04:** `uv cache size` prints raw byte counts by default and human-readable sizes
  with `-H`/`--human`.
- **BUG-05:** `uv python list` deduplicates merged-`/usr` symlinks such as
  `/usr/bin/python -> python3`.
- **BUG-06:** `uv check` auto-bootstraps cached `ty` on a clean `PATH`.
- **BUG-07:** `uv pip check` prints exact version specifiers for incompatible
  dependencies.
- **BUG-08:** `uv init` in a duplicate directory, `uv remove <missing>`,
  `uv add <bad>`, and `uv audit --offline` exit with code `2` matching `uv 0.13.6`.
- **BUG-09:** `uvx` works when invoked through a symlink (`argv[0]` dispatch), as well as
  a binary copy.
- **BUG-10:** `uv export --format pylock.toml` and `--format cyclonedx1.5` emit valid
  PEP 751 TOML and CycloneDX 1.5 JSON.
- **BUG-11:** `uv auth token <missing>` exits with code `2`.
- **BUG-12:** `uv pip tree --format json` emits valid JSON, and invalid `--format` values
  exit with code `2`.

[Unreleased]: https://github.com/wired-layer-co-labs/uv-blood/compare/v0.13.6...HEAD
[0.13.6]: https://github.com/wired-layer-co-labs/uv-blood/releases/tag/v0.13.6
