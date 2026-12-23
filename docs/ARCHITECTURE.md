# uv-blood architecture

A rewrite of uv (Python package/project manager) in Blood. The binary is `uv` (built from `uv.main`).
The goal is behavior-compatible coverage of uv's main workflows: projects (`init`, `add`, `remove`,
`lock`, `sync`, `run`, `tree`, `export`, `version`), `venv`, `pip` interface (`compile`, `install`,
`sync`, `uninstall`, `list`, `freeze`, `show`, `tree`), `python` (`list`, `find`, `pin`, `dir`),
`tool` (`run`, `install`, `list`, `uninstall`), `cache` (`dir`, `clean`, `prune`, `size`), `self version`,
help/completions.

## Layers

```
src/
  common.blood        uv.Error + filesystem/env helpers (shared)
  pep440.blood        PEP 440 versions and version specifiers
  markers.blood       PEP 508 environment markers
  pep508.blood        PEP 508 requirement parsing + name normalization
  tags.blood          wheel/sdist filename parsing, platform tags and ranking
  metadata.blood      core METADATA parsing (wheel METADATA / PKG-INFO)
  cache.blood         uv cache layout, size/clean/prune
  index.blood         PEP 691 simple-index client, downloads, sha256 verification
  project.blood       pyproject.toml discovery, parse, comment-preserving edits
  lockfile.blood      uv.lock model, parse, render
  venv.blood          python discovery + virtual environment creation
  install.blood       wheel extraction into a venv, dist-info scan, uninstall
  resolver.blood      dependency resolution (backtracking) over the index
  settings.blood      CLI/env settings (global flags + UV_* env vars)
  commands/...        command handlers (cmd_*.blood)
  main.blood          entry point + dispatch
```

Tests are sibling files `src/<module>_tests.blood`; end-to-end checks live in `tools/`.

## Shared error type (`src/common.blood`)

```blood
namespace uv
pub struct Error { pub message: str }
pub fn read_text_file(path: str) -> str needs { std.sys.Fs } fails { Error }
pub fn write_text_file(path: str, text: str) needs { std.sys.Fs } fails { Error }   // atomic replace, creates no dirs
pub fn read_bytes_file(path: str) -> Vec<u8> needs { std.sys.Fs } fails { Error }
pub fn write_bytes_file(path: str, move data: Vec<u8>) needs { std.sys.Fs } fails { Error }
pub fn file_exists(path: str) -> bool needs { std.sys.Fs } fails { Error }
pub fn make_dir_all(path: str) needs { std.sys.Fs } fails { Error }
pub fn remove_tree(path: str) needs { std.sys.Fs } fails { Error }
pub fn list_dir_names(path: str) -> Vec<str> needs { std.sys.Fs } fails { Error }
pub fn env_var(name: str) -> Option<str> needs { std.sys.Env }
pub fn home_dir() -> str needs { std.sys.Env } fails { Error }
pub fn current_dir_hint() -> str needs { std.sys.Env }    // $PWD when set, else "."
pub fn is_dir(path: str) -> bool needs { std.sys.Fs } fails { Error }
```

`uv.Error` is the only failure type across modules. Construct with `Error { message: "..." }`.
It derives `Eq, Show`.

## Module contracts

### `pep440.blood` — namespace `uv.pep440`

```blood
pub struct Version { ... }            // PEP 440, affine, Eq + Ord + Show
pub fn Version.parse(text: str) -> Version fails { uv.Error }
pub fn Version.to_str(v: Version) -> str
pub fn Version.is_prerelease(v: Version) -> bool
pub fn Version.is_devrelease(v: Version) -> bool
pub fn Version.is_postrelease(v: Version) -> bool
pub fn Version.without_local(v: Version) -> Version
// std.Ord and std.Eq are implemented; derived std.Show prints canonical form.

pub struct Specifiers { ... }         // comma-separated PEP 440 specifier set
pub fn Specifiers.parse(text: str) -> Specifiers fails { uv.Error }  // "" = matches any release
pub fn Specifiers.contains(specs: Specifiers, v: Version) -> bool
pub fn Specifiers.to_str(specs: Specifiers) -> str
pub fn Specifiers.is_empty(specs: Specifiers) -> bool
pub fn Specifiers.allows_prerelease(specs: Specifiers) -> bool // any specifier names a prerelease
pub fn Specifiers.normalize(text: str) -> str fails { uv.Error } // sorted/clean string like uv
```

