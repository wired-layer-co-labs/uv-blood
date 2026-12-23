#!/bin/sh
# POSIX installer for uv-blood prebuilt Linux x86_64 releases.
#
# Downloads uv-blood-<version>-linux-x86_64.tar.gz and SHA256SUMS.txt from
# wired-layer-co-labs/uv-blood GitHub Releases, verifies SHA-256 fail-closed,
# inspects the archive, and installs `uv` and `uvx` into ~/.local/bin (or
# PREFIX/bin, BIN_DIR, --prefix, or --bin-dir).
set -eu

say() { printf '%s\n' "$*"; }
err() { printf 'uv-blood-install: %s\n' "$*" >&2; }
die() { err "$*"; exit 1; }

usage() {
  cat <<'EOF'
usage: install.sh [options] [VERSION]

Install uv-blood (Linux x86_64) from a GitHub Release.

  VERSION             Version to install, with or without leading "v"
                      (default: VERSION env, or "latest")
  --version VERSION   Same as the VERSION argument
  --prefix DIR        Install to DIR/bin (default: PREFIX env, or ~/.local)
  --bin-dir DIR       Install directly into DIR (overrides PREFIX and ~/.local/bin)
  --dry-run           Print resolved release URLs and target directory; download nothing
  -h, --help          Show this help

Environment:
  VERSION             Version to install (default: latest)
  PREFIX              Installation prefix; bin directory is PREFIX/bin
  BIN_DIR             Installation bin directory (overrides PREFIX)

Supported platform: Linux x86_64. Linux arm64 and other platforms do not have
prebuilt release archives yet.
EOF
}

is_version() {
  case "$1" in
    "" | *[!0-9A-Za-z.+-]* | .* | *. | *..*) return 1 ;;
    [0-9]*) return 0 ;;
    *) return 1 ;;
  esac
}

detect_platform() {
  os=$(uname -s 2>/dev/null || true)
  arch=$(uname -m 2>/dev/null || true)
  case "$os-$arch" in
    Linux-x86_64)
      printf '%s\n' "linux-x86_64"
      ;;
    Linux-aarch64 | Linux-arm64)
      die "Linux arm64 is not supported yet: no prebuilt uv-blood archive is published for Linux arm64 (only Linux x86_64)"
      ;;
    *)
      die "unsupported platform: ${os:-unknown} ${arch:-unknown} (only Linux x86_64 is supported)"
      ;;
  esac
}

curl_fetch() {
  curl -q --proto '=https' --tlsv1.2 --max-redirs 5 "$@"
}

