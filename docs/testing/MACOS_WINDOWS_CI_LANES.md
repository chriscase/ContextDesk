# macOS / Windows rust CI lanes

**Current macOS lane:** A single cold Mac performs one exact workspace warmup,
native preflight and four serialized, separately timed native shards. It
requires the original compiled Rust/DuckDB check before every shard. No cache
or artifact transfers are needed. The original check names remain backed by
same-run native outcomes; the aggregate still independently checks the full
plan. The [cold trial](https://github.com/chriscase/ContextDesk/actions/runs/44216499635)
ran in 76m51s (165/165 units, 4,197 passed, 21 ignored). The 120-minute cap is
a limit, not a guarantee of speed. Windows remains distributed. The historical
measurements below explain the previous tradeoff, not the current macOS wiring.

**Historical status:** on `main` via #910 (four-way shards) and #912 (probe must not
save). This lane preserves macOS/Windows workspace coverage and reduced the
desktop critical path in run
[`32008278389`](https://github.com/chriscase/ContextDesk/actions/runs/32008278389).
It does not change the Ubuntu ruleset or make a release claim.

Post-merge run [`32059232242`](https://github.com/chriscase/ContextDesk/actions/runs/32059232242)
(`#912` on `main`) was a cold write then a warm restore: desktop probes
missed, one warmup per OS compiled DuckDB, and every desktop shard recorded
`cache_state=warm` / `restore=files`. Ubuntu reused `ubuntu-workspace-tests`.

## What the hosted evidence says

The baseline hosted run [`31904068651`](https://github.com/chriscase/ContextDesk/actions/runs/31904068651)
was warm: cache restores took 46s on macOS and 74s on Windows. Its monolithic
workspace test steps were:

| OS | Monolithic job | Workspace test step |
| --- | ---: | ---: |
| macOS | 1691s | 1415s |
| Windows | 2560s | 2085s |

The first complete-coverage 2-way implementation was hosted in run
[`32002319037`](https://github.com/chriscase/ContextDesk/actions/runs/32002319037).
All four desktop shards were warm, complete, and green (57/57 plan units per
OS), but the serialized warmup made the critical path worse:

| OS | Restore-only preflight | Slowest shard | Critical path | Baseline | Result |
| --- | ---: | ---: | ---: | ---: | --- |
| macOS | 712s | 1419s | 2131s | 1691s | regression |
| Windows | 1045s | 2878s | 3923s | 2560s | regression |

That run proves the split is coverage-safe and cache-honest. It does not prove
that 2-way sharding is faster. The current follow-up removes the serialized
cache writer on warm hits and increases the parallel width.

The four-way follow-up is hosted in run
[`32008278389`](https://github.com/chriscase/ContextDesk/actions/runs/32008278389)
and completed with all gates green. Both exact-key probes hit, both conditional
writers were skipped, both preflights restored real files, and every desktop
shard reported `cache: warm`, `in_flight: <none>`, and complete coverage:

| OS | Probe / writer | Preflight | Slowest shard | Critical path from workflow start | Coverage / result |
| --- | --- | ---: | ---: | ---: | --- |
| macOS | hit / skipped | 232s | 1293s status (1349s job) | 1488s | 114/114, 3670 passed, 0 failed, 21 ignored |
| Windows | hit / skipped | 402s | 2016s status (2133s job) | 2163s | 114/114, 3636 passed, 0 failed, 21 ignored |

Against the monolithic baselines, the desktop critical paths improved from
1691s to 1488s on macOS and from 2560s to 2163s on Windows. The unchanged
Ubuntu gate also passed 114/114 units (3670 passed, 0 failed, 21 ignored), and
the complete workflow finished in 2237s. This is hosted lane evidence; it is
not a ruleset promotion or a release certification.

## Inventory and growth

The same deterministic planner used by Ubuntu enumerated 114 test units from
113 Cargo test targets for the hosted runs above. The integrated triage tree
already contains more targets. The planner and its tests intentionally derive
the current inventory instead of pinning that historical count. The
`cd-core/lib` target remains two complementary units (`log_analysis::` and
`--skip log_analysis::`) so no tests are dropped.

Round-robin partition sizes are:

| Width | Units per shard |
| --- | --- |
| 2 | 57 + 57 |
| 3 | 38 + 38 + 38 |
| 4 | 29 + 29 + 28 + 28 |
| 8 | 15 + 15 + 14 × 6 |

The local study and exact-cover checks are:

```bash
sh scripts/ci_macos_windows_lane_study.sh
sh scripts/ci_macos_windows_lane_study.sh --json
sh scripts/tests/ci_macos_windows_lane_study_test.sh
```

## Fast-hit and safe-miss design

Each desktop OS follows this sequence independently. A macOS job never lists
a Windows warmup (or probe) in `needs:`, and Windows never waits on macOS:

1. An exact-key `lookup-only` cache probe runs first. It does not pretend to
   restore files; it only decides whether the shared cache key exists.
2. On a miss, exactly one OS-specific cache-writer job runs
   `cargo test --workspace --no-run` and saves the complete target tree. The
   writer sets `cache-on-failure: false`, so a failed compile or DuckDB
   assert cannot publish a hollow cache. On a hit, that writer is skipped.
3. `rust (macos-latest)` and `rust (windows-latest)` are restore-only
   preflight signals that wait only on their own probe/warmup. They require
   compiled `target/` artifacts including DuckDB, then run fmt, clippy,
   examples, and server smoke tests. They do not replace the workspace suite.
4. Four restore-only shards per OS (`save-if: false`) wait only on that OS's
   probe/warmup. Every shard fails closed unless its downloaded target is
   actually warm, and every shard uploads status and in-flight evidence.
5. `rust tests (macos-latest aggregate)` depends only on the macOS shards;
   `rust tests (windows-latest aggregate)` depends only on the Windows shards.
   Each requires all four shard results and an exact cover of the dynamically
   enumerated inventory. They remain non-required platform signals until
   separately promoted.

The cache status helper recognizes `warmup`, `preflight`, and `shard` roles.
Only a warmup may save; preflight and shards restore and verify. A cache key hit
without restored files is recorded as cold, never as a successful test basis.

## Why four shards

The hosted 2-way run showed that parallelizing only the execution half was not
enough. Local weighted timing predicted that width four would reduce the
largest test-only bucket, and run `32008278389` confirmed a desktop critical-
path improvement while preserving coverage. The hosted evidence records:

- exact-key probe hits and conditional writer skips on the warm path;
- cache state and restored-file evidence for every shard;
- exact 114/114 unit coverage, pass/fail/ignored counts, and no in-flight
  unit at completion;
- comparison with the 1691s macOS and 2560s Windows baselines.

Eight desktop shards are deliberately not used yet. They increase fixed build
and link overhead and risk isolating leftover-heavy `cd-core/lib` slices, the
same timeout class that required Ubuntu's separate tuning.

## DuckDB and cache ownership

Bundled DuckDB is the largest cold-build offender. A desktop cache miss must
therefore have one writer, not four independent cold builds. On a warm hit,
all four shards download the shared target tree in parallel and never race to
save partial state. On a cold miss, shards wait for the one writer and then
restore the completed cache; if the writer fails, the shard/aggregate path
fails closed rather than silently running an untracked cold build.

A restore is `warm` only when `target/debug/deps` has compiled rust artifacts
**and** a real, non-empty DuckDB library (`libduckdb.a` / `duckdb.lib` /
`*duckdb*.rlib`, etc.). An empty `libduckdb-sys-*` directory, a zero-byte
stub, a `CACHEDIR.TAG`, or a registry-only 113MB hit is cold
(`key-hit-without-artifacts` / `key-hit-without-duckdb`). Warmup jobs also
`--assert-dir target` after `cargo test --workspace --no-run`.

Cache-key boundaries:

| Input | Who hashes it | Cross-OS? |
| --- | --- | --- |
| `shared-key` (`ubuntu-workspace-tests`, `*-workspace-tests-v2`) | workflow | no — keys are per OS |
| runner OS + arch | rust-cache prefix | no |
| `Cargo.lock`, rustc, rust-toolchain, `.cargo/config.toml` | rust-cache environment hash | no — rustc/target triple differ |
| `RUSTFLAGS` (`-D warnings`) | rust-cache default `RUST` env prefix (already matches `RUSTFLAGS`; do not set `env-vars: RUSTFLAGS`) | same flag, different OS keys |
| `CARGO_PROFILE_DEV_DEBUG` (`0`, Windows and Ubuntu jobs) | rust-cache default `CARGO` env prefix | same value, different OS keys |
| lock digest + rustc + `RUSTFLAGS` + debug setting + shared-key | `scripts/ci_cache_fingerprint.sh` (status JSON only) | recorded, not a second store key |

## What the saved builds hold

By December 2026 the saved builds had outgrown GitHub's default 10 GB limit for
the whole repository: 8.5 GB for Windows and 11.4 GB for Ubuntu. They pushed
each other out, which left later jobs cold. Both were measured on hosted
runners, Windows in run
[`51250104463`](https://github.com/chriscase/ContextDesk/actions/runs/51250104463)
and Ubuntu in run
[`51284691233`](https://github.com/chriscase/ContextDesk/actions/runs/51284691233)
(sizes after compression, rounded):

| Contents | Windows | Ubuntu | Reused by a later job? |
| --- | ---: | ---: | --- |
| Debug information in or beside our own programs | 5.7 GB | 8.0 GB | no |
| Our own programs, mostly tests | 2.0 GB | 1.8 GB | no |
| Compiled dependencies, DuckDB and our libraries | 0.8 GB | 1.5 GB | partly |

`cargo test --workspace --no-run` links about 170 programs, and nearly every
one contains its own copy of DuckDB and its own debug information. The shards
compile one package at a time (`cargo test -p`), which gives Cargo different
unit hashes, so they never ran a saved program. Two settings keep both builds
small:

- **No debug info.** The four Windows jobs and the two Ubuntu jobs that share a
  saved build set `CARGO_PROFILE_DEV_DEBUG: "0"`. The value must match within
  each OS because rust-cache hashes it into the key. Debug assertions and
  overflow checks stay on, and a failing test still prints its file and line. A
  backtrace would no longer show line numbers. Release builds use other
  workflows and are not affected.
- **No linked programs.** `scripts/ci_drop_saved_programs.sh` removes them just
  before the save, after the whole workspace has compiled and linked. On Ubuntu
  that is also after clippy, the examples and the server smoke test.

The saved builds are now 0.67 GB for Windows and 0.80 GB for Ubuntu. Turning
debug info off also lets later jobs reuse the saved DuckDB C++ library. Before,
Cargo built DuckDB's own build dependencies with debug info in `-p` builds and
without it in the workspace build. That changed DuckDB's hash, so every shard
compiled DuckDB again. The Ubuntu job also saved four DuckDB copies, one for
each of its builds.

## Gates and boundaries

- The required main-branch check remains exactly `rust tests (ubuntu aggregate)`.
- `rust (ubuntu-latest)` remains Ubuntu warmup, not the Ubuntu suite gate.
- Existing security, GUI, desktop, Tauri, and Ubuntu shard/aggregate jobs remain
  present.
- Platform aggregate names are `rust tests (macos-latest aggregate)` and
  `rust tests (windows-latest aggregate)`; they are not added to the ruleset in
  this draft.
- No timeout is raised to hide a slow shard, and no test unit is skipped.
- The four-way desktop speed improvement is proven by hosted run `32008278389`;
  the first `main` cold-then-warm path is run `32059232242`. No release or
  required-check promotion is implied.

Pinned baseline, two-way regression, and four-way evidence lives in
[`ci_macos_windows_lane_evidence.json`](../../scripts/fixtures/ci_macos_windows_lane_evidence.json).