Semantics: PEP 440 epoch/release/pre/post/dev/local ordering; operators `==`, `!=`, `<=`, `>=`, `<`, `>`,
`~=`, `===`, wildcard `==1.2.*`; prereleases excluded from `contains` unless the version itself is a
prerelease allowed by an explicit prerelease specifier (callers can force via resolver policy — expose
`Specifiers.contains_with_prereleases(specs, v, allow: bool)` as helper if needed, documented).

### `markers.blood` — namespace `uv.markers`

```blood
pub struct Environment {
    pub python_version: str,               // "3.14"
    pub python_full_version: str,          // "3.14.10"
    pub os_name: str,                      // "posix"
    pub sys_platform: str,                 // "linux"
    pub platform_system: str,              // "Linux"
    pub platform_machine: str,             // "x86_64"
    pub platform_release: str,
    pub platform_version: str,
    pub implementation_name: str,          // "cpython"
    pub implementation_version: str,
    pub platform_python_implementation: str, // "CPython"
}
pub fn linux_x86_64(python_full_version: str) -> Environment
pub fn Environment.for_host(python_full_version: str) -> Environment needs { std.sys.Env }

pub struct Marker { ... }                  // parsed expression AST
pub fn Marker.parse(text: str) -> Marker fails { uv.Error }
pub fn Marker.evaluate(m: Marker, env: Environment, extra: str) -> bool
pub fn Marker.to_str(m: Marker) -> str
```

Grammar: PEP 508 markers — `and`, `or`, parentheses, `== != <= >= < > ~= ===`, `in`, `not in`,
quoted strings, env names, `extra`. Version-like variables (`python_version`, `python_full_version`,
`implementation_version`) compare with PEP 440 when the other side is a version; `in`/`not in` is
substring. Markers with a bare `extra` are false when `extra == ""`; extra names normalized.

### `pep508.blood` — namespace `uv.pep508`

```blood
pub struct Requirement {
    pub name: str,                       // normalized via normalize_name
    pub extras: Vec<str>,                // normalized, deduplicated
    pub specifiers: pep440.Specifiers,   // empty set = any
    pub url: Option<str>,
    pub marker: Option<markers.Marker>,
}
pub fn normalize_name(name: str) -> str       // PEP 503: lower, runs of -_. -> -
pub fn Requirement.parse(text: str) -> Requirement fails { uv.Error }
pub fn Requirement.to_str(r: Requirement) -> str
pub fn Requirement.evaluate(r: Requirement, env: markers.Environment, extra: str) -> bool
pub fn Requirement.applies(r: Requirement, env: markers.Environment, extras: Vec<str>) -> bool
```

`parse` accepts forms like `requests`, `requests>=2.0,<3`, `requests[socks,security]>=2.0; python_version < "3.12"`,
`pkg @ https://.../x.whl ; sys_platform == "linux"`, whitespace around names/operators; rejects names that
don't start with an alphanumeric. `to_str` produces canonical PEP 508 text.
`applies`: no marker -> true; marker true for `extra=""` or any extra in `extras` -> true.

### `tags.blood` — namespace `uv.tags`

```blood
@derive(std.Eq, Copy, std.Show)
pub struct Tag { pub python: str, pub abi: str, pub platform: str }

pub struct WheelFilename {
    pub name: str,                // normalized
    pub version: str,
    pub build: Option<str>,
    pub tags: Vec<Tag>,           // expanded compressed tag sets
}
pub fn parse_wheel_filename(filename: str) -> Option<WheelFilename>
pub fn parse_sdist_filename(filename: str) -> Option<(str, str)>  // (normalized name, version)
pub fn is_wheel_filename(filename: str) -> bool
pub fn is_sdist_filename(filename: str) -> bool

pub fn supported_tags_linux_x86_64(python_major: u64, python_minor: u64) -> Vec<Tag>
pub fn supported_tags_host(python_version: str) -> Vec<Tag> // "3.14.10" or "3.14"; prefers manylinux_2_17 on linux x86_64
pub fn wheel_rank(filename: str, supported: Vec<Tag>) -> Option<u64> // first matching tag index, lower is better
```

Supported tag order for CPython 3.x on linux x86_64: `cp3X-cp3X-manylinux_2_17_x86_64` and compatible
manylinux versions down to `manylinux1`, then `cp3X-cp3X-linux_x86_64`, then abi3 tags from cp3X down to
cp37 (`cp3X-abi3-*`), then py3X/py3/py2.py3 none-any tags. Optional: accept musllinux only if platform
matches; do not accept macos/win wheels.

### `metadata.blood` — namespace `uv.metadata`

