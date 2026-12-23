# Command Handler Contract (`src/cmd_*.blood`)

This document defines the stable dispatch and calling convention wired in [`src/main.blood`](../src/main.blood) and [`src/cmd.blood`](../src/cmd.blood). Command implementers only edit their own `src/cmd_<group>.blood` (and sibling `src/cmd_<group>_tests.blood`) — no edits to `src/main.blood` or `src/cmd.blood` are needed.

## Shared Context (`namespace uv.cmd`, `src/cmd.blood`)

```blood
pub const UV_VERSION: str = "0.13.6"
pub const UV_TARGET: str = "x86_64-unknown-linux-gnu"

pub struct Context {
    pub settings: uv.settings.Settings, // env defaults + global CLI flags applied
    pub args: uv.cli.ParsedArgs,        // parsed command, subcommand, positionals, options
    pub cwd: str,                       // resolved working directory (--directory / UV_WORKING_DIR / $PWD / ".")
    pub index_url: str,                 // --index-url / --default-index / UV_INDEX_URL / uv.index.default_index_url()
}
```

### Helpers in `uv.cmd`

- `Context.from_parsed(move args: uv.cli.ParsedArgs) -> Context needs { std.sys.Env, std.sys.Fs }`
- `Context.project_start_dir(ctx: Context) -> str` — `--project` (resolved against `cwd`) if set, else `cwd`
- `Context.status(ctx: Context, msg: str) needs { std.sys.Stdio }` — writes `msg` to stderr unless `ctx.settings.quiet`
- `Context.warn(ctx: Context, msg: str) needs { std.sys.Stdio }` — writes `warning: <msg>` to stderr unless `ctx.settings.quiet`
- `write_stdout(text: str) needs { std.sys.Stdio } fails { uv.Error }` — raw stdout write
- `println_out(line: str) needs { std.sys.Stdio } fails { uv.Error }` — stdout line write
- `eprintln_err(line: str) needs { std.sys.Stdio }` — stderr line write
- `fail_usage(msg: str) -> u8 needs { std.sys.Stdio }` — prints `error: <msg>` to stderr, returns `2`
- `fail_missing_project(hint: Option<str>) -> u8 needs { std.sys.Stdio }` — prints standard missing `pyproject.toml` message (+ optional hint) to stderr, returns `2`
- `resolve_path(base: str, rel: str) -> str` — absolute or normalized `join(base, rel)`
- `format_bytes(n: u64) -> str` — human-readable binary units (`B`, `KiB`, `MiB`, `GiB`)
- `exit_code_from_status(exit: std.sys.Exit) -> u8`
- `build_venv_env(venv: uv.venv.Venv) -> Vec<str> needs { std.sys.Env }` — `KEY=VALUE` snapshot with `VIRTUAL_ENV` set and `venv.bin_dir` prepended to `PATH`

## Handler Signatures & Ownership

Every group handler returns a `u8` exit code (`0` = ok, `1` = operational/not-found failure, `2` = CLI usage error or missing project) and fails `uv.Error` (which `main` prints as `error: <message>` to stderr and turns into exit code `1`).

| Module file | Namespace | Entry point called by `main.blood` | Commands handled | Owner |
| --- | --- | --- | --- | --- |
| `src/cmd_project.blood` | `uv.cmd_project` | `pub fn run(ctx: uv.cmd.Context) -> u8 needs { std.sys.Fs, std.sys.Env, std.sys.Process, std.sys.Stdio, http.Client } fails { uv.Error }` | `init`, `add`, `remove`, `version`, `sync`, `lock`, `export`, `tree`, `run` | integrator |
| `src/cmd_venv.blood` | `uv.cmd_venv` | `pub fn run(ctx: uv.cmd.Context) -> u8 needs { std.sys.Fs, std.sys.Env, std.sys.Process, std.sys.Stdio } fails { uv.Error }` | `venv` | integrator |
| `src/cmd_misc.blood` | `uv.cmd_misc` | `run_self`, `run_help`, `run_completion` | `self`, `help`, `generate-shell-completion` | integrator |
| `src/cmd_pip.blood` | `uv.cmd_pip` | `pub fn run(ctx: uv.cmd.Context) -> u8 needs { std.sys.Fs, std.sys.Env, std.sys.Process, std.sys.Stdio, http.Client } fails { uv.Error }` | `pip` (`compile`, `sync`, `install`, `uninstall`, `list`, `freeze`, `show`, `tree`, `check`) | p3 (`luotasss`) |
| `src/cmd_python.blood` | `uv.cmd_python` | `pub fn run(ctx: uv.cmd.Context) -> u8 needs { std.sys.Fs, std.sys.Env, std.sys.Process, std.sys.Stdio } fails { uv.Error }` | `python` (`list`, `find`, `pin`, `dir`, …) | p3 (`luotasss`) |
| `src/cmd_tool.blood` | `uv.cmd_tool` | `pub fn run(ctx: uv.cmd.Context) -> u8 needs { std.sys.Fs, std.sys.Env, std.sys.Process, std.sys.Stdio, http.Client } fails { uv.Error }` | `tool` (`run`, `install`, `list`, `uninstall`, `dir`, …) | p3 (`luotasss`) |
| `src/cmd_cache.blood` | `uv.cmd_cache` | `pub fn run(ctx: uv.cmd.Context) -> u8 needs { std.sys.Fs, std.sys.Env, std.sys.Stdio } fails { uv.Error }` | `cache` (`dir`, `clean`, `prune`, `size`) | p3 (`luotasss`) |

## Dispatch Rules (`src/main.blood`)

1. `main()` runs `provide { http.Client.Host } { uv.dispatch(std.os.args()) }` so tests can call `uv.dispatch(argv)` directly under mock `Env`/`Fs`/`Stdio`/`Process`/`http.Client` layers.
2. Empty argv prints root help to stderr and exits `2` (matching `uv`).
3. `-h`/`--help` anywhere prints `uv.cli.help_text(root, cmd)` to stdout and exits `0`.
4. Top-level `-V`/`--version` (no command) prints `uv <UV_VERSION> (<UV_TARGET>)` to stdout and exits `0`.
5. Unknown flags in `args.unknown` print `error: unexpected argument '<flag>' found` + hint to stderr and exit `2` (except for `uv run` and `uv tool run`, where unknown flags after the target command belong to the child command — `uv run` handles passthrough cleanly).
6. Any uncaught `uv.Error` is printed as `error: <message>` to stderr and exits `1`.
