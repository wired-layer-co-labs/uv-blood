# uv CLI Compatibility Matrix (`uv-blood`)

This document tracks the factual compatibility of **`uv-blood`** (a rewrite of [uv](https://docs.astral.sh/uv/) in Blood) against Astral's official [uv CLI reference](https://docs.astral.sh/uv/reference/cli/) (audited against `uv 0.13.6`) and the live repository state.

> **Current status snapshot:** All 14 core library modules (`common`, `pep440`, `markers`, `pep508`, `tags`, `metadata`, `cache`, `index`, `project`, `lockfile`, `venv`, `install`, `resolver`, `settings`, `cli`) are landed and passing unit tests in `main`, `uv.main` builds natively (`bin/uv`), and the project/venv/self/help/completion CLI commands are wired and end-to-end tested. The `pip`, `python`, `tool`, and `cache` CLI handler files (`src/cmd_{pip,python,tool,cache}.blood`) are currently stubbed under the [`docs/COMMANDS.md`](COMMANDS.md) contract pending implementation.

## Status Legend

| Status | Meaning |
| --- | --- |
| **Implemented** | Wired into `uv.main`, typechecked, and verified by unit and/or E2E tests. |
| **Partial** | Core workflow works in `uv.main`, with documented subset of flags/features. |
| **Library only** | Underlying library module is implemented and unit-tested in `src/`, CLI handler not wired yet. |
| **Stub** | CLI dispatch route exists (`src/cmd_*.blood`), returns exit `2` (`not implemented yet`). |
| **Unsupported** | Outside the current [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) scope. |

---

## 1. Live Implementation Inventory (`src/`)

| File | Namespace | Status | Notes |
| --- | --- | --- | --- |
| `src/common.blood` | `uv` | **Implemented** | Shared `uv.Error` type and filesystem/environment helpers. |
| `src/pep440.blood` | `uv.pep440` | **Implemented** | PEP 440 `Version`, `Specifiers`, ordering, prerelease/wildcard handling. |
| `src/markers.blood` | `uv.markers` | **Implemented** | PEP 508 environment markers AST, parser, host/linux environment, evaluator. |
| `src/pep508.blood` | `uv.pep508` | **Implemented** | PEP 508 `Requirement` parser/formatter and PEP 503 `normalize_name`. |
| `src/tags.blood` | `uv.tags` | **Implemented** | Wheel/sdist filename parsing, CPython Linux `x86_64` tag sets, wheel ranking. |
| `src/metadata.blood` | `uv.metadata` | **Implemented** | RFC 822 METADATA parser and wheel `*.dist-info/METADATA` zip extractor. |
| `src/cache.blood` | `uv.cache` | **Implemented** | Cache layout (`UV_CACHE_DIR` / XDG / `~/.cache/uv`), `clean`, `prune`, `size`. |
| `src/index.blood` | `uv.index` | **Implemented** | PEP 691 JSON simple-index client, caching, downloads, SHA-256 verification. |
| `src/project.blood` | `uv.project` | **Implemented** | `pyproject.toml` discovery, load, render, comment-preserving dependency/version edits. |
| `src/lockfile.blood` | `uv.lockfile` | **Implemented** | `uv.lock` (`version = 1`, `revision = 3`) parser, renderer, package lookups. |
| `src/venv.blood` | `uv.venv` | **Implemented** | Python discovery (`.python-version`, `UV_PYTHON`, `PATH`) and `python -m venv --without-pip`. |
| `src/install.blood` | `uv.install` | **Implemented** | Wheel extraction (`.data/*`, shebang rewrite, `INSTALLER`/`REQUESTED`/`RECORD`), scan, safe uninstall. |
| `src/resolver.blood` | `uv.resolver` | **Implemented** | Backtracking DFS dependency resolver with markers, extras, cycles, and topological ordering. |
| `src/settings.blood` | `uv.settings` | **Implemented** | `UV_*` environment settings + flag overrides. |
| `src/cli.blood` | `uv.cli` | **Implemented** | Command/subcommand/global-flag parser and help text. |
| `src/cmd.blood` | `uv.cmd` | **Implemented** | Shared `Context`, output/exit helpers, venv env builder. |
| `src/main.blood` | `uv` | **Implemented** | Entry point (`provide { http.Client.Host }`), `uv.dispatch`, `run` flag passthrough, error formatting. |
| `src/cmd_project.blood` | `uv.cmd_project` | **Implemented** | `init`, `add`, `remove`, `version`, `lock`, `sync`, `export`, `tree`, `run`. |
| `src/cmd_venv.blood` | `uv.cmd_venv` | **Implemented** | `venv` creation with uv-compatible stderr messages. |
| `src/cmd_misc.blood` | `uv.cmd_misc` | **Implemented** | `self version`, `help`, `generate-shell-completion`. |
| `src/cmd_pip.blood` | `uv.cmd_pip` | **Stub** | Dispatch wired; awaiting `uv pip` handler implementation (`docs/COMMANDS.md`). |
| `src/cmd_python.blood` | `uv.cmd_python` | **Stub** | Dispatch wired; awaiting `uv python` handler implementation (`docs/COMMANDS.md`). |
| `src/cmd_tool.blood` | `uv.cmd_tool` | **Stub** | Dispatch wired; awaiting `uv tool` handler implementation (`docs/COMMANDS.md`). |
| `src/cmd_cache.blood` | `uv.cmd_cache` | **Stub** | Dispatch wired; awaiting `uv cache` handler implementation (`docs/COMMANDS.md`). |

---

## 2. CLI Commands Matrix

### Project Management

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv init` | **Partial** | Supports `[PATH]`, `--name`, `--bare`, `--lib`, `--no-readme`, `--no-pin-python`, `-p/--python`. Does not initialize git (`--vcs`) or `--script`. |
| `uv add` | **Partial** | Supports `<PACKAGES>...`, `-r/--requirements`, `-d/--dev`, `--group dev`, `--no-sync`, `--frozen`; edits `pyproject.toml`, locks via `uv.resolver`, and syncs `.venv`. Does not yet support `--editable`, `--optional`, or arbitrary custom groups beyond `dev`. |
| `uv remove` | **Partial** | Supports `<PACKAGES>...`, `-d/--dev`, `--group dev`, `--no-sync`, `--frozen`; edits `pyproject.toml`, re-locks, and syncs `.venv`. |
| `uv version` | **Partial** | Supports read, explicit set, `--bump major\|minor\|patch`, `--short`, `--dry-run`, `--output-format text\|json`; exits `2` with hint when no `pyproject.toml`. Does not yet support prerelease bumps (`alpha`/`beta`/`rc`/`post`/`dev`). |
| `uv lock` | **Partial** | Resolves `[project].dependencies` and `[dependency-groups].dev` via `uv.resolver`, writes `uv.lock` (`version = 1`, `revision = 3`), supports `--check`/`--check-exists`, `--dry-run`, `--no-dev`, `--pre`/`--prerelease allow`, `--extra`, `--offline`. Wheel-only resolution. |
| `uv sync` | **Partial** | Reads/creates `uv.lock`, creates/opens `.venv`, downloads & SHA-256 verifies compatible wheels, installs missing/changed packages, removes unlisted packages unless `--inexact`. Supports `--frozen`, `--locked`, `--dry-run`, `--offline`. |
| `uv export` | **Partial** | Exports `uv.lock` to `requirements.txt` format (`-o/--output-file`, `--no-header`, `--no-hashes`, `--no-emit-project`, `--no-editable`, `--frozen`). Does not yet emit `pylock.toml` or `cyclonedx1.5`. |
| `uv tree` | **Partial** | Renders ASCII dependency tree from `uv.lock` (or `pyproject.toml` fallback), supports `--depth`/`-d` and `--package` with cycle detection. Does not yet support `--invert`, `--outdated`, or `--format json`. |
| `uv run` | **Partial** | Runs commands, `.py` scripts, or `-m/--module` inside project/active `.venv` with `VIRTUAL_ENV` + `PATH` prepended, passthrough of child flags, and child exit-code propagation. Supports `--no-project`, `--no-sync`, `-p/--python`. Does not yet support ephemeral `--with` environments or PEP 723 inline script metadata. |
| `uv build` | **Unsupported** | PEP 517 sdist/wheel build backend invocation is not supported. |
| `uv publish` | **Unsupported** | Uploading distributions to package indexes is not supported. |
| `uv format` | **Unsupported** | Code formatting integration is not supported. |
| `uv check` | **Unsupported** | Project check runner is not supported. |
| `uv audit` | **Unsupported** | Vulnerability auditing is not supported. |

### Virtual Environments

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv venv` | **Partial** | Creates POSIX venv via `python -m venv --without-pip`, supports `[PATH]`, `-p/--python`, `--clear`, `--allow-existing`, prints uv-style stderr messages. Does not yet implement `--seed`, `--prompt`, `--system-site-packages`, or `--relocatable`. |

### Pip-Compatible Interface (`uv pip`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv pip compile` | **Stub** | Underlying `uv.resolver`/`uv.pep508`/`uv.index` ready; CLI handler pending in `src/cmd_pip.blood`. |
| `uv pip sync` | **Stub** | Underlying `uv.install`/`uv.venv`/`uv.index` ready; CLI handler pending in `src/cmd_pip.blood`. |
| `uv pip install` | **Stub** | Underlying `uv.resolver`/`uv.install`/`uv.venv` ready; CLI handler pending in `src/cmd_pip.blood`. |
| `uv pip uninstall` | **Stub** | Underlying `uv.install.uninstall_dist` ready; CLI handler pending in `src/cmd_pip.blood`. |
| `uv pip freeze` | **Stub** | Underlying `uv.install.installed_dists` ready; CLI handler pending in `src/cmd_pip.blood`. |
| `uv pip list` | **Stub** | Underlying `uv.install.installed_dists` ready; CLI handler pending in `src/cmd_pip.blood`. |
| `uv pip show` | **Stub** | Underlying `uv.install`/`uv.metadata` ready; CLI handler pending in `src/cmd_pip.blood`. |
| `uv pip tree` | **Stub** | Underlying `uv.install.installed_dists` ready; CLI handler pending in `src/cmd_pip.blood`. |
| `uv pip check` | **Unsupported** | Not in current scope. |

### Python Version Management (`uv python`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv python list` | **Stub** | Underlying `uv.venv` ready; CLI handler pending in `src/cmd_python.blood`. |
| `uv python find` | **Stub** | Underlying `uv.venv.find_python` ready; CLI handler pending in `src/cmd_python.blood`. |
| `uv python pin` | **Stub** | CLI handler pending in `src/cmd_python.blood`. |
| `uv python dir` | **Stub** | CLI handler pending in `src/cmd_python.blood`. |
| `uv python install` | **Unsupported** | Downloading/extracting standalone managed Python builds is not supported. |
| `uv python upgrade` | **Unsupported** | Managed Python upgrades are not supported. |
| `uv python uninstall` | **Unsupported** | Managed Python removal is not supported. |
| `uv python update-shell` | **Unsupported** | Shell `PATH` modification is not supported. |

### Tool Management (`uv tool` / `uvx`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv tool run` | **Stub** | CLI handler pending in `src/cmd_tool.blood`. |
| `uv tool install` | **Stub** | CLI handler pending in `src/cmd_tool.blood`. |
| `uv tool list` | **Stub** | CLI handler pending in `src/cmd_tool.blood`. |
| `uv tool uninstall` | **Stub** | CLI handler pending in `src/cmd_tool.blood`. |
| `uv tool upgrade` | **Unsupported** | Not in current scope. |
| `uv tool audit` | **Unsupported** | Not in current scope. |
| `uv tool update-shell` | **Unsupported** | Not in current scope. |
| `uv tool dir` | **Unsupported** | Not in current scope. |
| `uvx` (alias binary) | **Unsupported** | Only `uv` binary (`uv.main`) is defined in `package.blood`. |

### Cache Management (`uv cache`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv cache dir` | **Stub** | `uv.cache.default_cache_dir` implemented; CLI handler pending in `src/cmd_cache.blood`. |
| `uv cache clean` | **Stub** | `uv.cache.Cache.clean` implemented; CLI handler pending in `src/cmd_cache.blood`. |
| `uv cache prune` | **Stub** | `uv.cache.Cache.prune` implemented; CLI handler pending in `src/cmd_cache.blood`. |
| `uv cache size` | **Stub** | `uv.cache.Cache.size` implemented; CLI handler pending in `src/cmd_cache.blood`. |

### Self, Auth, Workspaces, Help, and Completions

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv self version` | **Implemented** | Supports default text, `--short`, and `--output-format json`. |
| `uv self update` | **Unsupported** | Returns usage error (`exit 2`). |
| `uv auth` (`login`, `logout`, `token`, `dir`) | **Unsupported** | Returns usage error (`exit 2`). |
| `uv workspace` (`metadata`, `dir`, `list`) | **Unsupported** | Returns usage error (`exit 2`). |
| `uv help` / `-h` / `--help` | **Implemented** | Root and per-command help to stdout (`exit 0`). |
| `uv -V` / `--version` | **Implemented** | Prints `uv 0.13.6 (x86_64-unknown-linux-gnu)` (`exit 0`). |
| `uv generate-shell-completion` | **Implemented** | Emits completion scripts for `bash`, `zsh`, `fish`, `powershell`, `elvish`, `nushell`. |

---

## 3. Global Flags & Environment Variables

| Flag | Env Var | Status | Notes |
| --- | --- | --- | --- |
| `--cache-dir <DIR>` | `UV_CACHE_DIR` | **Implemented** | Wired in `uv.settings` + `uv.cmd.Context`; falls back to `XDG_CACHE_HOME/uv` then `~/.cache/uv`. |
| `-n`, `--no-cache` | `UV_NO_CACHE` | **Partial** | Parsed and stored in `Settings`; cache bypass behavior depends on individual command handlers. |
| `--offline` | `UV_OFFLINE` | **Implemented** | Enforced by `uv.index` and `uv.resolver` (reads local cache only). |
| `-q`, `--quiet` | — | **Implemented** | Suppresses `Context.status` and `Context.warn` stderr messages. |
| `-v`, `--verbose` | — | **Partial** | Parsed and stored in `Settings`; extra verbose trace lines are minimal. |
| `--project <DIR>` | `UV_PROJECT` | **Implemented** | Overrides project discovery starting directory. |
| `--directory <DIR>` | `UV_WORKING_DIR` | **Implemented** | Overrides working directory for command path resolution and child `uv run` cwd. |
| `-p`, `--python <SPEC>` | `UV_PYTHON` | **Implemented** | Passed to `uv.venv.find_python` across `init`, `venv`, `lock`, `sync`, `run`. |
| `--frozen` | `UV_FROZEN` | **Implemented** | Disallows re-locking in `add`, `remove`, `sync`, `export`. |
| `--no-config` | `UV_NO_CONFIG` | **Partial** | Parsed and stored in `Settings` (`uv.toml` config files are not read anyway). |
| `-i`, `--index-url` / `--default-index` | `UV_INDEX_URL` | **Implemented** | Wired into `uv.cmd.Context.index_url` and passed to `uv.resolver`. |
| `--color <CHOICE>` | — | **Partial** | Parsed into `GlobalOptions.color`; output is currently uncolored plain text. |
| `--no-progress` | `UV_NO_PROGRESS` | **Partial** | Parsed into `GlobalOptions.no_progress` (no animated progress bars emitted). |
| `--system-certs` / `--native-tls` | `UV_SYSTEM_CERTS` | **Unsupported** | Uses Blood's `http.Client.Host` default TLS roots. |
| `--allow-insecure-host <HOST>` | `UV_INSECURE_HOST` | **Unsupported** | Not wired into HTTP client config. |
| `--config-file <PATH>` | `UV_CONFIG_FILE` | **Unsupported** | `uv.toml` configuration files are not supported. |
| `--managed-python` / `--no-managed-python` / `--no-python-downloads` | `UV_MANAGED_PYTHON` / `UV_NO_MANAGED_PYTHON` / `UV_PYTHON_DOWNLOADS` | **Partial** | Parsed in `uv.cli` (`GlobalOptions`), no managed Python downloader exists. |

---

## 4. Known Scope Boundaries & Behavioral Differences

1. **Wheel-only resolution & installation:** `uv.resolver` selects only versions with a compatible prebuilt wheel; building source distributions (PEP 517/518) is not supported.
2. **Platform support:** Platform tag ranking (`uv.tags`) targets CPython 3.x on Linux `x86_64` (`manylinux*`, `linux_x86_64`, `abi3`, `py3-none-any`). macOS and Windows wheel tags and venv layouts (`Scripts/`, `Lib/`) are not targeted.
3. **Index protocol:** `uv.index` uses PEP 691 JSON Simple API (`application/vnd.pypi.simple.v1+json`) with optional PEP 658 `.metadata` sidecar downloads; custom authenticated registries, `--find-links`, git/path/URL source builds, and `uv.toml` index configs are not supported.
4. **Core METADATA subset:** `uv.metadata.DistMetadata` extracts dependency-resolution headers (`Name`, `Version`, `Requires-Python`, `Requires-Dist`, `Provides-Extra`) and does not yet expose descriptive headers (`Summary`, `Author`, `License`, `Home-Page`, `Project-URL`).
5. **Virtual environment creation:** `uv.venv.create_venv` invokes `python -m venv --without-pip` rather than native zero-subprocess venv creation.
6. **Workspaces, scripts (PEP 723), and locking extensions:** `[tool.uv.workspace]`, inline PEP 723 script metadata, `[tool.uv.sources]`, and multi-platform universal lock resolution are not supported.
