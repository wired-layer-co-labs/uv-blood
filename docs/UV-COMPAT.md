# uv CLI Compatibility Matrix (`uv-blood`)

This document tracks the factual compatibility of **`uv-blood`** (a rewrite of [uv](https://docs.astral.sh/uv/) in Blood) against Astral's official [uv CLI reference](https://docs.astral.sh/uv/reference/cli/) (audited against `uv 0.13.6`) and the live repository state.

> **Current status snapshot:** Inspected against `main` (`c857a06`) plus the verified `uv.metadata` module (`src/metadata.blood`, `src/metadata_tests.blood`). `src/main.blood` is currently a placeholder stub that prints `uv-blood` to stderr and exits `0`, so **no CLI commands or flags are wired yet**. Entries marked **Planned** reflect module contracts in [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) that have not landed in `src/` yet; nothing is claimed as implemented unless it exists and is verified in `src/`.

## Status Legend

| Status | Meaning |
| --- | --- |
| **Implemented** | Present in `src/`, wired, and verified. |
| **Library only** | Implemented and unit-tested as a Blood library module in `src/`, not yet wired into `uv.main`. |
| **Stub** | Placeholder file exists in `src/` without functional behavior. |
| **Not implemented (Planned)** | Specified in [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) as a target for `uv-blood`, not yet landed in `src/`. |
| **Unsupported** | Outside the current [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) scope (no planned implementation yet). |

---

## 1. Live Implementation Inventory (`src/`)

| File | Namespace | Status | Notes |
| --- | --- | --- | --- |
| `src/common.blood` | `uv` | **Implemented** | Shared `uv.Error` type and filesystem/environment helpers (`read_text_file`, `write_text_file`, `read_bytes_file`, `write_bytes_file`, `file_exists`, `is_dir`, `make_dir_all`, `remove_tree`, `list_dir_names`, `env_var`, `home_dir`, `current_dir_hint`). |
| `src/metadata.blood` | `uv.metadata` | **Library only** | `DistMetadata`, `parse_metadata` (RFC 822 header folding, blank-line cutoff, PEP 503/685 normalization for `Name` and `Provides-Extra`, repeated `Requires-Dist`, `Requires-Python`), and `extract_wheel_metadata` (single top-level `*.dist-info/METADATA` via `pkg/zip`). Verified by 8 unit tests in `src/metadata_tests.blood`. |
| `src/main.blood` | `uv` | **Stub** | Prints `"uv-blood"` to stderr and returns `0`. No CLI flag parsing or subcommand dispatch yet. |
| `src/pep440.blood` | `uv.pep440` | **Not implemented (Planned)** | PEP 440 versions and specifier sets. |
| `src/markers.blood` | `uv.markers` | **Not implemented (Planned)** | PEP 508 environment markers. |
| `src/pep508.blood` | `uv.pep508` | **Not implemented (Planned)** | PEP 508 requirement parsing and `normalize_name`. |
| `src/tags.blood` | `uv.tags` | **Not implemented (Planned)** | Wheel/sdist filenames, platform tags, and ranking. |
| `src/cache.blood` | `uv.cache` | **Not implemented (Planned)** | Cache directory layout, `clean`, `prune`, `size`. |
| `src/index.blood` | `uv.index` | **Not implemented (Planned)** | PEP 691 simple index client, downloads, SHA-256 verification. |
| `src/project.blood` | `uv.project` | **Not implemented (Planned)** | `pyproject.toml` discovery, parsing, comment-preserving edits. |
| `src/lockfile.blood` | `uv.lockfile` | **Not implemented (Planned)** | `uv.lock` parsing and rendering. |
| `src/venv.blood` | `uv.venv` | **Not implemented (Planned)** | Python discovery and `python -m venv --without-pip` management. |
| `src/install.blood` | `uv.install` | **Not implemented (Planned)** | Wheel extraction, `.dist-info` scanning, uninstall. |
| `src/resolver.blood` | `uv.resolver` | **Not implemented (Planned)** | Backtracking dependency resolver over simple index. |
| `src/settings.blood` | `uv.settings` | **Not implemented (Planned)** | Global CLI flags and `UV_*` environment settings. |
| `src/cmd_*.blood` | `uv.cmd_*` | **Not implemented (Planned)** | Second-wave CLI command handlers. |

---

## 2. CLI Commands Matrix

### Project Management

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv init` | **Not implemented (Planned)** | Target: minimal PEP 621 `pyproject.toml` scaffolding via `uv.project`. |
| `uv add` | **Not implemented (Planned)** | Target: edit `[project].dependencies` / `[dependency-groups].dev`, resolve, lock, sync. |
| `uv remove` | **Not implemented (Planned)** | Target: remove dependency from `pyproject.toml`, re-lock/sync. |
| `uv version` | **Not implemented (Planned)** | Target: read/update `[project].version`. |
| `uv sync` | **Not implemented (Planned)** | Target: sync `.venv` from `uv.lock` / project dependencies. |
| `uv lock` | **Not implemented (Planned)** | Target: resolve dependencies and render `uv.lock` (`version = 1`, `revision = 3`). |
| `uv export` | **Not implemented (Planned)** | Target: export lockfile to alternate formats (e.g. `requirements.txt`). |
| `uv tree` | **Not implemented (Planned)** | Target: display resolved project dependency tree. |
| `uv run` | **Not implemented (Planned)** | Target: run a command/script inside the project virtual environment. |
| `uv build` | **Unsupported** | PEP 517 sdist/wheel build backend invocation is not in current scope. |
| `uv publish` | **Unsupported** | Uploading distributions to package indexes is not in current scope. |
| `uv format` | **Unsupported** | Code formatting integration is not in current scope. |
| `uv check` | **Unsupported** | Project check runner is not in current scope. |
| `uv audit` | **Unsupported** | Vulnerability auditing is not in current scope. |

### Virtual Environments

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv venv` | **Not implemented (Planned)** | Target: create virtual environment via `python -m venv --without-pip` (`uv.venv`). |

### Pip-Compatible Interface (`uv pip`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv pip compile` | **Not implemented (Planned)** | Target: resolve input requirements into pinned requirements output. |
| `uv pip sync` | **Not implemented (Planned)** | Target: sync environment to match a compiled requirements file. |
| `uv pip install` | **Not implemented (Planned)** | Target: resolve and install wheels into target venv. |
| `uv pip uninstall` | **Not implemented (Planned)** | Target: remove distributions using `.dist-info/RECORD`. |
| `uv pip freeze` | **Not implemented (Planned)** | Target: output installed packages in `name==version` requirements format. |
| `uv pip list` | **Not implemented (Planned)** | Target: list installed packages in tabular format. |
| `uv pip show` | **Not implemented (Planned)** | Target: show metadata for installed distributions (will use `uv.metadata`). |
| `uv pip tree` | **Not implemented (Planned)** | Target: display dependency tree for installed distributions. |
| `uv pip check` | **Unsupported** | Environment dependency consistency verifier is not in current scope. |

### Python Version Management (`uv python`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv python list` | **Not implemented (Planned)** | Target: list discovered system Python installations. |
| `uv python find` | **Not implemented (Planned)** | Target: locate Python interpreter matching version/request/`UV_PYTHON`/`.python-version`. |
| `uv python pin` | **Not implemented (Planned)** | Target: write `.python-version` file. |
| `uv python dir` | **Not implemented (Planned)** | Target: print Python directory path. |
| `uv python install` | **Unsupported** | Downloading/extracting standalone managed Python builds is not in current scope. |
| `uv python upgrade` | **Unsupported** | Managed Python upgrades are not in current scope. |
| `uv python uninstall` | **Unsupported** | Managed Python removal is not in current scope. |
| `uv python update-shell` | **Unsupported** | Shell `PATH` modification is not in current scope. |

### Tool Management (`uv tool` / `uvx`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv tool run` | **Not implemented (Planned)** | Target: run package-provided command in isolated tool environment. |
| `uv tool install` | **Not implemented (Planned)** | Target: install package-provided executables for user invocation. |
| `uv tool list` | **Not implemented (Planned)** | Target: list installed tools. |
| `uv tool uninstall` | **Not implemented (Planned)** | Target: uninstall a managed tool. |
| `uv tool upgrade` | **Unsupported** | Not in current `docs/ARCHITECTURE.md` scope. |
| `uv tool audit` | **Unsupported** | Not in current `docs/ARCHITECTURE.md` scope. |
| `uv tool update-shell` | **Unsupported** | Not in current `docs/ARCHITECTURE.md` scope. |
| `uv tool dir` | **Unsupported** | Not in current `docs/ARCHITECTURE.md` scope. |
| `uvx` (alias binary) | **Unsupported** | Only `uv` binary (`uv.main`) is defined in `package.blood`. |

### Cache Management (`uv cache`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv cache dir` | **Not implemented (Planned)** | Target: print resolved cache directory (`UV_CACHE_DIR` / `XDG_CACHE_HOME/uv` / `~/.cache/uv`). |
| `uv cache clean` | **Not implemented (Planned)** | Target: clear cache contents via `uv.cache`. |
| `uv cache prune` | **Not implemented (Planned)** | Target: prune unused cache download entries via `uv.cache`. |
| `uv cache size` | **Not implemented (Planned)** | Target: recursively compute cache disk usage via `uv.cache`. |

### Self, Auth, Workspaces, Help, and Completions

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv self version` | **Not implemented (Planned)** | Target: print `uv-blood` version. |
| `uv self update` | **Unsupported** | Self-updater is not in current scope. |
| `uv auth` (`login`, `logout`, `token`, `dir`) | **Unsupported** | Credential/keyring management is not in current scope. |
| `uv workspace` (`metadata`, `dir`, `list`) | **Unsupported** | Multi-member uv workspaces are not in current scope. |
| `uv help` / `-h` / `--help` | **Not implemented (Planned)** | Target: command and global help output. |
| `uv -V` / `--version` | **Not implemented (Planned)** | Target: version output. |
| `uv generate-shell-completion` | **Not implemented (Planned)** | Target: shell completion generation. |

---

## 3. Global Flags & Environment Variables

None of the flags or environment variables below are parsed by `uv.main` yet; **Planned** reflects the `uv.settings` contract in [`docs/ARCHITECTURE.md`](ARCHITECTURE.md).

| Flag | Env Var | Status | Notes |
| --- | --- | --- | --- |
| `--cache-dir <DIR>` | `UV_CACHE_DIR` | **Not implemented (Planned)** | Also falls back to `XDG_CACHE_HOME/uv` and `~/.cache/uv`. |
| `-n`, `--no-cache` | `UV_NO_CACHE` | **Not implemented (Planned)** | Bool (`1`/`true`/`yes`/`on`). |
| `--offline` | `UV_OFFLINE` | **Not implemented (Planned)** | Bool; restricts index/wheel reads to local cache. |
| `-q`, `--quiet` | — | **Not implemented (Planned)** | Suppresses progress output. |
| `-v`, `--verbose` | — | **Not implemented (Planned)** | Increases diagnostic output. |
| `--project <DIR>` | `UV_PROJECT` | **Not implemented (Planned)** | Explicit project discovery root. |
| `--directory <DIR>` | `UV_WORKING_DIR` | **Not implemented (Planned)** | Working directory override. |
| `--python <SPEC>` | `UV_PYTHON` | **Not implemented (Planned)** | Interpreter path or version spec (command-level in `uv`, also tracked in `Settings`). |
| `--frozen` | `UV_FROZEN` | **Not implemented (Planned)** | Disallows re-locking when syncing/running. |
| `--no-config` | `UV_NO_CONFIG` | **Not implemented (Planned)** | Disables config file discovery. |
| `--color <CHOICE>` | — | **Unsupported** | ANSI color mode selection not in current scope. |
| `--system-certs` / `--native-tls` | `UV_SYSTEM_CERTS` | **Unsupported** | Custom TLS trust store selection not in current scope. |
| `--allow-insecure-host <HOST>` | `UV_INSECURE_HOST` | **Unsupported** | TLS bypass per host not in current scope. |
| `--no-progress` | `UV_NO_PROGRESS` | **Unsupported** | Progress bar control not in current scope. |
| `--config-file <PATH>` | `UV_CONFIG_FILE` | **Unsupported** | `uv.toml` configuration files are not in current scope. |
| `--managed-python` / `--no-managed-python` | `UV_MANAGED_PYTHON` / `UV_NO_MANAGED_PYTHON` | **Unsupported** | Managed Python downloads are not in current scope. |
| `--no-python-downloads` | `UV_PYTHON_DOWNLOADS` | **Unsupported** | Managed Python downloads are not in current scope. |

---

## 4. Known Scope Boundaries & Behavioral Differences

1. **Wheel-only resolution & installation (planned):** The planned `uv.resolver` selects only versions with a compatible prebuilt wheel; building source distributions (PEP 517/518) is not supported.
2. **Platform support:** Planned platform tag ranking (`uv.tags`) targets CPython 3.x on Linux `x86_64` (`manylinux*`, `linux_x86_64`, `abi3`, `py3-none-any`). macOS and Windows wheel tags and virtual environment layouts (`Scripts/`, `Lib/`) are not targeted in the current architecture.
3. **Index protocol:** Planned `uv.index` uses PEP 691 JSON Simple API (`application/vnd.pypi.simple.v1+json`) with optional PEP 658 `.metadata` sidecar downloads; custom authenticated registries, flat `--find-links`, git/path/URL source builds, and `uv.toml` index configuration are not covered.
4. **Core METADATA subset (`uv.metadata`):** `parse_metadata` currently extracts the dependency-resolution fields (`Name`, `Version`, `Requires-Python`, `Requires-Dist`, `Provides-Extra`) with RFC 822 folding and blank-line cutoff, and does not yet expose descriptive fields (`Summary`, `Author`, `License`, `Home-Page`, `Project-URL`, `Classifier`, `Description`) that `uv pip show` displays in upstream `uv`.
5. **Virtual environment creation:** Planned `uv.venv` shells out to `python -m venv --without-pip` rather than implementing `uv`'s native zero-subprocess venv creation and seed package installation (`--seed`).
6. **Workspaces, scripts (PEP 723), and locking extensions:** Cargo-style `[tool.uv.workspace]` members, inline PEP 723 script metadata (`uv run script.py`), `[tool.uv.sources]`, and universal multi-platform lock resolution are not currently supported.
