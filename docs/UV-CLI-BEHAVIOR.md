# uv 0.13.6 CLI Behavior Reference

Observed against `/home/luis/.local/bin/uv` (`uv 0.13.6 (x86_64-unknown-linux-gnu)`) in throwaway directories under `~/.cache/build-tmp/uv-probe`.

## Conventions & Exit Codes

- **Streams:** Data/machine output goes to `stdout`; status/progress/warnings/errors go to `stderr` (e.g., `Using CPython ...`, `Resolved N package(s) in ...`, `Using Python ... environment at: ...`, `Initialized project ...`).
- **Exit codes:**
  - `0`: success (including `uv pip uninstall` when a package is not installed, and `uv --help` / `uv help <cmd>`).
  - `1`: operational/lookup failure (e.g., `uv pip show <missing>` prints `warning: Package(s) not found for: <name>` to stderr and exits `1`).
  - `2`: CLI usage error (`error: unexpected argument '--bogus-flag' found`) **and** missing project (`error: No \`pyproject.toml\` found in current directory or any parent directory` across `lock`, `sync`, `add`, `remove`, `version`, `tree`, `export`).

---

## Root (`uv`)

- **Usage:** `uv [OPTIONS] <COMMAND>`
- **Subcommands:** `auth`, `run`, `init`, `add`, `remove`, `version`, `sync`, `lock`, `export`, `tree`, `format`, `check`, `audit`, `tool`, `python`, `pip`, `venv`, `build`, `publish`, `workspace`, `cache`, `self`, `help` (plus hidden `generate-shell-completion`).
- **Key global flags to support in `uv-blood`:**
  - `-q, --quiet`, `-v, --verbose`, `--color <auto|always|never>`, `--no-progress`
  - `-n, --no-cache` (`UV_NO_CACHE`), `--cache-dir <DIR>` (`UV_CACHE_DIR`), `--offline` (`UV_OFFLINE`)
  - `--directory <DIR>` (`UV_WORKING_DIR`), `--project <DIR>` (`UV_PROJECT`), `--config-file <FILE>` (`UV_CONFIG_FILE`), `--no-config` (`UV_NO_CONFIG`)
  - `-h, --help`, `-V, --version`
- **`uv --version` stdout (exit 0):**
  ```text
  uv 0.13.6 (x86_64-unknown-linux-gnu)
  ```
- **`uv --bogus-flag` stderr (exit 2):**
  ```text
  error: unexpected argument '--bogus-flag' found

  Usage: uv [OPTIONS] <COMMAND>

  For more information, try '--help'.
  ```

---

## Project Commands

### `uv init`
- **Usage:** `uv init [OPTIONS] [PATH]`
- **Key flags:** `--name <NAME>`, `--bare`, `--app`, `--lib`, `--package` / `--no-package`, `--script`, `--description <TEXT>`, `--vcs <git|none>`, `--no-readme`, `--no-pin-python`, `-p, --python <PYTHON>`.
- **Default files created (`uv init proj --vcs none`):** `pyproject.toml`, `.python-version` (e.g. `3.12\n`), `README.md` (empty), `src/<pkg>/__init__.py`. With `--bare`: only `pyproject.toml`.
- **stderr (stdout empty, exit 0):**
  ```text
  Initialized project `proj` at `/path/to/proj`
  ```
- **Generated `pyproject.toml` snippet:**
  ```toml
  [project]
  name = "proj"
  version = "0.1.0"
  description = "Add your description here"
  readme = "README.md"
  requires-python = ">=3.12"
  dependencies = []

  [project.scripts]
  proj = "proj:main"

  [build-system]
  requires = ["uv_build>=0.13.6,<0.14.0"]
  build-backend = "uv_build"
  ```

