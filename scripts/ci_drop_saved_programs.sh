#!/usr/bin/env sh
# Remove linked workspace test programs from a compiled target tree before CI
# saves it, so the saved Windows build holds only what later jobs can reuse.
#
# The Windows cache writer runs `cargo test --workspace --no-run`. That links
# more than 160 programs, and nearly every one contains its own copy of DuckDB.
# The jobs that restore the cache compile one package at a time (`cargo test
# -p`), run clippy, or build examples. Cargo gives those builds different unit
# hashes, so it links its own programs and never opens the saved ones.
#
# This runs after the whole workspace has compiled and linked, so a compile or
# link error still fails the cache writer. A missing program is never an error
# for a later job either: Cargo relinks it from the saved libraries if needed.
#
# Build-script programs and everything belonging to third-party packages stay.
#
# No network, no secrets. Requires: cargo, jq.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)

usage() {
  cat <<'EOF'
Usage:
  sh scripts/ci_drop_saved_programs.sh TARGET_DIR

Removes *.exe and *.pdb files that belong to workspace packages from
TARGET_DIR/debug. Prints how many programs were removed.
EOF
}

die() {
  echo "ci_drop_saved_programs: $*" >&2
  exit 2
}

case ${1-} in
  -h | --help)
    usage
    exit 0
    ;;
  "") die "TARGET_DIR is required" ;;
esac
[ $# -eq 1 ] || die "expected exactly one TARGET_DIR"
PROFILE_DIR=$1/debug
[ -d "$PROFILE_DIR" ] || die "$PROFILE_DIR does not exist"

removed=0

drop_program() {
  exe=$1
  [ -f "$exe" ] || return 0
  case ${exe##*/} in
    build-script-* | build_script_*) return 0 ;;
  esac
  rm -f "$exe" "${exe%.exe}.pdb"
  removed=$((removed + 1))
}

# Git Bash can preserve CRLF from native Windows tools.
PACKAGES=$(cargo metadata --no-deps --format-version 1 --manifest-path "$ROOT/Cargo.toml" |
  jq -r '.packages[].name' | tr -d '\015')
[ -n "$PACKAGES" ] || die "cargo metadata returned no workspace packages"

# Cargo 1.100 and later: debug/build/<package>/<unit>/out/<program>.exe
for package in $PACKAGES; do
  for exe in "$PROFILE_DIR/build/$package"/*/out/*.exe; do
    [ -f "$exe" ] || continue
    before=$removed
    drop_program "$exe"
    # The unit directory belongs to this one program, and rustc spells the
    # debug file with underscores where the program name has hyphens.
    [ "$removed" -eq "$before" ] || rm -f "${exe%/*}"/*.pdb
  done
done

# Earlier Cargo: debug/deps/<program>-<hash>.exe. Only final workspace
# programs are linked there; build scripts live under debug/build.
for exe in "$PROFILE_DIR"/deps/*.exe; do
  drop_program "$exe"
done

# Final programs that Cargo also links into the profile directory itself.
for exe in "$PROFILE_DIR"/*.exe; do
  drop_program "$exe"
done

if [ "$removed" -eq 0 ]; then
  # Not an error: the build is complete and usable. It does mean Cargo's
  # layout may have moved and the saved build is about to grow again.
  echo "::warning title=saved build::no workspace programs found under $PROFILE_DIR; the saved build may be much larger than expected"
fi
echo "ci_drop_saved_programs: removed $removed workspace programs from $PROFILE_DIR"