```blood
pub struct DistMetadata {
    pub name: str,                     // normalized
    pub version: str,
    pub requires_python: Option<str>,
    pub requires_dist: Vec<str>,       // raw requirement strings from METADATA
    pub provides_extras: Vec<str>,     // normalized
}
pub fn parse_metadata(text: str) -> DistMetadata fails { uv.Error }
pub fn extract_wheel_metadata(wheel_bytes: [u8]) -> DistMetadata fails { uv.Error }  // uses zip
```

`parse_metadata` reads RFC 822-style headers (header folding: lines starting with space/tab continue the
previous header, stop at first blank line), `Name`, `Version`, `Requires-Python`, repeated `Requires-Dist`,
`Provides-Extra`. `extract_wheel_metadata` finds the single `*.dist-info/METADATA` entry in the wheel.

### `cache.blood` — namespace `uv.cache`

```blood
pub struct Cache { pub root: str }
pub fn default_cache_dir() -> str needs { std.sys.Env }          // UV_CACHE_DIR, XDG_CACHE_HOME/uv, ~/.cache/uv
pub fn Cache.open(root: str) -> Cache
pub fn Cache.default() -> Cache needs { std.sys.Env }
pub fn Cache.path(c: Cache, rel: str) -> str                     // join root + rel (creates no dirs)
pub fn Cache.clean(c: Cache) needs { std.sys.Fs } fails { uv.Error }   // remove tree contents
pub fn Cache.prune(c: Cache) needs { std.sys.Fs } fails { uv.Error }   // remove wheels/sdists not needed; simple: clear cache download entries
pub fn Cache.size(c: Cache) needs { std.sys.Fs } fails { uv.Error }    // recursive total bytes (missing dir = 0)
```

### `index.blood` — namespace `uv.index`

```blood
pub struct FileHash { pub algorithm: str, pub value: str }
pub struct FileEntry {
    pub filename: str,
    pub url: str,                      // absolute URL
    pub hashes: Vec<FileHash>,
    pub requires_python: Option<str>,
    pub size: Option<u64>,
    pub yanked: bool,
    pub metadata_url: Option<str>,     // PEP 658 metadata URL when advertised
}
pub struct PackageIndex { pub name: str, pub files: Vec<FileEntry> }
pub fn default_index_url() -> str      // "https://pypi.org/simple"
pub fn fetch_package(index_url: str, name: str, cache_root: str, offline: bool) -> PackageIndex needs { http.Client, std.sys.Fs } fails { uv.Error }
pub fn download_file(entry: FileEntry, cache_root: str, offline: bool) -> str needs { http.Client, std.sys.Fs } fails { uv.Error }
    // returns local cached path; verifies sha256 when a hash is advertised; offline uses cache only
pub fn download_metadata(name: str, version: str, entry: FileEntry, cache_root: str, offline: bool) -> str needs { http.Client, std.sys.Fs } fails { uv.Error }
    // cached path of the PEP 658 .metadata text when metadata_url exists
pub fn sha256_hex(data: [u8]) -> str   // helper (see std.crypto.sha256)
```

Simple API: GET `{index_url}/{normalize_name(name)}/` with `Accept: application/vnd.pypi.simple.v1+json`
(accept both PEP 691 JSON; tolerate an HTML response fallback? optional). Cache the raw JSON under
`{cache_root}/simple/{normalized_name}.json`; when `offline` read that cache file. File URLs may be
relative — resolve against the request URL. Cache downloaded files under `{cache_root}/wheels/{normalized}/{filename}`;
metadata under `{cache_root}/metadata/{normalized}/{version}.metadata`. Use `std.crypto.sha256` (or
`std.hash`) for verification; hex helper is lowercase hex.

### `project.blood` — namespace `uv.project`

```blood
pub struct Project {
    pub root: str,                     // dir containing pyproject.toml
    pub pyproject_path: str,
    pub name: str,
    pub version: str,
    pub description: str,
    pub requires_python: Option<str>,
    pub dependencies: Vec<str>,        // raw PEP 508 strings from [project].dependencies
    pub dev_dependencies: Vec<str>,    // raw strings from [dependency-groups].dev
}
pub fn find_project(start: str) -> Option<Project> needs { std.sys.Fs } fails { uv.Error }
pub fn load_project(root: str) -> Project needs { std.sys.Fs } fails { uv.Error }
pub fn render_pyproject(name: str, folder_name: str, requires_python: str) -> str  // minimal PEP 621 project
pub fn add_dependency_text(text: str, requirement: str) -> str fails { uv.Error }
pub fn remove_dependency_text(text: str, package: str) -> str fails { uv.Error }
pub fn set_version_text(text: str, new_version: str) -> str fails { uv.Error }
pub fn get_version_text(text: str) -> Option<str>   // reads [project].version
pub fn add_dev_dependency_text(text: str, requirement: str) -> str fails { uv.Error }
pub fn remove_dev_dependency_text(text: str, package: str) -> str fails { uv.Error }
```