### `uv venv`
- **Usage:** `uv venv [OPTIONS] [PATH]` (default path: `.venv`)
- **Key flags:** `-p, --python <PYTHON>`, `-c, --clear`, `--allow-existing`, `--prompt <PROMPT>`, `--system-site-packages`, `--seed`, `--no-project`.
- **stderr (stdout empty, exit 0):**
  ```text
  Using CPython 3.12.8
  Creating virtual environment at: /path/to/myvenv
  Activate with: source /path/to/myvenv/bin/activate
  ```
- **POSIX layout:** `bin/{python,python3,pythonX.Y,activate,activate.*}`, `lib/pythonX.Y/site-packages/`, `lib64 -> lib`, `pyvenv.cfg`, `.gitignore`, `CACHEDIR.TAG`.
- **`pyvenv.cfg`:**
  ```ini
  home = /path/to/python/bin
  implementation = CPython
  uv = 0.13.6
  version_info = 3.12.8
  include-system-site-packages = false
  ```

### `uv version`
- **Usage:** `uv version [OPTIONS] [VALUE]`
- **Key flags:** `--bump <major|minor|patch|stable|alpha|beta|rc|post|dev>`, `--short`, `--dry-run`, `--output-format <text|json>`, `--no-sync`, `--locked`, `--frozen`.
- **stdout examples (exit 0):**
  - `uv version`: `proj 0.1.0`
  - `uv version --short`: `0.1.0`
  - `uv version --bump minor`: `proj 0.1.0 => 0.2.0`
  - `uv version --output-format json`:
    ```json
    {
      "package_name": "app",
      "version": "0.1.0",
      "commit_info": null
    }
    ```
- **Missing project stderr (exit 2):**
  ```text
  error: No `pyproject.toml` found in current directory or any parent directory

  hint: If you meant to view uv's version, use `uv self version` instead
  ```

### `uv lock`
- **Usage:** `uv lock [OPTIONS]`
- **Key flags:** `--check`, `--check-exists`, `--dry-run`, `--script <SCRIPT>`, `-i/--index-url`, `--default-index`, `--offline`, `-p/--python`.
- **stderr (stdout empty, exit 0):** `Resolved 1 package in 16ms`
- **`uv.lock` header shape:**
  ```toml
  version = 1
  revision = 5
  requires-python = ">=3.12"

  [[package]]
  name = "proj"
  version = "0.2.0"
  source = { editable = "." }
  ```
  *(Note: `uv-blood` uses `version = 1`, `revision = 3` per `docs/ARCHITECTURE.md`.)*

### `uv sync`
- **Usage:** `uv sync [OPTIONS]`
- **Key flags:** `--extra <EXTRA>`, `--all-extras`, `--no-dev`, `--only-dev`, `--group <GROUP>`, `--all-groups`, `--locked`, `--frozen`, `--active`, `--output-format <text|json>`, `-p/--python`.
- **Missing project:** stderr `error: No \`pyproject.toml\` found in current directory or any parent directory`, exit `2`.

### `uv add`
- **Usage:** `uv add [OPTIONS] <PACKAGES|--requirements <REQUIREMENTS>>`
- **Key flags:** `-r, --requirements <FILE>`, `--dev`, `--optional <EXTRA>`, `--group <GROUP>`, `-m, --marker <MARKER>`, `--editable`, `--raw`, `--no-sync`, `--frozen`.
- **Missing project:** exit `2`.

### `uv remove`
- **Usage:** `uv remove [OPTIONS] <PACKAGES>...`
- **Key flags:** `--dev`, `--optional <EXTRA>`, `--group <GROUP>`, `--no-sync`, `--locked`, `--frozen`, `--package <PKG>`, `--script <FILE>`.
- **Missing project:** exit `2`.

### `uv run`
- **Usage:** `uv run [OPTIONS] [COMMAND]`
- **Key flags:** `-m, --module`, `--with <PKG>`, `--extra <EXTRA>`, `--all-extras`, `--no-dev`, `--group <GROUP>`, `--no-sync`, `--locked`, `--frozen`, `-p/--python`.