parse_release_tag_url() {
  url=${1%%[?#]*}
  case "$url" in
    https://github.com/*/releases/tag/*)
      cand=${url##*/releases/tag/}
      case "$cand" in
        "" | */*) return 1 ;;
        *) printf '%s\n' "$cand" ;;
      esac
      ;;
    *) return 1 ;;
  esac
}

parse_release_tag_json() {
  printf '%s\n' "$1" | tr '\r\n' '  ' | awk '
    {
      if (match($0, /(^|[{, \t])"tag_name"[ \t]*:[ \t]*"[^"]+"/)) {
        m = substr($0, RSTART, RLENGTH)
        sub(/^.*"tag_name"[ \t]*:[ \t]*"/, "", m)
        sub(/"$/, "", m)
        print m
        exit
      }
    }
  '
}

resolve_latest_version() {
  repo=$1
  tag=""
  if command -v curl >/dev/null 2>&1; then
    latest_url="https://github.com/$repo/releases/latest"
    eff_url=$(curl_fetch -fsSLI --connect-timeout 30 --max-time 60 -o /dev/null -w '%{url_effective}' -- "$latest_url" 2>/dev/null || true)
    if [ -n "$eff_url" ]; then
      tag=$(parse_release_tag_url "$eff_url" || true)
    fi
    if [ -z "$tag" ]; then
      api_url="https://api.github.com/repos/$repo/releases/latest"
      body=$(curl_fetch -fsSL --connect-timeout 30 --max-time 60 -- "$api_url" 2>/dev/null || true)
      if [ -n "$body" ]; then
        tag=$(parse_release_tag_json "$body" || true)
      fi
    fi
  fi
  if [ -z "$tag" ] && command -v gh >/dev/null 2>&1; then
    tag=$(gh release view -R "$repo" --json tagName --jq '.tagName' 2>/dev/null || true)
  fi
  if [ -z "$tag" ]; then
    die "could not resolve latest release for $repo (pass VERSION=X.Y.Z or --version X.Y.Z)"
  fi
  printf '%s\n' "${tag#v}"
}

download_asset() {
  repo=$1
  tag=$2
  file=$3
  dest_dir=$4
  dest="$dest_dir/$file"
  url="https://github.com/$repo/releases/download/$tag/$file"
  if command -v curl >/dev/null 2>&1; then
    if curl_fetch -fsSL --connect-timeout 30 --max-time 600 --retry 3 --retry-delay 2 -o "$dest" -- "$url"; then
      return 0
    fi
    rm -f "$dest"
  fi
  if command -v gh >/dev/null 2>&1; then
    if gh release download "$tag" -R "$repo" -p "$file" --dir "$dest_dir" --clobber >/dev/null 2>&1; then
      if [ -f "$dest" ]; then
        return 0
      fi
    fi
  fi
  die "could not download $file from release $tag of $repo"
}

sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print tolower($1)}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | awk '{print tolower($1)}'
  else
    die "neither sha256sum nor shasum is available on PATH"
  fi
}

parse_sha256sums() {
  sums_file=$1
  want_name=$2
  found=""
  while IFS= read -r raw_line || [ -n "$raw_line" ]; do
    line=$(printf '%s' "$raw_line" | tr -d '\r')
    case "$line" in
      "") continue ;;
    esac
    digest=$(printf '%s' "$line" | cut -c1-64)
    sep=$(printf '%s' "$line" | cut -c65-66)
    name=$(printf '%s' "$line" | cut -c67-)
    [ "${#digest}" -eq 64 ] || die "malformed SHA256SUMS.txt line"
    case "$digest" in
      *[!0-9a-fA-F]*) die "malformed SHA256SUMS.txt digest" ;;
    esac
    case "$sep" in
      "  " | " *") ;;
      *) die "malformed SHA256SUMS.txt separator" ;;
    esac
    case "$name" in
      ./*) name=${name#./} ;;
    esac
    [ "$name" = "$want_name" ] || continue
    lower=$(printf '%s' "$digest" | tr 'A-F' 'a-f')
    if [ -z "$found" ]; then
      found=$lower
    elif [ "$found" != "$lower" ]; then
      die "conflicting SHA-256 entries for $want_name in SHA256SUMS.txt"
    fi
  done < "$sums_file"
  [ -n "$found" ] || die "SHA256SUMS.txt has no entry for $want_name"
  printf '%s\n' "$found"
}

check_archive_safe() {
  archive_file=$1
  list_tmp=$2
  verb_tmp=$3
  tar -tzf "$archive_file" > "$verb_tmp" 2>/dev/null || die "failed to inspect archive: $archive_file"
  sed 's|\\|/|g' < "$verb_tmp" > "$list_tmp"
  while IFS= read -r member || [ -n "$member" ]; do
    case "$member" in
      "") continue ;;
      /*) die "archive contains unsafe absolute path: $member" ;;
      [A-Za-z]:*) die "archive contains unsafe drive-qualified path: $member" ;;
    esac
    case "/$member/" in
      */../*) die "archive contains unsafe parent traversal path: $member" ;;
    esac
  done < "$list_tmp"
  tar -tvzf "$archive_file" > "$verb_tmp" 2>/dev/null || die "failed to inspect archive entry types: $archive_file"
  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in
      "") continue ;;
      -* | d*) ;;
      *) die "archive contains unsafe non-regular entry (only files and directories are permitted): $line" ;;
    esac
  done < "$verb_tmp"
}

main() {
  version="${VERSION:-latest}"
  prefix="${PREFIX:-}"
  bin_dir="${BIN_DIR:-}"
  dry_run=0
  repo="${UV_BLOOD_REPO:-wired-layer-co-labs/uv-blood}"

  while [ $# -gt 0 ]; do
    case "$1" in
      --version) [ $# -ge 2 ] || die "--version requires a value"; version=$2; shift 2 ;;
      --prefix) [ $# -ge 2 ] || die "--prefix requires a value"; prefix=$2; shift 2 ;;
      --bin-dir) [ $# -ge 2 ] || die "--bin-dir requires a value"; bin_dir=$2; shift 2 ;;
      --dry-run) dry_run=1; shift ;;
      -h | --help) usage; exit 0 ;;
      --) shift; break ;;
      -*) die "unknown option: $1 (run with --help)" ;;
      *)
        [ "$version" = "latest" ] || [ "$version" = "${VERSION:-latest}" ] || die "version specified twice"
        [ $# -eq 1 ] || die "unexpected argument: $2 (run with --help)"
        version=$1
        shift
        ;;
    esac
  done

  if [ -z "$bin_dir" ]; then
    if [ -n "$prefix" ]; then
      bin_dir="$prefix/bin"
    else
      [ -n "${HOME:-}" ] || die "HOME is unset; pass --prefix DIR or --bin-dir DIR"
      bin_dir="$HOME/.local/bin"
    fi
  fi
  case "$bin_dir" in
    "") die "install directory must not be empty" ;;
    /*) ;;
    *) bin_dir="$(pwd)/$bin_dir" ;;
  esac
  case "$bin_dir" in
    /) die "refusing to install into /" ;;
  esac
  [ ! -L "$bin_dir" ] || die "install directory must not be a symlink: $bin_dir"

  platform=$(detect_platform)
  [ "$platform" = "linux-x86_64" ] || die "unsupported platform: $platform"

  if [ "$version" = "latest" ]; then
    version=$(resolve_latest_version "$repo")
  fi
  version=${version#v}
  is_version "$version" || die "invalid version '$version': expected X.Y.Z (for example 0.13.6)"
  tag="v$version"
  archive="uv-blood-${version}-linux-x86_64.tar.gz"
  base_url="https://github.com/$repo/releases/download/$tag"

  if [ "$dry_run" -eq 1 ]; then
    say "uv-blood install (dry run)"
    say "  platform:  $platform"
    say "  version:   $version"
    say "  tag:       $tag"
    say "  archive:   $archive"
    say "  url:       $base_url/$archive"
    say "  checksums: $base_url/SHA256SUMS.txt"
    say "  bin dir:   $bin_dir"
    say "  binaries:  uv, uvx"
    exit 0
  fi

  tmp_dir=""
  tmp_uv=""
  tmp_uvx=""
  cleanup() {
    rc=$?
    [ -n "${tmp_uv:-}" ] && rm -f "$tmp_uv" 2>/dev/null || :
    [ -n "${tmp_uvx:-}" ] && rm -f "$tmp_uvx" 2>/dev/null || :
    if [ -n "${tmp_dir:-}" ] && [ -d "$tmp_dir" ] && [ ! -L "$tmp_dir" ]; then
      rm -rf "$tmp_dir" 2>/dev/null || :
    fi
    return "$rc"
  }
  trap cleanup 0
  trap 'exit 130' INT
  trap 'exit 143' TERM

  tmp_dir=$(mktemp -d "${TMPDIR:-/tmp}/uv-blood-install.XXXXXX") || die "failed to create temporary directory"

  say "Downloading uv-blood $version ($platform)..."
  download_asset "$repo" "$tag" "SHA256SUMS.txt" "$tmp_dir"
  download_asset "$repo" "$tag" "$archive" "$tmp_dir"
  archive_path="$tmp_dir/$archive"
  sums_path="$tmp_dir/SHA256SUMS.txt"

  expected=$(parse_sha256sums "$sums_path" "$archive")
  actual=$(sha256_of "$archive_path")
  [ "$actual" = "$expected" ] || die "SHA-256 mismatch for $archive (got $actual, expected $expected)"

  check_archive_safe "$archive_path" "$tmp_dir/members.list" "$tmp_dir/members.verbose"

  mkdir -p "$tmp_dir/extract"
  tar -xzf "$archive_path" -C "$tmp_dir/extract" || die "failed to extract $archive"
  [ -f "$tmp_dir/extract/uv" ] && [ ! -L "$tmp_dir/extract/uv" ] || die "$archive did not contain a regular uv executable"
  [ -f "$tmp_dir/extract/uvx" ] && [ ! -L "$tmp_dir/extract/uvx" ] || die "$archive did not contain a regular uvx executable"
  chmod 0755 "$tmp_dir/extract/uv" "$tmp_dir/extract/uvx"

  smoke_version=$("$tmp_dir/extract/uv" --version 2>&1) || die "downloaded uv failed to run --version: $smoke_version"
  case "$smoke_version" in
    "uv $version"*) ;;
    *) die "downloaded uv reported unexpected version: $smoke_version" ;;
  esac

  mkdir -p "$bin_dir" || die "failed to create install directory: $bin_dir"
  [ ! -d "$bin_dir/uv" ] || die "refusing to overwrite directory $bin_dir/uv"
  [ ! -d "$bin_dir/uvx" ] || die "refusing to overwrite directory $bin_dir/uvx"
  tmp_uv="$bin_dir/.uv.new.$$"
  tmp_uvx="$bin_dir/.uvx.new.$$"
  cp "$tmp_dir/extract/uv" "$tmp_uv" || die "failed to copy uv into $bin_dir"
  cp "$tmp_dir/extract/uvx" "$tmp_uvx" || die "failed to copy uvx into $bin_dir"
  chmod 0755 "$tmp_uv" "$tmp_uvx"
  mv -f "$tmp_uv" "$bin_dir/uv" || die "failed to install $bin_dir/uv"
  tmp_uv=""
  mv -f "$tmp_uvx" "$bin_dir/uvx" || die "failed to install $bin_dir/uvx"
  tmp_uvx=""

  say "Installed uv-blood $version to $bin_dir (uv, uvx)"
  "$bin_dir/uv" --version
  case ":${PATH:-}:" in
    *":$bin_dir:"*) ;;
    *)
      say ""
      say "Add uv-blood to your PATH:"
      say "  export PATH=\"$bin_dir:\$PATH\""
      ;;
  esac
}

main "$@"