Use `pkg/toml` (`toml.parse`, `toml.Value.get_*`, `toml.set_value`, `toml.set_string`, `toml.edit`).
`find_project` walks from `start` up to `/` looking for `pyproject.toml` (a directory with no
`pyproject.toml` returns None); `load_project` requires `[project].name` (default version `"0.0.0"`? follow uv:
missing version in manifest dynamic is allowed only with dynamic; for simplicity default `"0.0.0"` when
absent). Preserve comments and layout when editing existing `pyproject.toml`; adding a dependency appends
a properly quoted string to `[project].dependencies` creating the key when missing. Dev deps live in
`[dependency-groups] dev = [...]` (PEP 735). Dependency matching uses `uv.pep508.normalize_name`.

### `lockfile.blood` — namespace `uv.lockfile`

```blood
pub struct LockedFile { pub url: str, pub hash: Option<str>, pub size: Option<u64> }
pub struct LockedPackage {
    pub name: str,                     // normalized
    pub version: str,
    pub source: str,                   // registry URL; empty for the root/virtual project
    pub dependencies: Vec<str>,        // normalized names of resolved deps
    pub sdist: Option<LockedFile>,
    pub wheels: Vec<LockedFile>,
    pub requires_python: Option<str>,
}
pub struct Lockfile {
    pub version: u64,                  // 1
    pub revision: u64,                 // 3
    pub requires_python: Option<str>,  // project-level
    pub packages: Vec<LockedPackage>,  // root project package first when present
}
pub fn parse_lockfile(text: str) -> Lockfile fails { uv.Error }
pub fn render_lockfile(l: Lockfile) -> str
pub fn Lockfile.find(l: Lockfile, name: str) -> Option<u64>   // index by normalized name
pub fn Lockfile.root_package(l: Lockfile) -> Option<u64>      // first package with empty source
```

Render uses uv's TOML shape (`version = 1`, `revision = 3`, `requires-python`, `[[package]]` entries with
`source = { registry = "..." }` or `source = { virtual = "." }`, `dependencies = [{ name = "x" }]`,
`sdist = { url, hash, size }`, `wheels = [{ url, hash, size }]`). Parse tolerates missing optional fields,
`wheels` entries without url/hash/size, and dependency entries with `name`/`extra`/`marker`.

### `venv.blood` — namespace `uv.venv`

```blood
pub struct Venv {
    pub root: str,
    pub python: str,                   // <root>/bin/python
    pub bin_dir: str,                  // <root>/bin
    pub site_packages: str,            // <root>/lib/pythonX.Y/site-packages
    pub python_version: str,           // "3.14.10"
    pub python_major: u64,
    pub python_minor: u64,
}
pub fn default_venv_path(root: str) -> str
pub fn find_python(project_root: str, requested: Option<str>) -> str needs { std.sys.Env, std.sys.Fs, std.sys.Process } fails { uv.Error }
pub fn interpreter_version(python_path: str) -> str needs { std.sys.Process } fails { uv.Error }   // "3.14.10"
pub fn create_venv(root: str, python_path: str) needs { std.sys.Fs, std.sys.Process, std.sys.Env } fails { uv.Error } // python -m venv --without-pip <root>
pub fn open_venv(root: str) -> Venv needs { std.sys.Fs } fails { uv.Error }   // detect existing: pyvenv.cfg + python bin
pub fn detect_venv(root: str) -> Option<Venv> needs { std.sys.Fs }             // existing <root>/.venv
pub fn active_venv() -> Option<Venv> needs { std.sys.Env, std.sys.Fs }         // $VIRTUAL_ENV
pub fn python_version_from_cfg(cfg_text: str) -> Option<(u64, u64, str)>       // helper for tests
```

Python lookup order for `find_python(root, requested)`:
1. `requested` if set: existing path, else if looks like `X.Y` try `pythonX.Y` on `PATH`, else error.
2. `.python-version` in root (first line trimmed) if it is a plain version like `3.12`.
3. `UV_PYTHON` env var.
4. `python3` then `python` on `PATH`.
Running `python -m venv --without-pip` is the canonical venv creator. Read `pyvenv.cfg` (`version = ...`,
`home = ...`) to fill Venv after creation; compute site_packages for POSIX
(`lib/python{major}.{minor}/site-packages`).

### `install.blood` — namespace `uv.install`

