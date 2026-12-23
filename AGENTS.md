# uv-blood

Rewrite of [uv](https://docs.astral.sh/uv/) (the Python package and project manager) in the Blood language.

## Read first

- Blood language and libraries skill: `/home/luis/dev/blood/skills/blood/SKILL.md`
- Reference cards: `/home/luis/dev/blood/docs/guide/{language,effects,ownership,bytes,testing,style,concurrency,packages,traps}.md`
- Project architecture and module contracts: `docs/ARCHITECTURE.md`
- uv CLI reference: `https://docs.astral.sh/uv/reference/cli/`

## Build and test

```sh
export PATH="$HOME/.blood/bin:$PATH"
blood test src/foo_tests.blood           # inner loop: one test file
blood test -k 'some name' src/foo_tests.blood
blood check src/                        # full package types/lints (finish gate)
blood build uv.main -o bin/uv           # produce the uv binary
```

This is a Blood package: `package.blood` + `src/*.blood` (namespace `uv.*`) + sibling `src/*_tests.blood` test files.
Dependencies fetched from Blood's release packages: `toml`, `zip`, `tar`, `semver`, `regex`, `http`, test dep `verify`.
The fetched package sources live under `~/.cache/blood/pkgs/` — read them when unsure of an API.
Do not edit `package.blood`, `package.lock` or the fetched packages.

## Rules of the road

- Everything is written in Blood. No Python/Rust/Go/JS in `src/`.
- Each module owns its files. Do not edit files owned by another module; report interface changes needed instead.
- All fallible public functions fail `uv.Error` (defined in `src/common.blood`), converting external errors (`std.sys.IoError`, `std.Malformed`, `http.ClientError`, `toml.Error`, `zip.Error`, ...) at the boundary.
- `pub` on exported items/fields, `priv` on hidden ones. No bare new items.
- One statement per line; `//` comments only; no `let mut`; `let` is mutable by default.
- Do not add `unsafe`, C files, or shell/Python code inside `src/`.
- Tests go in `src/<module>_tests.blood` with `namespace uv.<module>_tests`.
- Keep functions pure where possible so they are cheap to test; behavior with side effects takes paths/root dirs as parameters instead of reading globals.
- Never commit or push git; the coordinator commits and pushes continuously.
- Update `docs/ARCHITECTURE.md` only if the coordinator asks; otherwise put API additions in your report.
