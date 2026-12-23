# Releasing uv-blood

`uv-blood` ships one prebuilt Linux `x86_64` archive per release from a Git tag.
Continuous integration and publishing are split between two GitHub Actions workflows:

- [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) — checks, tests, and builds
  `bin/uv` on pushes to `main`, pull requests, and manual dispatches.
- [`.github/workflows/release.yml`](../.github/workflows/release.yml) — validates the
  version, re-runs checks/tests, builds the release binary, creates the archive and
  `SHA256SUMS.txt`, and publishes a GitHub Release.

## Versioning

`uv-blood` uses [Semantic Versioning](https://semver.org/) and keeps its version aligned
with the upstream `uv` CLI version it targets:

- `src/cmd.blood`: `pub const UV_VERSION: str = "0.13.6"`
- `package.blood`: `version: "0.13.6"`

Both values must match each other and the release tag (`v0.13.6`, without the leading `v`
being the version string). The release workflow fails before building if `package.blood`,
`UV_VERSION`, and the tag disagree. The first public release is `v0.13.6`.

When updating the version, change both files in the same commit. `uv --version`,
`uv self version`, and `package.blood` should always report the same version.

## Changelog rules

[`CHANGELOG.md`](../CHANGELOG.md) follows [Keep a Changelog](https://keepachangelog.com/):

- Keep an `## [Unreleased]` section at the top for ongoing work.
- For a release, add `## [X.Y.Z] - YYYY-MM-DD` with `### Added`, `### Changed`,
  `### Fixed`, `### Removed`, or `### Security` subsections as needed.
- Keep entries factual and tied to implemented, verified behavior in the repository.
- Update the comparison links at the bottom of the changelog.
- Release notes are extracted automatically from the matching changelog section by
  [`tools/release-notes.sh`](../tools/release-notes.sh):
  `tools/release-notes.sh CHANGELOG.md v0.13.6`.

## CI workflow

`ci.yml` runs on pushes to `main`, all pull requests, and `workflow_dispatch` with
read-only repository permissions and cancels superseded runs on the same ref. It:

1. Checks out the repository and caches `~/.blood` and `~/.cache/blood/pkgs`, keyed on
   the Blood version (`0.0.20`) and `hashFiles('package.lock')`.
2. Installs Blood `0.0.20` from `anomalyco/blood` using its release installer and verifies
   `blood --version`.
3. Runs `blood check src/`.
4. Runs `blood test src/*_tests.blood` (the suite uses real `python3`; the tests may
   access PyPI).
5. Builds the release binary with `blood build --release uv.main -o bin/uv`.
6. Smoke-tests `./bin/uv --version` and `./bin/uv --help`, then uploads `bin/uv` as the
   `uv-blood-linux-x86_64` artifact.

## Tagging and releasing

A release is driven by pushing a version tag to the commit on `main`:

```sh
# 1. Ensure main is green in CI and the version/changelog changes are merged.
git checkout main
git pull --ff-only origin main

# 2. Create an annotated tag and push it.
git tag -a v0.13.6 -m "uv-blood 0.13.6"
git push origin v0.13.6

# 3. Watch the release workflow.
gh run list --workflow release.yml --limit 5
gh run watch
```

Alternatively, if you have already pushed the tag, start the workflow manually from
`main`:

```sh
gh workflow run release.yml --ref main -f tag=v0.13.6
gh run watch
```

On `workflow_dispatch`, an empty `tag` input defaults to `v<package.blood version>`.
The workflow checks out that existing tag and refuses to run if it is missing.

The release workflow runs with `contents: write` (needed to create the GitHub Release) and:

1. Resolves the tag, checks out its commit, and validates that the tag version matches
   both `package.blood` and `src/cmd.blood` `UV_VERSION`.
2. Installs Blood `0.0.20` (same cache and installer steps as CI).
3. Runs `blood check src/`, `blood test src/*_tests.blood`, and
   `blood build --release uv.main -o bin/uv`, then smoke-tests the binary.
4. Packages the release archive and `SHA256SUMS.txt`.
5. Extracts that version's notes from `CHANGELOG.md` with
   `tools/release-notes.sh CHANGELOG.md "$TAG"`.
6. Creates the GitHub Release with `gh release create` using `GITHUB_TOKEN` /
   `github.token`. If a release for the tag already exists, it re-uploads the archive and
   `SHA256SUMS.txt` with `--clobber` instead of failing on an existing release.

## Artifacts

Each GitHub Release contains:

- `uv-blood-<VERSION>-linux-x86_64.tar.gz` — flat archive containing:
  - `uv` — the compiled release binary
  - `uvx` — a copy of the binary that dispatches to `uv tool run` via `argv[0]`
  - `README.md`, `CHANGELOG.md`, `docs/UV-COMPAT.md`
- `SHA256SUMS.txt` — SHA-256 digest for the tarball in standard `sha256sum` format.
- Release notes generated from `CHANGELOG.md`.

Prebuilt archives currently target Linux `x86_64` only. Linux arm64 is not published yet;
the installer reports it as unsupported instead of downloading anything else.

## Installing with `install.sh`

[`install.sh`](../install.sh) is a POSIX shell installer that downloads and verifies a
release archive fail-closed:

```sh
curl -fsSLO https://raw.githubusercontent.com/wired-layer-co-labs/uv-blood/main/install.sh
sh install.sh
```

It resolves the latest GitHub Release (or a requested version), downloads the tarball and
`SHA256SUMS.txt` to a temporary directory, validates the checksum file and the archive
members before extracting, runs the extracted binary as a smoke test, and installs `uv`
and `uvx` into `~/.local/bin` (or `PREFIX/bin`, `BIN_DIR`, `--prefix`, or `--bin-dir`).

```sh
sh install.sh --version 0.13.6
sh install.sh --bin-dir "$HOME/bin"
VERSION=0.13.6 PREFIX="$HOME/.local" sh install.sh
sh install.sh --version 0.13.6 --dry-run
```

Installation fails closed on unsupported platforms (including Linux arm64), missing or
malformed checksum entries, SHA-256 mismatches, unsafe archive members, or a binary that
does not report the expected version.

## Manual verification after publishing

```sh
gh release view v0.13.6
gh release download v0.13.6 --pattern 'uv-blood-0.13.6-linux-x86_64.tar.gz'
gh release download v0.13.6 --pattern 'SHA256SUMS.txt'
sha256sum -c SHA256SUMS.txt
sh install.sh --version 0.13.6 --dry-run
```

## Rollback notes

- Prefer publishing a new patch release that reverts the bad change; tags already pushed
  to `origin` should be treated as immutable.
- To fix a bad or incomplete release asset for the same tag, re-run the release workflow
  (or `gh workflow run release.yml -f tag=vX.Y.Z`). It rebuilds from the tag commit and
  uploads the archive and `SHA256SUMS.txt` with `--clobber`.
- If a release must be withdrawn urgently, delete the GitHub Release
  (`gh release delete vX.Y.Z --yes`, leaving the tag intact) and tell users to pin
  `VERSION=X.Y.Z-1`; `install.sh` falls back to the tag-based latest lookup, so also
  verify `https://github.com/wired-layer-co-labs/uv-blood/releases/latest` points to a
  good release. Deleting a tag and re-pushing it is a last resort because it rewrites
  what the tag points to.
- CI and release caches are disposable: bumping `package.lock`, the pinned Blood version,
  or the cache key prefix gives a fresh toolchain/package cache if a cached artifact is
  suspect.