```blood
pub struct InstalledDist {
    pub name: str,                     // normalized
    pub version: str,
    pub direct: bool,                  // INSTALLER == uv and REQUESTED present
    pub requires_dist: Vec<str>,       // raw strings (parsed from dist-info/METADATA)
}
pub fn installed_dists(venv: uv.venv.Venv) -> Vec<InstalledDist> needs { std.sys.Fs } fails { uv.Error }
pub fn install_wheel(venv: uv.venv.Venv, wheel_path: str, direct: bool) needs { std.sys.Fs } fails { uv.Error }
pub fn uninstall_dist(venv: uv.venv.Venv, name: str) needs { std.sys.Fs } fails { uv.Error } // no-op when absent
```

Wheel extraction with `zip.Archive` + `Archive.entries`/`bytes`: validate every entry path (reject absolute,
`..`, backslashes; skip directories); write regular files; `.data/purelib/*`, `.data/platlib/*` map to
site-packages, `.data/scripts/*` map to `venv.bin_dir` (rewrite leading `#!python` to `#!{venv.python}`,
make executable via `std.sys.set_file_mode` on an fd opened for write or `std.os` chmod), `.data/headers/*`
to `venv.root/include`, `.data/data/*` to `venv.root`. Write `*.dist-info/INSTALLER` = `uv\n`,
`REQUESTED` when direct, and `RECORD` with relative paths (empty hash/size is fine). `uninstall_dist` removes
paths recorded in the dist-info RECORD (and the dist-info dir); never follow paths outside the venv.

### `resolver.blood` — namespace `uv.resolver`

```blood
pub struct ResolveOptions {
    pub index_url: str,
    pub cache_root: str,
    pub offline: bool,
    pub python_full_version: str,     // "3.14.10"
    pub allow_prereleases: bool,
    pub root_extras: Vec<str>,
}
pub struct ResolvedPackage {
    pub name: str,                     // normalized
    pub version: str,
    pub metadata: uv.metadata.DistMetadata,
    pub dependencies: Vec<str>,        // normalized names of deps active for the chosen extras
    pub files: Vec<uv.index.FileEntry>,// files for this exact version (for lock/install selection); sdist first? keep index order
}
pub struct Resolution {
    pub packages: Vec<ResolvedPackage>,// dependencies before dependents
}
pub fn resolve(requirements: Vec<uv.pep508.Requirement>, opts: ResolveOptions) -> Resolution needs { http.Client, std.sys.Fs } fails { uv.Error }
```

Backtracking resolver:
- Candidate versions for a package = versions from `uv.index.fetch_package` that have a compatible wheel
  (`uv.tags.wheel_rank` != None for supported tags of `python_full_version`), satisfy all current specifier
  constraints, satisfy `requires-python` when known from index files, and pass prerelease policy
  (prereleases only when `allow_prereleases` or a constraint mentions a prerelease; if only prereleases exist, use them).
- Start with highest version; on conflict backtrack (simple recursive DFS with assignments map, decision stack).
- Fetch dist metadata via `uv.metadata` from PEP 658 metadata (`index.download_metadata`) if available else
  download a compatible wheel and extract metadata. Parse `Requires-Dist` into `uv.pep508.Requirement`,
  evaluate markers with `uv.markers.Environment.linux_x86_64(python_full_version)` and the package's selected
  extras (base extra `""`), and add dependency constraints; track extras per package.
- Handle cycles (already assigned packages are reused; extras added later re-expand only new parts).
- Produce deterministic `packages` sorted topologically (deps first) with all index files for the resolved version.
- Error messages name the package and constraint conflict.

### `settings.blood` — namespace `uv.settings`

```blood
pub struct Settings {
    pub cache_dir: str,
    pub offline: bool,
    pub no_cache: bool,
    pub quiet: bool,
    pub verbose: bool,
    pub project: Option<str>,
    pub directory: Option<str>,
    pub python: Option<str>,
    pub frozen: bool,
    pub no_config: bool,
}
pub fn default_settings() -> Settings needs { std.sys.Env }
```
Reads `UV_CACHE_DIR`, `UV_OFFLINE`, `UV_NO_CACHE`, `UV_PROJECT`, `UV_WORKING_DIR`, `UV_PYTHON`, `UV_FROZEN`,
`UV_NO_CONFIG`. Bools accept `1/true/yes/on` (case-insensitive).

### Commands and CLI (second wave)

`main.blood` parses global flags anywhere, dispatches to `src/cmd_*.blood` handlers that take a parsed
`CommandContext` (settings + positional/flag values) and return `u8` exit code / fail `uv.Error`.
Commands print uv-compatible messages to stderr (progress) and stdout (results).
