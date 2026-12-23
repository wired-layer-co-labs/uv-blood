#!/bin/sh
# Print the CHANGELOG.md section for a version or tag.
#
# Usage: tools/release-notes.sh CHANGELOG.md v0.13.6
#        tools/release-notes.sh CHANGELOG.md 0.13.6
set -eu

usage() {
  printf 'usage: %s CHANGELOG.md VERSION_OR_TAG\n' "$0" >&2
  exit 2
}

[ $# -eq 2 ] || usage
file=$1
version=${2#v}

case "$version" in
  "" | *[!0-9A-Za-z.+-]*) printf 'release-notes: invalid version: %s\n' "$2" >&2; exit 2 ;;
esac

if [ ! -f "$file" ]; then
  printf 'release-notes: changelog not found: %s\n' "$file" >&2
  exit 1
fi

awk -v ver="$version" '
  function header_matches(line, v,   s, idx, rest) {
    if (substr(line, 1, 3) != "## ") return 0
    s = substr(line, 4)
    if (substr(s, 1, 1) != "[") return 0
    s = substr(s, 2)
    idx = index(s, "]")
    if (idx == 0) return 0
    if (substr(s, 1, idx - 1) != v) return 0
    rest = substr(s, idx + 1)
    return rest == "" || substr(rest, 1, 1) == " " || substr(rest, 1, 1) == "\t" || substr(rest, 1, 1) == "-"
  }
  BEGIN { found = 0; n = 0 }
  /^## / {
    if (found) exit 0
    if (header_matches($0, ver)) {
      found = 1
      next
    }
    next
  }
  found && /^\[[^]]+\]:[[:space:]]/ { exit 0 }
  found {
    if (n == 0 && $0 ~ /^[[:space:]]*$/) next
    lines[++n] = $0
  }
  END {
    if (!found) exit 1
    while (n > 0 && lines[n] ~ /^[[:space:]]*$/) n--
    for (i = 1; i <= n; i++) print lines[i]
  }
' "$file" || {
  printf 'release-notes: no section for %s in %s\n' "$version" "$file" >&2
  exit 1
}
