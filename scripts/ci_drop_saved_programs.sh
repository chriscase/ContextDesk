#!/usr/bin/env sh
# Remove linked workspace test programs from a compiled target tree before CI
# saves it, so the saved Windows and Ubuntu builds hold only what later jobs can
# reuse.
#
# Each cache writer runs `cargo test --workspace --no-run`. That links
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

Removes linked programs (and Windows *.pdb debug files) that belong to
workspace packages from TARGET_DIR/debug. Prints how many were removed.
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

# A linked program is *.exe on Windows. On Linux it is an executable file whose
# name has no extension, which leaves out shared libraries (*.so).
is_program() {
  [ -f "$1" ] || return 1
  case ${1##*/} in
    build-script-* | build_script_*) return 1 ;;
    *.exe) return 0 ;;
    *.*) return 1 ;;
  esac
  [ -x "$1" ]
}

drop_program() {
  rm -f "$1" "${1%.exe}.pdb"
  removed=$((removed + 1))
}

# Git Bash can preserve CRLF from native Windows tools.
PACKAGES=$(cargo metadata --no-deps --format-version 1 --manifest-path "$ROOT/Cargo.toml" |
  jq -r '.packages[].name' | tr -d '\015')
[ -n "$PACKAGES" ] || die "cargo metadata returned no workspace packages"

# Cargo 1.100 and later: debug/build/<package>/<unit>/out/<program>
for package in $PACKAGES; do
  for file in "$PROFILE_DIR/build/$package"/*/out/*; do
    is_program "$file" || continue
    drop_program "$file"
    # The unit directory belongs to this one program, and rustc spells the
    # Windows debug file with underscores where the program name has hyphens.
    rm -f "${file%/*}"/*.pdb
  done
done

# Earlier Cargo links final workspace programs in debug/deps; build scripts
# live under debug/build. Both layouts also link some into debug itself.
for file in "$PROFILE_DIR"/deps/* "$PROFILE_DIR"/*; do
  is_program "$file" || continue
  drop_program "$file"
done

if [ "$removed" -eq 0 ]; then
  # Not an error: the build is complete and usable. It does mean Cargo's
  # layout may have moved and the saved build is about to grow again.
  echo "::warning title=saved build::no workspace programs found under $PROFILE_DIR; the saved build may be much larger than expected"
fi
echo "ci_drop_saved_programs: removed $removed workspace programs from $PROFILE_DIR"