### `uv tree`
- **Usage:** `uv tree [OPTIONS]`
- **Key flags:** `-d, --depth <N>` (default `255`), `--format <text|json>`, `--package <PKG>`, `--prune <PKG>`, `--no-dedupe`, `--invert`, `--universal`.
- **stdout (exit 0):**
  ```text
  proj v0.2.0
  ```
  (stderr: `Resolved 1 package in 5ms`)

### `uv export`
- **Usage:** `uv export [OPTIONS]`
- **Key flags:** `--format <requirements.txt|pylock.toml|cyclonedx1.5>`, `-o/--output-file <FILE>`, `--no-hashes`, `--no-header`, `--no-dev`, `--group <GROUP>`, `--extra <EXTRA>`, `--all-extras`, `--frozen`, `--locked`.
- **stdout (exit 0):**
  ```text
  # This file was autogenerated by uv via the following command:
  #    uv export --offline
  -e .
  ```

---

## `uv pip`

- **Usage:** `uv pip [OPTIONS] <COMMAND>`
- **Subcommands:** `compile`, `sync`, `install`, `uninstall`, `freeze`, `list`, `show`, `tree`, `check`.
- All `pip` commands print `Using Python X.Y.Z environment at: <venv>` to **stderr** (unless `-q`).

| Subcommand | Usage | Key Flags |
|---|---|---|
| `pip compile` | `uv pip compile [OPTIONS] <SRC_FILE\|--group <GROUP>>` | `-o/--output-file`, `-c/--constraints`, `--no-deps`, `--extra`, `--all-extras`, `--no-header`, `--no-annotate`, `--format <requirements.txt\|pylock.toml>`, `-p/--python` |
| `pip install` | `uv pip install [OPTIONS] <PACKAGE\|-r <FILE>\|-e <PATH>\|--group <GROUP>>` | `-r/--requirements`, `-e/--editable`, `-c/--constraints`, `--no-deps`, `--system`, `-t/--target`, `--prefix`, `-p/--python`, `--dry-run` |
| `pip sync` | `uv pip sync [OPTIONS] <SRC_FILE>...` | `-c/--constraints`, `--extra`, `--all-extras`, `--group`, `--system`, `-p/--python`, `--dry-run` |
| `pip uninstall` | `uv pip uninstall [OPTIONS] <PACKAGE\|-r <FILE>>` | `-r/--requirements`, `--system`, `-t/--target`, `--prefix`, `-p/--python`, `--dry-run` |
| `pip list` | `uv pip list [OPTIONS]` | `--format <columns\|freeze\|json>` (default `columns`), `-e/--editable`, `--exclude-editable`, `--exclude <PKG>`, `-p/--python` |
| `pip freeze` | `uv pip freeze [OPTIONS]` | `--exclude-editable`, `--exclude <PKG>`, `-p/--python` |
| `pip show` | `uv pip show [OPTIONS] [PACKAGE]...` | `-f/--files`, `-p/--python` |

- **Exact `stdout` examples:**
  - `uv pip list` (columns, exit 0):
    ```text
    Package  Version
    -------- -------
    demo-pkg 1.2.3
    ```
  - `uv pip list --format json` (empty env, exit 0): `[]`
  - `uv pip freeze` / `uv pip list --format freeze` (exit 0):
    ```text
    demo-pkg==1.2.3
    ```
  - `uv pip show demo-pkg` (exit 0):
    ```text
    Name: demo-pkg
    Version: 1.2.3
    Location: /path/to/myvenv/lib/python3.12/site-packages
    Requires: requests
    Required-by:
    ```
  - `uv pip show no-such-pkg`: stderr `warning: Package(s) not found for: no-such-pkg`, exit **`1`**.
  - `uv pip uninstall nonexistent-pkg`: stderr `warning: Skipping nonexistent-pkg as it is not installed` / `warning: No packages to uninstall`, exit **`0`**.

---

## `uv python`

