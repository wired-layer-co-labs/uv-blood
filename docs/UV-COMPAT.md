# uv CLI Compatibility Matrix (`uv-blood`)

This document tracks the factual compatibility of **`uv-blood`** (a rewrite of [uv](https://docs.astral.sh/uv/) in Blood) against Astral's official [uv CLI reference](https://docs.astral.sh/uv/reference/cli/) (audited against `uv 0.13.6`) and the live repository state.

> **Current status snapshot:** All 14 core library modules (`common`, `pep440`, `markers`, `pep508`, `tags`, `metadata`, `cache`, `index`, `project`, `lockfile`, `venv`, `install`, `resolver`, `settings`, `cli`) and **all 24 top-level `uv` CLI commands** (`init`, `add`, `remove`, `version`, `lock`, `sync`, `export`, `tree`, `run`, `venv`, `pip`, `python`, `tool`, `cache`, `self`, `help`, `generate-shell-completion`, `check`, `audit`, `build`, `publish`, `auth`, `workspace`, `format`) are implemented, wired into `uv.main`, typechecked, built into `bin/uv`, and verified by unit and subprocess E2E tests.

## Status Legend

| Status | Meaning |
| --- | --- |
| **Implemented** | Wired into `uv.main`, typechecked, and verified by unit and/or E2E tests. |
| **Partial** | Core workflow works in `uv.main`, with documented subset of flags/features. |
| **Unsupported** | Not implemented yet (returns explicit message / non-zero exit). |

---

## 1. Live Implementation Inventory (`src/`)

| File | Namespace | Status | Notes |
| --- | --- | --- | --- |
| `src/common.blood` | `uv` | **Implemented** | Shared `uv.Error` type and filesystem/environment helpers. |
| `src/pep440.blood` | `uv.pep440` | **Implemented** | PEP 440 `Version`, `Specifiers`, ordering, prerelease/wildcard handling. |
| `src/markers.blood` | `uv.markers` | **Implemented** | PEP 508 environment markers AST, parser, host/linux environment, evaluator. |
| `src/pep508.blood` | `uv.pep508` | **Implemented** | PEP 508 `Requirement` parser/formatter and PEP 503 `normalize_name`. |
| `src/tags.blood` | `uv.tags` | **Implemented** | Wheel/sdist filename parsing, Linux/macOS/Windows multi-arch tag sets (`x86_64`, `aarch64`, `i686`, `arm64`, `win_amd64`, `win32`), wheel ranking. |
| `src/metadata.blood` | `uv.metadata` | **Implemented** | RFC 822 METADATA parser (including descriptive fields: `Summary`, `Home-Page`, `Author`, `Author-Email`, `Maintainer`, `Maintainer-Email`, `License`, `License-Expression`, `Project-URL`, `Classifier`, `Keywords`) and wheel `*.dist-info/METADATA` zip extractor. |
| `src/cache.blood` | `uv.cache` | **Implemented** | Cache layout (`UV_CACHE_DIR` / XDG / `~/.cache/uv`), `clean`, `prune`, `size`, package-level cleanup hardening. |
| `src/index.blood` | `uv.index` | **Implemented** | PEP 691 JSON simple-index client + PEP 503 HTML fallback, local `file://` URL support, caching, downloads, SHA-256 & metadata verification. |
| `src/find_links.blood` | `uv.find_links` | **Implemented** | Local `--find-links` / `UV_FIND_LINKS` / `uv.toml` directory scanner with SHA-256 hashing and remote-index merging. |
| `src/project.blood` | `uv.project` | **Implemented** | `pyproject.toml` discovery, load, render, comment-preserving dependency/version edits. |
| `src/lockfile.blood` | `uv.lockfile` | **Implemented** | `uv.lock` parser/renderer compatible with real `uv 0.13.6` lockfiles (revision 3–5, `source = { editable/registry/virtual/git/path }`, extras/markers/hashes). |
| `src/venv.blood` | `uv.venv` | **Implemented** | Python discovery (`.python-version`, `UV_PYTHON`, `PATH`) and `python -m venv --without-pip`. |
| `src/install.blood` | `uv.install` | **Implemented** | Wheel extraction (`.data/*`, shebang rewrite, `INSTALLER`/`REQUESTED`/`RECORD`), PEP 517 sdist-to-wheel fallback install, scan, safe uninstall with `__pycache__`/empty-dir cleanup. |
| `src/source_build.blood` | `uv.source_build` | **Implemented** | Isolated PEP 517/518 sdist builder (tar.gz/zip extraction, `PKG-INFO`/static metadata, isolated build-backend venv, wheel caching). |
| `src/resolver.blood` | `uv.resolver` | **Implemented** | Backtracking DFS dependency resolver with markers, extras, cycles, sdist-only candidate fallback, multi-index (`--extra-index-url`/`[[index]]`), `--find-links`, `--no-index`, and topological ordering. |
| `src/settings.blood` | `uv.settings` | **Implemented** | `UV_*` environment settings + flag overrides. |
| `src/config.blood` | `uv.config` | **Implemented** | `uv.toml` / `[tool.uv]` config discovery (`--config-file`, `UV_CONFIG_FILE`, `--no-config`, `[[index]]`, `default-index`, `find-links`, `no-index`, `no-sources`) with `CLI > env > config > defaults` precedence. |
| `src/export_formats.blood` | `uv.export_formats` | **Implemented** | PEP 751 `pylock.toml` and CycloneDX 1.5 SBOM JSON lockfile exporters. |
| `src/cli.blood` | `uv.cli` | **Implemented** | Command/subcommand/global-flag parser and help text. |
| `src/cmd.blood` | `uv.cmd` | **Implemented** | Shared `Context`, output/exit helpers, real `cwd` resolution, venv env builder. |
| `src/main.blood` | `uv` | **Implemented** | Entry point (`std.sys.Host` + `http.Client.Live` / `Client.Reactor` for `--allow-insecure-host`), `uvx` `argv[0]` alias, `uv.dispatch`, `--no-cache` ephemeral cleanup, `--verbose` trace, `--color` formatting, `run`/`tool run` flag passthrough. |
| `src/cmd_project.blood` | `uv.cmd_project` | **Implemented** | `init` (`--vcs`, `--script`), `add` (`--optional`, `--group`, `-e/--editable`), `remove`, `version`, `lock`, `sync`, `export`, `tree`, `run` (PEP 723 inline script metadata + `--with` overlay). |
| `src/cmd_venv.blood` | `uv.cmd_venv` | **Implemented** | `venv` creation with `.gitignore`, `CACHEDIR.TAG`, `--prompt`, `-c/--clear`, `--allow-existing`, `--seed`, `--system-site-packages`, `--relocatable`, `--no-project`, and uv-style stderr output. |
| `src/cmd_pip.blood` | `uv.cmd_pip` | **Implemented** | `pip` (`compile`, `install`, `sync`, `uninstall`, `list`, `freeze`, `show` with full descriptive METADATA, `tree`, `check`). |
| `src/cmd_python.blood` | `uv.cmd_python` | **Implemented** | `python` (`list`, `find`, `pin`, `dir`, `install`, `upgrade`, `uninstall`, `update-shell` with managed CPython downloads). |
| `src/cmd_tool.blood` | `uv.cmd_tool` | **Implemented** | `tool` (`run`, `install`, `list`, `uninstall`, `upgrade`, `update-shell`, `audit`, `dir`) with `entry_points.txt` console script wrappers and shims. |
| `src/cmd_cache.blood` | `uv.cmd_cache` | **Implemented** | `cache` (`dir`, `size`, `clean`, `prune`). |
| `src/cmd_misc.blood` | `uv.cmd_misc` | **Implemented** | `self version`, `self update` (GitHub Releases check/download/verify/replace), `help`, `generate-shell-completion`. |
| `src/cmd_check.blood` | `uv.cmd_check` | **Implemented** | `check` — validates project/lockfile/venv and auto-bootstraps cached `ty` tool environment when not on `PATH`. |
| `src/cmd_audit.blood` | `uv.cmd_audit` | **Implemented** | `audit` — audits project/lockfile dependencies against OSV advisories (text/json, `--ignore`, `--output-file`, `--offline` exits `2`). |
| `src/cmd_build.blood` | `uv.cmd_build` | **Implemented** | `build` — native pure-Python wheel/sdist builder + isolated PEP 517 backend runner for custom/C-extension builds (`--sdist`, `--wheel`, `-o/--out-dir`, `--all-packages`, `--force-pep517`). |
| `src/cmd_workspace.blood` | `uv.cmd_workspace` | **Implemented** | `workspace` — `[tool.uv.workspace]` discovery (`metadata`, `dir`, `list`). |
| `src/cmd_format.blood` | `uv.cmd_format` | **Implemented** | `format` — delegates Python formatting to `ruff format`, auto-bootstrapping cached `ruff` when absent (`--version`, `--check`, `--diff`, `--line-length`, `--target-version`). |
| `src/cmd_auth.blood` | `uv.cmd_auth` | **Implemented** | `auth` — credential store management (`login`, `logout`, `token`, `dir`, `-t/-u/-p`; usage/missing-token exits `2`). |
| `src/cmd_publish.blood` | `uv.cmd_publish` | **Implemented** | `publish` — PyPI/index multipart wheel/sdist upload reading full metadata directly from wheel `METADATA` / sdist `PKG-INFO` (`-t/-u/-p`, `--publish-url`, `--check-url`, `--dry-run`, `--skip-existing`). |

---

## 2. CLI Commands Matrix

### Project Management

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv init` | **Implemented** | Supports `[PATH]`, `--name`, `--bare`, `--lib`, `--no-readme`, `--no-pin-python`, `-p/--python`, `--vcs git\|none`, and `--script <FILE>` (creates PEP 723 script header); creates `pyproject.toml`, `.python-version`, `README.md`, `.gitignore`, `main.py` / `src/<pkg>/__init__.py`. |
| `uv add` | **Implemented** | Supports `<PACKAGES>...`, `-r/--requirements`, `-d/--dev`, `--group <NAME>` (arbitrary `[dependency-groups.<name>]`), `--optional <EXTRA>` (`[project.optional-dependencies.<extra>]`), `-e/--editable <PATH>`, `-m/--marker`, `--no-sync`, `--frozen`; edits `pyproject.toml` with rollback on failure, locks via `uv.resolver`, and syncs `.venv`. |
| `uv remove` | **Implemented** | Supports `<PACKAGES>...`, `-d/--dev`, `--group <NAME>`, `--optional <EXTRA>`, `--no-sync`, `--frozen`; edits `pyproject.toml` with rollback on failure, re-locks, and syncs `.venv`. |
| `uv version` | **Implemented** | Supports read, explicit PEP 440-validated set (exits `2` on invalid version), `--bump major\|minor\|patch\|stable\|alpha\|beta\|rc\|post\|dev`, `--short`, `--dry-run`, `--output-format text\|json`; exits `2` with hint when no `pyproject.toml`. |
| `uv lock` | **Partial** | Resolves `[project].dependencies` and `[dependency-groups].dev` via `uv.resolver`, writes `uv.lock` (`version = 1`, `revision = 5` with root `[package.metadata]` `requires-dist`/`requires-dev`), supports `--check`/`--check-exists`, `--dry-run`, `--no-dev`, `--refresh`, `--pre`/`--prerelease allow`, `--extra`, `--offline`. |
| `uv sync` | **Partial** | Reads/creates `uv.lock`, creates/opens `.venv`, downloads & SHA-256 verifies compatible wheels, installs missing/changed packages, removes unlisted packages unless `--inexact`. Supports `--frozen`, `--locked`, `--dry-run`, `--offline`, `--no-install-project`. |
| `uv export` | **Implemented** | Exports `uv.lock` to `requirements.txt`, PEP 751 `pylock.toml`, or CycloneDX 1.5 JSON (`--format`, `-o/--output-file`, `--no-header`, `--no-hashes`, `--no-emit-project`, `--no-editable`, `--frozen`). |
| `uv tree` | **Implemented** | Renders unicode dependency tree from `uv.lock` (or `pyproject.toml` fallback), supports `--depth`/`-d`, `--package`, `--prune`, `--invert`, `--outdated`, `--no-dedupe`, `--format text\|json`, `--no-project`, and cycle detection. |
| `uv run` | **Implemented** | Syncs project env unless `--no-sync`, runs commands, `.py` scripts, or `-m/--module` inside project/active `.venv` with `VIRTUAL_ENV` + `PATH` prepended, passthrough of child flags, exit-code propagation, **PEP 723 inline script metadata** (`# /// script` ... `# ///`), and `-w`/`--with` ephemeral dependency overlays. |
| `uv build` | **Implemented** | Native pure-Python wheel (`.whl`) and sdist (`.tar.gz`) builder plus isolated PEP 517 backend execution for custom/C-extension backends (`--sdist`, `--wheel`, `-o/--out-dir`, `--all-packages`, `--force-pep517`, `UV_FORCE_PEP517`). |
| `uv publish` | **Implemented** | Uploads wheels/sdists via PEP 241/PyPI multipart POST extracting full metadata from wheel `METADATA` / sdist `PKG-INFO` (`-t/--token`, `-u/--username`, `-p/--password`, `--publish-url`, `--check-url`, `--dry-run`, `--skip-existing`, `src/cmd_publish.blood`). |
| `uv format` | **Implemented** | Delegates to `ruff format` and auto-bootstraps cached `ruff` when not installed (`--version`, `--check`, `--diff`, `--line-length`, `--target-version`, `src/cmd_format.blood`). |
| `uv check` | **Implemented** | Validates project/lockfile/venv and auto-bootstraps cached `ty` when not installed (`src/cmd_check.blood`). |
| `uv audit` | **Implemented** | Audits project/lockfile packages against OSV advisories (`--format`, `-o/--output-file`, `--ignore`, `--offline` exits `2`, `src/cmd_audit.blood`). |

### Virtual Environments

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv venv` | **Implemented** | Creates POSIX venv via `python -m venv`, writes `.gitignore` and `CACHEDIR.TAG`, supports `[PATH]`, `-p/--python`, `-c/--clear`, `--allow-existing`, `--prompt`, `--seed`, `--system-site-packages`, `--relocatable`, `--no-project`, and prints uv-style stderr messages (`src/cmd_venv.blood`). |

### Pip-Compatible Interface (`uv pip`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv pip compile` | **Partial** | Resolves input requirements (`-r`, positionals) via `uv.resolver`, emits pinned `requirements.txt` (`-o/--output-file`, `--no-header`, `--generate-hashes`, `--offline`). |
| `uv pip sync` | **Partial** | Syncs target venv to match requirements file(s) (`-p/--python`, `--offline`, `--dry-run`). |
| `uv pip install` | **Implemented** | Resolves and installs wheels and PEP 517 sdist-only packages into target venv (`-r/--requirements`, `--no-deps`, `-p/--python`, `--offline`, `--dry-run`). |
| `uv pip uninstall` | **Implemented** | Removes installed distributions via `.dist-info/RECORD` (`-r/--requirements`, `-p/--python`, `--dry-run`); exits `0` with warning when absent. |
| `uv pip freeze` | **Implemented** | Outputs `name==version` sorted list for target venv (`-p/--python`). |
| `uv pip list` | **Implemented** | Outputs installed packages in `columns`, `freeze`, or `json` format (`--format`, `-p/--python`). |
| `uv pip show` | **Implemented** | Shows full metadata (`Name`, `Version`, `Summary`, `Home-page`, `Author`, `Author-email`, `License`, `Location`, `Requires`, `Required-by`, optional `--files`) for installed packages; exits `1` when missing. |
| `uv pip tree` | **Implemented** | Renders unicode dependency tree of installed distributions (`--depth`/`-d`, `--package`, `--prune`, `--invert`, `--outdated`, `--no-dedupe`, `--format text\|json`, `-p/--python`). |
| `uv pip check` | **Implemented** | Verifies installed distributions satisfy each other's `Requires-Dist` version constraints; exits `1` on missing/incompatible requirements. |

### Python Version Management (`uv python`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv python list` | **Implemented** | Lists discovered system and managed Python installations (text and `--output-format json`, `--only-installed`, `--only-downloads`). |
| `uv python find` | **Implemented** | Locates matching Python interpreter via request, `.python-version`, `UV_PYTHON`, managed installs, and `PATH` (`--show-version`, `--no-project`). |
| `uv python pin` | **Implemented** | Reads or writes `.python-version` (`--rm`/`--unset` removes pin). |
| `uv python dir` | **Implemented** | Prints managed Python directory path (`UV_PYTHON_INSTALL_DIR` / XDG / `~/.local/share/uv/python`, `--bin`). |
| `uv python install` | **Implemented** | Downloads and extracts managed CPython standalone builds (`--install-dir`, `--mirror`, `--reinstall`, `--no-bin`). |
| `uv python upgrade` | **Implemented** | Upgrades managed CPython installations to newer patch releases (`--reinstall`). |
| `uv python uninstall` | **Implemented** | Removes managed CPython installations (`--all`). |
| `uv python update-shell` | **Implemented** | Ensures managed Python bin directory is on shell `PATH`. |

### Tool Management (`uv tool` / `uvx`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv tool run` | **Implemented** | Resolves tool (+ `--from`, `--with`/`-w`) into cached ephemeral venv under `<cache_dir>/tools-venvs/`, materializes `[console_scripts]` from `entry_points.txt`, passes tool flags through verbatim, and executes command. |
| `uv tool install` | **Implemented** | Installs persistent tool env under `UV_TOOL_DIR` (`~/.local/share/uv/tools/<pkg>`), writes executable shims into `UV_TOOL_BIN_DIR` (`~/.local/bin`), saves `uv-receipt.toml`; supports `--from`, `--with`/`-w`, `--force`. |
| `uv tool list` | **Implemented** | Lists installed tools and their entrypoints (`--show-paths`, `--show-python`). |
| `uv tool uninstall` | **Implemented** | Removes tool environments and their shims (`<NAME>...` or `--all`). |
| `uv tool dir` | **Implemented** | Prints persistent tools directory (or `--bin` executable shim directory). |
| `uv tool upgrade` | **Implemented** | Upgrades installed tool(s) (`<NAME>...` or `--all`, `--reinstall`/`--force`), updating venv, wrappers, shims, and `uv-receipt.toml`. |
| `uv tool audit` | **Implemented** | Audits installed tool environments against OSV vulnerability advisories (`<TOOL>...` or `--all`, `--format`/`--output-format`, `-o/--output-file`, `--ignore`, `--ignore-until-fixed`, `--service-url`, `--offline` exits `2`). |
| `uv tool update-shell` | **Implemented** | Idempotently adds `UV_TOOL_BIN_DIR` (`~/.local/bin`) to shell rc (`~/.bashrc`, `~/.zshrc`, or `~/.profile`). |
| `uvx` (alias binary) | **Implemented** | Invoking the compiled binary as `uvx` (copy or POSIX symlink, detected via `argv[0]`) dispatches directly to `uv tool run`. |

### Cache Management (`uv cache`)

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv cache dir` | **Implemented** | Prints resolved cache directory (`--cache-dir` / `UV_CACHE_DIR` / `XDG_CACHE_HOME/uv` / `~/.cache/uv`). |
| `uv cache size` | **Implemented** | Recursive cache size as raw byte integer by default (matching `uv 0.13.6`), or human-readable (`72.0KiB`) with `-H`/`--human` or `--output-format human`. |
| `uv cache clean` | **Implemented** | Clears full cache or targeted normalized package entries (`uv cache clean <pkg>...`), with `--dry-run` and removed file/byte counts. |
| `uv cache prune` | **Implemented** | Prunes downloaded `wheels`/`sdists` via `uv.cache.Cache.prune` while keeping index metadata, with `--dry-run` and summary counts. |

### Self, Auth, Workspaces, Help, and Completions

| `uv` Command | Status | Notes / Scope |
| --- | --- | --- |
| `uv self version` | **Implemented** | Supports default text, `--short`, and `--output-format json`. |
| `uv self update` | **Implemented** | Checks GitHub Releases for newer `uv-blood` versions, supports `--dry-run`, `--force`, `--token`/`-t`, `UV_SELF_UPDATE_URL`, downloads archive, verifies `SHA256SUMS.txt`, and atomically replaces the executable. |
| `uv auth` (`login`, `logout`, `token`, `dir`) | **Implemented** | Manages `~/.config/uv/credentials.toml` (`login`, `logout`, `token`, `dir`, `-t/-u/-p`; missing-token/usage errors exit `2`, `src/cmd_auth.blood`). |
| `uv workspace` (`metadata`, `dir`, `list`) | **Implemented** | Discovers `[tool.uv.workspace]` members (`metadata`, `dir`, `list`, `src/cmd_workspace.blood`). |
| `uv help` / `-h` / `--help` | **Implemented** | Root and per-command help to stdout (`exit 0`). |
| `uv -V` / `--version` | **Implemented** | Prints `uv 0.13.6 (x86_64-unknown-linux-gnu)` (`exit 0`). |
| `uv generate-shell-completion` | **Implemented** | Emits completion scripts for `bash`, `zsh`, `fish`, `powershell`, `elvish`, `nushell`. |

---

## 3. Global Flags & Environment Variables

| Flag | Env Var | Status | Notes |
| --- | --- | --- | --- |
| `--cache-dir <DIR>` | `UV_CACHE_DIR` | **Implemented** | Wired in `uv.settings` + `uv.cmd.Context`; falls back to `XDG_CACHE_HOME/uv` then `~/.cache/uv`. |
| `-n`, `--no-cache` | `UV_NO_CACHE` | **Implemented** | Isolates invocation to an ephemeral temp cache directory that is cleaned up before and after execution so the persistent cache is neither read nor written. |
| `--offline` | `UV_OFFLINE` | **Implemented** | Enforced by `uv.index`, `uv.resolver`, `project`, `pip`, and `tool`. |
| `-q`, `--quiet` | — | **Implemented** | Suppresses `Context.status`, `Context.warn`, and `Context.trace` stderr messages. |
| `-v`, `--verbose` | — | **Implemented** | Emits diagnostic `verbose:` trace lines to stderr (command, cwd, index URL, cache dir, offline/no-cache state). |
| `--project <DIR>` | `UV_PROJECT` | **Implemented** | Overrides project discovery starting directory. |
| `--directory <DIR>` | `UV_WORKING_DIR` | **Implemented** | Overrides working directory for command path resolution and child `uv run` cwd. |
| `-p`, `--python <SPEC>` | `UV_PYTHON` | **Implemented** | Passed to `uv.venv.find_python` across `init`, `venv`, `lock`, `sync`, `run`, `pip`, `python`, `tool`. |
| `--frozen` | `UV_FROZEN` | **Implemented** | Disallows re-locking in `add`, `remove`, `sync`, `export`. |
| `--no-config` | `UV_NO_CONFIG` | **Implemented** | Disables `uv.toml` and `[tool.uv]` config file discovery. |
| `--config-file <PATH>` | `UV_CONFIG_FILE` | **Implemented** | Loads explicit `uv.toml` config file (`CLI > env > config > defaults`). |
| `-i`, `--index-url` / `--default-index` / `--extra-index-url` / `--index` | `UV_INDEX_URL` / `UV_DEFAULT_INDEX` | **Implemented** | Wired into `uv.cmd.Context` + `uv.config` (`[[index]]`) and resolved across primary + extra indexes in `uv.resolver`. |
| `-f`, `--find-links` / `--no-index` | `UV_FIND_LINKS` / `UV_NO_INDEX` | **Implemented** | Scans local wheel/sdist directories (and `file://` URLs) via `uv.find_links` and merges with or replaces remote indexes in `uv.resolver`. |
| `--color <CHOICE>` / `--no-color` | `NO_COLOR` | **Implemented** | Controls ANSI styling for `error:` / `warning:` diagnostics (`always`, `never`, `auto` respecting `NO_COLOR`). |
| `--no-progress` | `UV_NO_PROGRESS` | **Partial** | Parsed into `GlobalOptions.no_progress` (no animated progress bars emitted). |
| `--system-certs` / `--native-tls` | `UV_SYSTEM_CERTS` | **Implemented** | Accepted globally; Blood's `http.Client.Live` loads platform native TLS trust roots via `std.sys.TlsRoots` by default. |
| `--allow-insecure-host <HOST>` | `UV_INSECURE_HOST` | **Partial** | Switches HTTP client reactor to permit cleartext `http://` and private/loopback IP addresses (e.g. local mirrors); HTTPS TLS certificate validation remains enforced by Blood's `pkg/http`. |
| `--managed-python` / `--no-managed-python` / `--no-python-downloads` | `UV_MANAGED_PYTHON` / `UV_NO_MANAGED_PYTHON` / `UV_PYTHON_DOWNLOADS` | **Partial** | Parsed in `uv.cli` (`GlobalOptions`), honored in `uv python`. |

---

## 4. Known Scope Boundaries & Behavioral Differences

1. **Source distribution (PEP 517) builds:** `uv.resolver`, `uv.source_build`, `uv.install`, and `uv.cmd_build` resolve and build sdist-only packages and custom/C-extension projects via isolated PEP 517/518 build environments. Complex C/Rust extension builds depend on host system compilers/headers being available.
2. **Platform support:** `uv.tags` ranks Linux (`x86_64`, `aarch64`, `i686`, `manylinux*`, `musllinux*`), macOS (`arm64`, `x86_64`, `universal2`), and Windows (`win_amd64`, `win32`, `win_arm64`) wheel tags; venv execution and runtime paths target POSIX layouts primarily.
3. **Index & TLS transport:** `uv.index` + `uv.find_links` + `uv.config` support PEP 691 JSON Simple API, PEP 503 HTML fallback, PEP 658 `.metadata` sidecars, local `--find-links` / `file://` directories, `--no-index`, and multi-index `[[index]]`/`--extra-index-url` resolution. `--allow-insecure-host` / `UV_INSECURE_HOST` enables cleartext `http://` and private-IP mirrors, while HTTPS certificate validation remains enforced by Blood's `pkg/http`. Remote HTTP HTML `--find-links` scraping and authenticated private index reads remain out of scope.
4. **Virtual environment creation:** `uv.venv.create_venv` invokes `python -m venv --without-pip` rather than native zero-subprocess venv creation.
5. **Locking extensions:** `[tool.uv.sources]` and multi-platform universal resolution remain partial (`uv.lockfile` parses/renders real `uv 0.13.6` revision 5 lockfiles).