- **Usage:** `uv python [OPTIONS] <COMMAND>`
- **Subcommands:** `list`, `install`, `upgrade`, `find`, `pin`, `dir`, `uninstall`, `update-shell`.
- **Key subcommands & outputs (all stdout, exit 0):**
  - `uv python dir` (`--bin`): `/home/luis/.local/share/uv/python`
  - `uv python find [REQUEST]` (`--no-project`, `--system`, `--show-version`, `--resolve-links`): prints resolved interpreter path, e.g. `/usr/bin/python3.14`
  - `uv python list [REQUEST]` (`--only-installed`, `--only-downloads`, `--all-versions`, `--output-format <text|json>`):
    ```text
    cpython-3.14.10-linux-x86_64-gnu    /usr/bin/python3.14
    cpython-3.14.10-linux-x86_64-gnu    /usr/bin/python3 -> python3.14
    cpython-3.12.8-linux-x86_64-gnu     /home/luis/.local/share/uv/python/cpython-3.12.8-linux-x86_64-gnu/bin/python3.12
    ```
  - `uv python pin [REQUEST]` (`--resolved`, `--no-project`, `--global`, `--rm`):
    - No arg (read): prints `3.12`
    - With arg (write): writes `.python-version` and prints `Pinned \`.python-version\` to \`3.12\``

---

## `uv tool`

- **Usage:** `uv tool [OPTIONS] <COMMAND>`
- **Subcommands:** `run`, `install`, `upgrade`, `list`, `audit`, `uninstall`, `update-shell`, `dir`.
- **Key flags:**
  - `uv tool run [OPTIONS] [COMMAND]`: `--from <PKG>`, `-w/--with <PKG>`, `--isolated`, `-p/--python`
  - `uv tool install [OPTIONS] <PACKAGE>`: `-w/--with <PKG>`, `-e/--editable`, `-p/--python`, `--force`
  - `uv tool list [OPTIONS]`: `--show-paths`, `--show-python`, `--show-with`, `--show-extras`
  - `uv tool uninstall [OPTIONS] <NAME>...`: `--all`
- **`uv tool list` stdout (exit 0):**
  ```text
  pkg-name v1.2.3
  - cli-cmd-1
  - cli-cmd-2
  ```

---

## `uv cache`

- **Usage:** `uv cache [OPTIONS] <COMMAND>`
- **Subcommands:** `clean`, `prune`, `dir`, `size`.
- **Outputs (exit 0):**
  - `uv cache dir`: prints resolved cache directory path to stdout (honors `UV_CACHE_DIR` / `--cache-dir`).
  - `uv cache size` (`-H/--human`, `--output-format <auto|human|machine>`): stdout `72.0KiB` (default/human) or raw byte integer `12288` (`--output-format machine`).
  - `uv cache prune` (`--ci`, `--force`): stderr `Pruning cache at: <dir>` + `No unused entries found` (or removed count/size).
  - `uv cache clean [PACKAGE]...` (`--force`): stderr `Clearing cache at: <dir>` + `Removed 22 files (72.0KiB)`.

---

## `uv self`, `uv help`, and `uv generate-shell-completion`

- **`uv self version` (`--short`, `--output-format <text|json>`):**
  - Default stdout (exit 0): `uv 0.13.6 (x86_64-unknown-linux-gnu)`
  - `--short`: `0.13.6`
  - `--output-format json`:
    ```json
    {
      "package_name": "uv",
      "version": "0.13.6",
      "commit_info": null,
      "target_triple": "x86_64-unknown-linux-gnu"
    }
    ```
- **`uv help [SUBCOMMAND...]` / `--help`:** prints detailed (`uv help`) or concise (`--help`) documentation to stdout and exits `0`.
- **`uv generate-shell-completion <SHELL>`:** `<SHELL>` in `{bash, elvish, fish, nushell, powershell, zsh}`; emits completion script to stdout and exits `0`.
