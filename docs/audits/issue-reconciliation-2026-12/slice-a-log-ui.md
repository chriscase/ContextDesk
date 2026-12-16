# Issue reconciliation 2026-12 — Slice A (Log Explorer UI)

Audited `main` at [`9eb5c68d999f87de94a9e5afd04c432d962e3f5c`](https://github.com/chriscase/ContextDesk/commit/9eb5c68d999f87de94a9e5afd04c432d962e3f5c), tree
`296b169e636c216a8c9018827f3da1c46b49dd2d`. The live [delivery backlog](../../design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md)
describes reconciliation against merged behavior at lines 24–32. The scope is
the 40 issue bodies and all 50 comments returned by the GitHub issue and
paginated comments endpoints for the linked entries below. Historical comments
are attributed to their recorded build. **Unverified** marks an acceptance
condition for which the cited source, test, or receipt does not establish a pass.

| Verdict | Count |
| --- | ---: |
| DONE-ON-MAIN | 2 |
| DONE-EXCEPT-OWNER-PROOF | 15 |
| PARTIAL | 20 |
| NOT-STARTED | 2 |
| SUPERSEDED | 1 |

## Summary

| Issue | Title | Verdict | Evidence | What is left |
| --- | --- | --- | --- | --- |
| [#472](https://github.com/chriscase/ContextDesk/issues/472) | Logs pane: Memory-style list\|detail + import/export toolbar | PARTIAL | [`ff95048d`](https://github.com/chriscase/ContextDesk/commit/ff95048d) · [checks](#issue-472) | Add relative time; prove restart, package round trip, and visual parity. |
| [#486](https://github.com/chriscase/ContextDesk/issues/486) | Log Explorer: 2–4 evidence lanes + timestamp link + gap visualization | PARTIAL | [`d6368cd0`](https://github.com/chriscase/ContextDesk/commit/d6368cd0), [`cb312628`](https://github.com/chriscase/ContextDesk/commit/cb312628), [`4cbda753`](https://github.com/chriscase/ContextDesk/commit/4cbda753) · [checks](#issue-486) | Implement backend-range gap/time scale; prove composed sparse/busy reconstruction and persistence. |
| [#543](https://github.com/chriscase/ContextDesk/issues/543) | Make the Log Explorer chat rail compact, scalable, and free of exposed debug UI | DONE-EXCEPT-OWNER-PROOF | [`0e9b900c`](https://github.com/chriscase/ContextDesk/commit/0e9b900c), [`e00f14ac`](https://github.com/chriscase/ContextDesk/commit/e00f14ac), [`5f287966`](https://github.com/chriscase/ContextDesk/commit/5f287966) · [checks](#issue-543) | Accept the 0/1/5/50-chat rail with native keyboard and screen reader. |
| [#636](https://github.com/chriscase/ContextDesk/issues/636) | Add an optional symbolic-column legend mode for repetitive log fields | PARTIAL | [`88420e19`](https://github.com/chriscase/ContextDesk/commit/88420e19), [`746070ba`](https://github.com/chriscase/ContextDesk/commit/746070ba) · [checks](#issue-636) | Add the accessible full-token legend and prove corpus-stable provenance. |
| [#637](https://github.com/chriscase/ContextDesk/issues/637) | Consolidate Log Explorer toolbar modes into descriptive visual pickers | DONE-EXCEPT-OWNER-PROOF | [`c434e8f4`](https://github.com/chriscase/ContextDesk/commit/c434e8f4), [`8cebb0ec`](https://github.com/chriscase/ContextDesk/commit/8cebb0ec), [`fd1f6c29`](https://github.com/chriscase/ContextDesk/commit/fd1f6c29) · [checks](#issue-637) | Run native keyboard/mouse picker and theme matrix. |
| [#639](https://github.com/chriscase/ContextDesk/issues/639) | Evolve Navigator into a persistent collapsible investigation timeline | PARTIAL | [`a7905090`](https://github.com/chriscase/ContextDesk/commit/a7905090), [`2ff6d31c`](https://github.com/chriscase/ContextDesk/commit/2ff6d31c), [`1e5b13ef`](https://github.com/chriscase/ContextDesk/commit/1e5b13ef) · [checks](#issue-639) | Prove host cancellation, grouping and honest time bases; complete native/scale matrix. |
| [#641](https://github.com/chriscase/ContextDesk/issues/641) | Polish the Log Explorer window identity and corpus title | DONE-EXCEPT-OWNER-PROOF | [`dd726df0`](https://github.com/chriscase/ContextDesk/commit/dd726df0), [`fd1f6c29`](https://github.com/chriscase/ContextDesk/commit/fd1f6c29), [`6dcc4462`](https://github.com/chriscase/ContextDesk/commit/6dcc4462) · [checks](#issue-641) | Capture N1–N7 in the package, including minimum-width themes and scale. |
| [#643](https://github.com/chriscase/ContextDesk/issues/643) | Polish linked-chat composer keyboard and heavy-chat micro-interactions | DONE-EXCEPT-OWNER-PROOF | [`a15f1209`](https://github.com/chriscase/ContextDesk/commit/a15f1209) · [checks](#issue-643) | Complete a packaged multi-turn keyboard-only linked conversation. |
| [#652](https://github.com/chriscase/ContextDesk/issues/652) | Log Explorer: metadata visibility presets for payload-focused review | PARTIAL | [`88420e19`](https://github.com/chriscase/ContextDesk/commit/88420e19), [`746070ba`](https://github.com/chriscase/ContextDesk/commit/746070ba) · [checks](#issue-652) | Complete a named visibility-presets contract and compact legend, or explicitly rescope to Rows. |
| [#669](https://github.com/chriscase/ContextDesk/issues/669) | Log Explorer: compact semantic row representations and metadata focus | PARTIAL | [`88420e19`](https://github.com/chriscase/ContextDesk/commit/88420e19), [`746070ba`](https://github.com/chriscase/ContextDesk/commit/746070ba) · [checks](#issue-669) | Add the full vocabulary legend and qualification beyond resident token tests. |
| [#675](https://github.com/chriscase/ContextDesk/issues/675) | Log Explorer: compact row tokens and payload emphasis picker | SUPERSEDED | [`88420e19`](https://github.com/chriscase/ContextDesk/commit/88420e19), [`746070ba`](https://github.com/chriscase/ContextDesk/commit/746070ba) · [checks](#issue-675) | Use the #689 default contract; carry forward 25k/100k packaged row proof. |
| [#679](https://github.com/chriscase/ContextDesk/issues/679) | Linked chat: expose immediate Stop control for in-flight turns | DONE-EXCEPT-OWNER-PROOF | [`df9d512f`](https://github.com/chriscase/ContextDesk/commit/df9d512f) · [checks](#issue-679) | Stop a deliberately slow linked turn in an exact packaged build. |
| [#680](https://github.com/chriscase/ContextDesk/issues/680) | Linked chat: expose recoverable trash and deletion lifecycle in Explorer rail | NOT-STARTED | [`ee4b2409`](https://github.com/chriscase/ContextDesk/commit/ee4b2409), [`7b86fed9`](https://github.com/chriscase/ContextDesk/commit/7b86fed9), [`213446cd`](https://github.com/chriscase/ContextDesk/commit/213446cd) · [checks](#issue-680) | Implement Explorer-scoped Trash, recovery and confirmed delete. |
| [#684](https://github.com/chriscase/ContextDesk/issues/684) | Log Explorer can render a populated lane blank after visible lane-count changes | PARTIAL | [`fa3085f7`](https://github.com/chriscase/ContextDesk/commit/fa3085f7) · [checks](#issue-684) | Cover the combined 4L → 1L → 2L transition in a regression test and in the package. |
| [#688](https://github.com/chriscase/ContextDesk/issues/688) | Let the Log Explorer timeline use the full investigation width | PARTIAL | [`efd2dc96`](https://github.com/chriscase/ContextDesk/commit/efd2dc96) · [checks](#issue-688) | Retain the Timeline data disclosure alongside the full-width plot, then capture the native width matrix. |
| [#689](https://github.com/chriscase/ContextDesk/issues/689) | Make Log Explorer rows payload-first by default | DONE-EXCEPT-OWNER-PROOF | [`746070ba`](https://github.com/chriscase/ContextDesk/commit/746070ba) · [checks](#issue-689) | Capture compact/payload defaults, preference retention and inspector fidelity natively. |
| [#693](https://github.com/chriscase/ContextDesk/issues/693) | Main chat: attach one or more log corpora as governed context | PARTIAL | [`1c9b87bf`](https://github.com/chriscase/ContextDesk/commit/1c9b87bf), [`30c92fa8`](https://github.com/chriscase/ContextDesk/commit/30c92fa8) · [checks](#issue-693) | Add explicit multi-corpus scope, result identity, persistence and tests. |
| [#695](https://github.com/chriscase/ContextDesk/issues/695) | Main chat: attach one governed log corpus as context | PARTIAL | [`1c9b87bf`](https://github.com/chriscase/ContextDesk/commit/1c9b87bf), [`30c92fa8`](https://github.com/chriscase/ContextDesk/commit/30c92fa8), [`07268a7d`](https://github.com/chriscase/ContextDesk/commit/07268a7d) · [checks](#issue-695) | Complete width and actual stale/corrupt governed-turn verification on this baseline. |
| [#698](https://github.com/chriscase/ContextDesk/issues/698) | Chat citations: preserve corpus provenance across detach and relink | PARTIAL | [`30c92fa8`](https://github.com/chriscase/ContextDesk/commit/30c92fa8), [`07268a7d`](https://github.com/chriscase/ContextDesk/commit/07268a7d) · [checks](#issue-698) | Run host history/reopen and colliding event/template tests end to end. |
| [#700](https://github.com/chriscase/ContextDesk/issues/700) | Log corpus IDs: enforce cache containment before opening storage | DONE-ON-MAIN | [`5327ab88`](https://github.com/chriscase/ContextDesk/commit/5327ab88), [`9dbf8b60`](https://github.com/chriscase/ContextDesk/commit/9dbf8b60) · [checks](#issue-700) | None. |
| [#701](https://github.com/chriscase/ContextDesk/issues/701) | Chat citations: do not route log evidence through the file reader | PARTIAL | [`0ecc1141`](https://github.com/chriscase/ContextDesk/commit/0ecc1141), [`07268a7d`](https://github.com/chriscase/ContextDesk/commit/07268a7d) · [checks](#issue-701) | Complete the linked hidden-by-filter reveal/restore path from the follow-up. |
| [#703](https://github.com/chriscase/ContextDesk/issues/703) | Log Explorer: keep panel collapse affordance clear of Investigation title | DONE-EXCEPT-OWNER-PROOF | [`16e1d11c`](https://github.com/chriscase/ContextDesk/commit/16e1d11c) · [checks](#issue-703) | Check native header clearance and viewport stability at narrow and normal widths. |
| [#704](https://github.com/chriscase/ContextDesk/issues/704) | Log Explorer: keep variable-height deep rows measured and unclipped | DONE-EXCEPT-OWNER-PROOF | [`88c59788`](https://github.com/chriscase/ContextDesk/commit/88c59788), [`759d5251`](https://github.com/chriscase/ContextDesk/commit/759d5251), [`849670ec`](https://github.com/chriscase/ContextDesk/commit/849670ec) · [checks](#issue-704) | Check Deep/Payload measured heights on packaged 25k and 100k inputs. |
| [#705](https://github.com/chriscase/ContextDesk/issues/705) | Log Explorer: keep Find input concise and move guidance into contextual Help | DONE-EXCEPT-OWNER-PROOF | [`168753ec`](https://github.com/chriscase/ContextDesk/commit/168753ec) · [checks](#issue-705) | Capture native normal/narrow Find, Regex and contextual Help behavior. |
| [#706](https://github.com/chriscase/ContextDesk/issues/706) | Log Explorer: specify extensible time-series tracks aligned with log evidence | PARTIAL | [`8e9e1834`](https://github.com/chriscase/ContextDesk/commit/8e9e1834), [`bd2bab2f`](https://github.com/chriscase/ContextDesk/commit/bd2bab2f), [`4602df48`](https://github.com/chriscase/ContextDesk/commit/4602df48) · [checks](#issue-706) | Add per-track visibility/reorder and finish bounded context qualification. |
| [#707](https://github.com/chriscase/ContextDesk/issues/707) | Log Explorer: offer informed responsive timeline workspace placement | NOT-STARTED | [`20647b1d`](https://github.com/chriscase/ContextDesk/commit/20647b1d), [`efd2dc96`](https://github.com/chriscase/ContextDesk/commit/efd2dc96) · [checks](#issue-707) | Build and qualify the responsive placement chooser. |
| [#709](https://github.com/chriscase/ContextDesk/issues/709) | Linked Log Explorer chat is not persisted before its first turn | DONE-EXCEPT-OWNER-PROOF | [`f71b18e7`](https://github.com/chriscase/ContextDesk/commit/f71b18e7), [`7eda50eb`](https://github.com/chriscase/ContextDesk/commit/7eda50eb), [`07268a7d`](https://github.com/chriscase/ContextDesk/commit/07268a7d) · [checks](#issue-709) | Prove a first governed turn gets past session lookup in a native package. |
| [#713](https://github.com/chriscase/ContextDesk/issues/713) | Logs: export a privacy-reviewed portable diagnostic bundle | DONE-EXCEPT-OWNER-PROOF | [`5d6ecbe8`](https://github.com/chriscase/ContextDesk/commit/5d6ecbe8), [`e0493839`](https://github.com/chriscase/ContextDesk/commit/e0493839), [`81b32480`](https://github.com/chriscase/ContextDesk/commit/81b32480) · [checks](#issue-713) | Verify packaged preview/copy/save/cancel and failed-ingest replacement with native dialogs. |
| [#728](https://github.com/chriscase/ContextDesk/issues/728) | Log Explorer facets: show per-source severity distributions at a glance | PARTIAL | [`91724b65`](https://github.com/chriscase/ContextDesk/commit/91724b65), [`f2da353c`](https://github.com/chriscase/ContextDesk/commit/f2da353c) · [checks](#issue-728) | Complete temporary-reveal and all-source counts plus native size/theme proof. |
| [#730](https://github.com/chriscase/ContextDesk/issues/730) | Log Explorer: eliminate flicker when infinite scroll swaps resident pages | PARTIAL | [`4cbda753`](https://github.com/chriscase/ContextDesk/commit/4cbda753), [`759d5251`](https://github.com/chriscase/ContextDesk/commit/759d5251), [`c03a0214`](https://github.com/chriscase/ContextDesk/commit/c03a0214) · [checks](#issue-730) | Remove loading-footprint changes and prove pre-paint stability and latency natively. |
| [#732](https://github.com/chriscase/ContextDesk/issues/732) | First run: optionally seed a packaged Log Explorer demo corpus | DONE-EXCEPT-OWNER-PROOF | [`4e24e4e9`](https://github.com/chriscase/ContextDesk/commit/4e24e4e9), [`1a8935c4`](https://github.com/chriscase/ContextDesk/commit/1a8935c4), [`864f163a`](https://github.com/chriscase/ContextDesk/commit/864f163a) · [checks](#issue-732) | Install and relaunch the exact package using only its bundled 25k input. |
| [#733](https://github.com/chriscase/ContextDesk/issues/733) | Host test: track linked preflight helper instead of stale inline guard name | PARTIAL | [`b4e1a69b`](https://github.com/chriscase/ContextDesk/commit/b4e1a69b), [`bea0ff33`](https://github.com/chriscase/ContextDesk/commit/bea0ff33) · [checks](#issue-733) | Run the exact replacement regression and broad Tauri library suite. |
| [#736](https://github.com/chriscase/ContextDesk/issues/736) | Log Explorer: place the start-of-results boundary above lane rows | DONE-EXCEPT-OWNER-PROOF | [`0defd9e6`](https://github.com/chriscase/ContextDesk/commit/0defd9e6) · [checks](#issue-736) | Verify boundary geometry in the package with one and two lanes. |
| [#737](https://github.com/chriscase/ContextDesk/issues/737) | Log Explorer: keep Find busy and cancellation state truthful | DONE-ON-MAIN | [`9ffe42e4`](https://github.com/chriscase/ContextDesk/commit/9ffe42e4), [`13e5c0ef`](https://github.com/chriscase/ContextDesk/commit/13e5c0ef) · [checks](#issue-737) | None. |
| [#738](https://github.com/chriscase/ContextDesk/issues/738) | Diagnostic export: neutralize active Markdown in user-controlled fields | DONE-EXCEPT-OWNER-PROOF | [`81b32480`](https://github.com/chriscase/ContextDesk/commit/81b32480) · [checks](#issue-738) | Run `cargo test log_diagnostic` in `desktop/src-tauri` on the owner Mac; the recorded run used an out-of-repo probe crate. |
| [#739](https://github.com/chriscase/ContextDesk/issues/739) | Packaged demo: verify the exact bundled fixture before publication | PARTIAL | [`864f163a`](https://github.com/chriscase/ContextDesk/commit/864f163a), [`a106613d`](https://github.com/chriscase/ContextDesk/commit/a106613d) · [checks](#issue-739) | Execute trusted-host post-ingest, cleanup and activation cases on audited main. |
| [#745](https://github.com/chriscase/ContextDesk/issues/745) | Linked log chat: make general triage effective on 250k+ corpora | PARTIAL | [`76994b90`](https://github.com/chriscase/ContextDesk/commit/76994b90), [`807400ce`](https://github.com/chriscase/ContextDesk/commit/807400ce), [`7d0f7518`](https://github.com/chriscase/ContextDesk/commit/7d0f7518) · [checks](#issue-745) | Remove the ambiguous correlation-failure projection and run the native synthetic 250k provider criterion. |
| [#767](https://github.com/chriscase/ContextDesk/issues/767) | UI polish: align reading surfaces and harden focus and target accessibility | PARTIAL | [`3211a80e`](https://github.com/chriscase/ContextDesk/commit/3211a80e), [`702d6650`](https://github.com/chriscase/ContextDesk/commit/702d6650) · [checks](#issue-767) | Complete computed layout/accessibility and target-size evidence across themes and scales. |
| [#797](https://github.com/chriscase/ContextDesk/issues/797) | Log Explorer: synchronize followed lane scrolling without visible catch-up | DONE-EXCEPT-OWNER-PROOF | [`c03a0214`](https://github.com/chriscase/ContextDesk/commit/c03a0214), [`d3daa8ed`](https://github.com/chriscase/ContextDesk/commit/d3daa8ed) · [checks](#issue-797) | Observe same-frame scroll in a packaged two-lane Align view with gaps. |
| [#813](https://github.com/chriscase/ContextDesk/issues/813) | Timezone resolution: apply one reviewed declaration across unresolved source groups | PARTIAL | [`6124d339`](https://github.com/chriscase/ContextDesk/commit/6124d339), [`ab589786`](https://github.com/chriscase/ContextDesk/commit/ab589786), [`57d5feff`](https://github.com/chriscase/ContextDesk/commit/57d5feff) · [checks](#issue-813) | Unify Explorer with grouped review; expose individual exceptions and full preview/cancel proof. |

## Verification scope

The cited commits are in `git rev-list main`. All five closure SHAs passed
`git merge-base --is-ancestor SHA main` after the history fetch. The branch
point and clone depth were checked as follows.


```text
$ git rev-parse --is-shallow-repository
false
$ git rev-parse main origin/main
9eb5c68d999f87de94a9e5afd04c432d962e3f5c
9eb5c68d999f87de94a9e5afd04c432d962e3f5c
```


Local test runs used cached/installed dependencies and synthetic fixtures.
This includes host-mocked renderer interactions. The totals below count each
invocation separately. Exact-main CI is [run 46176283874](https://github.com/chriscase/ContextDesk/actions/runs/46176283874);
its Tauri jobs execute fmt, clippy and check as defined in
`.github/workflows/ci.yml:976–1018`. CI results from the narrower Rust shards
are attributed separately in the relevant issues.
**Explorer and Logs local Vitest run.**

```text
 Test Files  43 passed (43)
      Tests  584 passed (584)
```

**Import, launch and attachment local Vitest run.**

```text
 Test Files  14 passed (14)
      Tests  147 passed (147)
```

**Turn and context controls local Vitest run.**

```text
 Test Files  3 passed (3)
      Tests  27 passed (27)
```


The initial local core Cargo run stopped at the D-Bus system development
dependency. The isolated diagnostic probe compiled the actual production
`log_diagnostic_report.rs`, `log_diagnostics.rs`, and `redact.rs` modules,
with the unchanged absolute-path helper from `turn_trace.rs:311–433`.
It used the checked-in dependency versions where they affect report rendering
and did not build the packaged Tauri shell. The Tauri library attempt stopped
at GLib; native desktop interactions are **Unverified** on this audited SHA
as of this audit. Historical receipts are attributed to their own artifacts. See
`docs/CLOSE_PROOF.md:69–111` for the required owner observation format.


```text
$ cargo test --offline -p cd-core log_analysis
Package dbus-1 was not found in the pkg-config search path.
$ cargo test --offline --locked --manifest-path desktop/src-tauri/Cargo.toml --lib linked_tools_disabled_preflight_validates_corpus_before_refusal_and_precedes_host_readiness
Package glib-2.0 was not found in the pkg-config search path.
```


## Issue 472

**Logs pane: Memory-style list|detail + import/export toolbar.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/472)

**Main history.** [`ff95048d`](https://github.com/chriscase/ContextDesk/commit/ff95048d).

- **Layout and standalone overview.** Logs offers import, package, discard and Help in its library toolbar/menu. The corpus button selects host scope, the list shows the persisted name/count/reduction/size fields, and Overview/Search/Templates/Analysis are usable independently of chat. **Gap:** the current card still omits relative creation time. See `desktop/src/components/panes/LogPane.tsx:694–729, 1440–1530, 1823–1921, 2311–2346`.
- **Import/export.** File/folder import enters reviewed ingest, and package handlers use confirmation, report import errors and select the imported corpus. Export targets a user-selected path. **Unverified:** an actual exported artifact re-imported through these UI commands, including version-error feedback, and statistics after process restart. The tests use mocked host responses; the toolbar test only checks available controls. See `LogPane.tsx:981–1035` and `desktop/src/components/panes/LogPane.test.tsx:335,495,1789`.
- **Polish.** `desktop/visual/logs-library.test.tsx:605–652` asserts renderer geometry in the owner band, narrow and wide. Matching the Help/Memory visual bar remains **Unverified**.
**Focused local output** (selected passing cases).


```text
✓ src/components/panes/LogPane.test.tsx > LogPane > keeps the newly selected corpus time state when an older apply finishes late 491ms
✓ src/components/panes/LogPane.test.tsx > LogPane > renders toolbar import/export actions and empty state 75ms
✓ src/components/panes/LogPane.test.tsx > LogPane > renders persisted partial counters and bounded exclusion reasons 23ms
```


## Issue 486

**Log Explorer: 2–4 evidence lanes + timestamp link + gap visualization.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/486)

**Main history.** [`d6368cd0`](https://github.com/chriscase/ContextDesk/commit/d6368cd0), [`cb312628`](https://github.com/chriscase/ContextDesk/commit/cb312628), [`4cbda753`](https://github.com/chriscase/ContextDesk/commit/4cbda753).

- **Composition and independent behavior.** The measured-width gate restores hidden lane definitions; the bounded picker edits multi-source membership, including overlap, and intersects global filters. Tests at `desktop/src/components/logExplorer/LogExplorer.test.tsx:3082,7345,7387,7457,7516` exercise the picker, responsive count and source scopes. The packaged observation in [the latest issue comment](https://github.com/chriscase/ContextDesk/issues/486#issuecomment-5100132930) is from `cb312628` and records 1L–4L, preserved memberships, visible gaps and Independent.
- **Time quality and point alignment.** Follow chooses nearest resident time with delta, Align admits wall-clock only, and gap cells are non-events. The actual Align input is the current `laneEvents` and row heights, rather than a backend range time-scale or duration-based gap model. See `desktop/src/components/logExplorer/LogExplorer.tsx:5305–5329`, `desktop/src/lib/logExplorer/alignment.ts:28–112`, and `docs/help/log-analysis/log-explorer.md:230–248`.
- **Residual:** the lane editor in `LogExplorer.tsx` is a picker; source drag/drop (see `desktop/src/components/logExplorer/LogExplorer.test.tsx:7457` for the chooser path), the requested source-lane reconstruction through both paths, and a named sparse/busy 2–4-lane resize/reload/paging matrix remain **Unverified**. Backend-range proportional/explicitly compressed long gaps, shared break/duration labels and alignment across eviction remain open at `LogExplorer.tsx:5305–5329`. The shared timeline is now present at `LogExplorer.tsx:7656`; it does not feed this alignment calculation. The requested 100k alignment-specific CPU/memory result is **Unverified** at `VirtualizedEventList.test.tsx:88`, which proves bounded DOM for a synthetic axis.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > gates lane counts by usable evidence width and restores the preferred composed lanes 566ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > user-composed lanes assign sources without auto first-N assignment 340ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > preserves hidden lane memberships across visible lane-count changes 318ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > aligns wall-clock lanes on shared virtual rows with explicit empty cells and synchronized scroll 357ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > refuses exact Align for mixed time while retaining approximate Follow 308ms
```


## Issue 543

**Make the Log Explorer chat rail compact, scalable, and free of exposed debug UI.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/543)

**Main history.** [`0e9b900c`](https://github.com/chriscase/ContextDesk/commit/0e9b900c), [`e00f14ac`](https://github.com/chriscase/ContextDesk/commit/e00f14ac), [`5f287966`](https://github.com/chriscase/ContextDesk/commit/5f287966), [`cb312628`](https://github.com/chriscase/ContextDesk/commit/cb312628).

- The current compact New/switch/manage rail, bounded thread, follow/jump semantics and structured context are exercised by `desktop/src/components/logExplorer/LinkedChatRail.test.tsx:368,1533,1595,1764,1869,1926,2487,2529,2551,2636,2710,2829,2882,3039`. These cover scope and stale/pending responses, accessible switching, exact persisted management actions, and normal-mode disclosure. `LinkedChatRail.tsx:2190–2249,2360` separates management, thread and context. [The latest issue receipt](https://github.com/chriscase/ContextDesk/issues/543#issuecomment-5100134925) records native 17-chat, narrow drawer, and progress/error observations on an older merged build.
- **Owner proof:** launch a package built from the cited main with the synthetic 100k corpus and linked histories of 0, 1, 5 and 50 chats. At narrow, normal and ultrawide widths expand/switch/collapse with mouse, keyboard and screen reader, including New, active state, thread, composer, context Help and a verified nav action. Capture the 50-chat rail plus long-thread/tool-progress/error states and confirm the thread retains most of the rail, drafts/scroll persist and no debug fields appear by default. See `LinkedChatRail.test.tsx:1533,1869,2882` and the exact remaining visual checklist in the cited comment.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > keeps a compact header for 0, 1, 5, and 50 chats without stacking the list 180ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > virtualizes long transcripts and keeps pending turns mounted 39ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > keeps pending turn status, errors, and navigation scoped to the originating chat 74ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > does not permanently expose raw viewBrief dump 17ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > rejects wrong-corpus nav chips fail-closed 56ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > collapses to an accessible reopen strip without losing the active draft 195ms
```

Exact-main hosted test output, [CI job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

```text
test sessions::tests::linked_corpus_listing_migrates_legacy_metadata_and_honors_bound ... ok
test sessions::tests::linked_corpus_listing_uses_validated_metadata_without_loading_messages ... ok
test sessions::tests::linked_corpus_set_list_and_reopen ... ok
```


## Issue 636

**Add an optional symbolic-column legend mode for repetitive log fields.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/636)

**Main history.** [`88420e19`](https://github.com/chriscase/ContextDesk/commit/88420e19), [`746070ba`](https://github.com/chriscase/ContextDesk/commit/746070ba).

- **Shipped presentation.** Rows keeps Full labels alongside Compact tokens, with text severity, properties for the full value, focus/hover provenance and Unicode-safe collision handling for resident rows. Choices are presentation-only and survive remount. See `desktop/src/components/logExplorer/LogExplorer.tsx:1240–1251,1596–1618,6040–6100` and `desktop/src/components/logExplorer/VirtualizedEventList.tsx:103–240,922–974`.
- **Gaps.** The row titles/focus labels provide per-cell disclosure; a keyboard-operable shared legend for every displayed severity/source token (Escape, outside-click, focus return) is absent from the picker at `LogExplorer.tsx:6040–6100`. The abbreviation map is formed from visible event inputs in `VirtualizedEventList.tsx:200–241`, so stability across resident-window swaps/rotated-source collisions is **Unverified**. Criterion-specific regression for Find, bookmarks/copy and resizing across both modes, and the normal/wide native cross-theme comparison, are **Unverified** at `VirtualizedEventList.test.tsx:679–866`.
The scoped `git log main --grep='#636\b'` returned no direct issue subject. The SHAs above were located by symbol or neighboring implementation.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > disambiguates colliding compact provenance labels deterministically 8ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > keeps unknown compact levels textual, unique, and fully explained 9ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > exposes complete Unicode provenance to pointer and keyboard users 9ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > keeps explicit metadata and field-emphasis choices inside Rows and persists them 347ms
```


## Issue 637

**Consolidate Log Explorer toolbar modes into descriptive visual pickers.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/637)

**Main history.** [`c434e8f4`](https://github.com/chriscase/ContextDesk/commit/c434e8f4), [`8cebb0ec`](https://github.com/chriscase/ContextDesk/commit/8cebb0ec), [`fd1f6c29`](https://github.com/chriscase/ContextDesk/commit/fd1f6c29).

- Time/Lanes/Rows/Density/Columns report active selections; descriptive choices and visuals distinguish Independent, Follow and Align. Narrow width gating, dismissal/focus, and direct evidence actions are verified in `desktop/src/components/logExplorer/LogExplorer.test.tsx:2796–2929,3082`. Renderer bands/actions have geometry assertions at `desktop/visual/log-explorer.test.tsx:633,701,945,1044`. The [prior implementation receipt](https://github.com/chriscase/ContextDesk/issues/637#issuecomment-5102438116) reserved the native matrix.
- **Owner proof:** in an exact packaged build, open a wall-clock corpus; tab and click the five pickers at narrow/normal/wide widths in each shipped theme. Verify labels/visuals/selection, width refusal explanation, Escape/outside-click and focus return, persisted choices after reopen, and access to Bookmark, Compose lanes and Fit columns. Record no overlap with the grid.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > uses descriptive keyboard-accessible toolbar pickers with truthful dismissal 345ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > dismisses toolbar peers in capture while preserving portaled help branches 811ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > gates lane counts by usable evidence width and restores the preferred composed lanes 566ms
```


## Issue 639

**Evolve Navigator into a persistent collapsible investigation timeline.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/639)

**Main history.** [`a7905090`](https://github.com/chriscase/ContextDesk/commit/a7905090), [`2ff6d31c`](https://github.com/chriscase/ContextDesk/commit/2ff6d31c), [`1e5b13ef`](https://github.com/chriscase/ContextDesk/commit/1e5b13ef), [`efd2dc96`](https://github.com/chriscase/ContextDesk/commit/efd2dc96).

- **Shipped:** a default-visible Timeline row with collapse/Escape and restored focus; a broad pointer/keyboard position target; separate preview/committed/resident cues; bounded backend seek; canonical stacked severity, exact bucket detail and lane coverage. See `desktop/src/components/logExplorer/TimelineNavigator.tsx:831–902,914–949,1014–1186,1377–1410` and `TimelineNavigator.test.tsx:218,275,348,379,400,1338,1381,1409`. The shared axis contract is `crates/cd-core/src/log_analysis/query.rs:1235–1310`.
- **Residual:** collapsing stops new requests and fences stale delivery, but the existing effect only invalidates its sequence, so cancelling already-running host aggregation is **Unverified** at `TimelineNavigator.tsx:426–510`. Lane coverage is not a source/service grouping selector at `TimelineNavigator.tsx:1377–1410`. Order-only has a dedicated label; separate coarse/relative precision and complete accessible equivalents for sparse/gap/match distinctions are **Unverified** at `TimelineNavigator.tsx:197–229,1125–1138`. Native keyboard/coverage/gap/no-work proof and 25k/100k/1M response size, latency, DOM and idle-work measurements remain **Unverified** at `TimelineNavigator.test.tsx:218–275,1409`.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > is visible by default, collapses accessibly, and does no work while closed 58ms
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > seeks one bounded bucket page then delegates stable neighborhood loading 40ms
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > previews range dragging without querying until the position is committed 22ms
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > materializes zero buckets and exposes stacked canonical levels 10ms
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > labels order-only summaries as order rather than calendar time 13ms
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > shows bounded per-lane coverage without upgrading an order-only lane 32ms
```


## Issue 641

**Polish the Log Explorer window identity and corpus title.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/641)

**Main history.** [`dd726df0`](https://github.com/chriscase/ContextDesk/commit/dd726df0), [`fd1f6c29`](https://github.com/chriscase/ContextDesk/commit/fd1f6c29), [`6dcc4462`](https://github.com/chriscase/ContextDesk/commit/6dcc4462).

- Corpus-first identity has separate bounded name, themed symbol, stable shell label and visual/audible vitals. Focus/hover restores full long names; accessible disclosure carries provenance. Implementation and tests are in `desktop/src/components/logExplorer/CorpusIdentity.tsx:104–291`, `LogExplorer.test.tsx:2615` plus the named identity-control block, and `desktop/visual/log-explorer.test.tsx:929–1107` (1100/1720, separate themes, long-name tail, 110%/zoom).
- **Owner proof:** do N1–N7 from the [post-merge issue receipt](https://github.com/chriscase/ContextDesk/issues/641#issuecomment-5156518599) on a package from current main. Compare duplicate-prefix/Unicode names at minimum, normal, wide and ultrawide widths in each theme and 90/100/110% UI scale. Use hover and Tab to expose the name; capture identity, global counts, toolbar, and native chrome, including the single/two-row transition and evidence height.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > corpus identity control (#641) > shows the full-name tooltip immediately on focus and hides on blur and Escape 55ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > corpus identity control (#641) > shows the full-name tooltip immediately on focus and hides on blur and Escape 55ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > announces the pending corpus summary politely in the vitals slot (#641) 161ms
```


## Issue 643

**Polish linked-chat composer keyboard and heavy-chat micro-interactions.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/643)

**Main history.** [`a15f1209`](https://github.com/chriscase/ContextDesk/commit/a15f1209).

- The default composer path handles Return, Shift+Return, IME and duplicate/pending submission. Composer focus, inline errors and retry, drafts, follow/unread, and collapse/reopen are exercised through `desktop/src/components/logExplorer/LinkedChatRail.test.tsx:771,1359,1533,1926,2131,2423,3039`. The [implementation comment](https://github.com/chriscase/ContextDesk/issues/643#issuecomment-5102438467) called out the remaining packaged keyboard walkthrough.
- **Owner proof:** use the keyboard alone at narrow and normal rails in a native package: create/switch a linked chat, enter a multi-line prompt with Shift+Return, send with Return, send a second turn, retry one visible failure, and collapse/reopen. Verify focus, draft, and scroll/follow state; include a wide pass for the compact composer geometry.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > auto-creates a linked chat for the first question and preserves keyboard composer behavior 199ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > collapses to an accessible reopen strip without losing the active draft 195ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > scopes drafts per chat when switching 17ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > fails closed with a visible retry when the noise policy is unavailable 131ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > jump-to-latest restores follow mode after deliberate upward scroll 79ms
✓ src/components/launch/PreLaunchScreen.test.tsx > optional first-run demo corpus (#732) > keeps failure visible, focuses Retry, and can recover 214ms
```


## Issue 652

**Log Explorer: metadata visibility presets for payload-focused review.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/652)

**Main history.** [`88420e19`](https://github.com/chriscase/ContextDesk/commit/88420e19), [`746070ba`](https://github.com/chriscase/ContextDesk/commit/746070ba).

- **Overlap:** #675/#689 shipped separate Full labels/Compact tokens and Balanced/Payload/Metadata controls in Rows without a dedicated new toolbar action. Preferences are local, persisted independent of event/evidence data; token focus reveals full provenance and the authoritative inspector uses the selected event. See `desktop/src/components/logExplorer/LogExplorer.tsx:1240–1251,1596–1618,6040–6100,8100–8191` and `VirtualizedEventList.tsx:922–974`.
- **Residual:** no explicit Full context / Compact metadata / Payload focus presets under Columns and no shared accessible legend. The current picker adjusts representation/emphasis, and its compact provenance still lives in the grid. Structured payload-field presentation preserving parser/raw truth, all-preset plain-text/structured tests, and mode-by-mode Find/filter/Align/resize/bookmark/export and packaged-native proof are **Unverified**. See `LogExplorer.tsx:6040–6180`, `VirtualizedEventList.tsx:908–1000` and `VirtualizedEventList.test.tsx:679–866`.
The scoped `git log main --grep='#652\b'` returned no direct issue subject. The SHAs above were located by symbol or neighboring implementation.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > starts new investigations with compact payload-first rows 128ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > keeps explicit metadata and field-emphasis choices inside Rows and persists them 347ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > uses a compact payload-first default without hiding complete provenance 6ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > changes emphasis as presentation only and preserves authoritative interaction data 4ms
```


## Issue 669

**Log Explorer: compact semantic row representations and metadata focus.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/669)

**Main history.** [`88420e19`](https://github.com/chriscase/ContextDesk/commit/88420e19), [`746070ba`](https://github.com/chriscase/ContextDesk/commit/746070ba).

- The Rows picker and renderer satisfy the basic Standard/Compact intent, semantic level text, stable resident-source/service/host disambiguation, and separate payload/metadata emphasis. Inspector and direct redacted-original retrieval keep authoritative content; copy/selection callbacks receive the event, not its abbreviation. See `desktop/src/components/logExplorer/LogExplorer.tsx:6040–6100,8100–8191`, `VirtualizedEventList.tsx:200–241,922–974`, and `LogExplorer.test.tsx:3298`.
- **Residual:** a keyboard-operable legend for every provenance token remains absent at `LogExplorer.tsx:6040–6100` (the #675 slice deliberately deferred it). A complete timestamp/time-quality/full-metadata hover/focus matrix and identical Find/filter/bookmark/evidence/column-resize/Preview/Deep/paging behavior across modes remain **Unverified** at `VirtualizedEventList.test.tsx:679–866`. The fixed-size DOM test at `VirtualizedEventList.test.tsx:64` is not the requested 25k/100k/1M performance profile. The all-theme, responsive padding/contrast/focus, exact copy, and packaged UI matrix likewise remain **Unverified**. The older source-original concern was reduced by the real lazy host-backed inspector, with explicit unavailable states, in `LogExplorer.test.tsx:3298,3538`.
The scoped `git log main --grep='#669\b'` returned no direct issue subject. The SHAs above were located by symbol or neighboring implementation.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > disambiguates colliding compact provenance labels deterministically 8ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > keeps unknown compact levels textual, unique, and fully explained 9ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > exposes complete Unicode provenance to pointer and keyboard users 9ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > changes emphasis as presentation only and preserves authoritative interaction data 4ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > lazily reveals and copies the authoritative redacted original with fidelity notices 176ms
```


## Issue 675

**Log Explorer: compact row tokens and payload emphasis picker.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/675)

**Main history.** [`88420e19`](https://github.com/chriscase/ContextDesk/commit/88420e19), [`746070ba`](https://github.com/chriscase/ContextDesk/commit/746070ba).

- `88420e19` shipped the Rows trigger and two presentation choices/separate emphasis. Their accessibility, Unicode/collision behavior, persistence and unchanged authoritative event are covered by `desktop/src/components/logExplorer/VirtualizedEventList.test.tsx:679,713,765,804,833` and `LogExplorer.test.tsx:2948`. The older **Standard by default** criterion was deliberately replaced by #689's compact/payload-first default in `746070ba`. Full labels and Balanced still work as explicit choices, with preference migration/persistence at `LogExplorer.tsx:1240–1251,1596–1618`.
- The parent legend/1M/original criteria remain with their own scope. Carry the original 25k/100k native visual and layout proof into the #689 acceptance pass. It is **Unverified** here and this disposition does not retroactively certify promotion.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > uses a compact payload-first default without hiding complete provenance 6ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > keeps explicit metadata and field-emphasis choices inside Rows and persists them 347ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > keeps unknown compact levels textual, unique, and fully explained 9ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > changes emphasis as presentation only and preserves authoritative interaction data 4ms
```


## Issue 679

**Linked chat: expose immediate Stop control for in-flight turns.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/679)

**Main history.** [`df9d512f`](https://github.com/chriscase/ContextDesk/commit/df9d512f).

- Stop replaces Send while the exact active session is busy; request, duplicate guard, host terminal, retry and focus paths are covered at `desktop/src/components/logExplorer/LinkedChatRail.tsx:1593–1655,2533–2590` and `LinkedChatRail.test.tsx:771,1250,1359,1446,3414`. The two-busy-chat test isolates host calls and keeps the sibling live; the first-question test covers Return/Shift+Return/IME and the zero-click path.
- **Owner proof:** on a packaged main build with a deliberately slow tools-enabled profile, start a linked turn, switch to a second linked chat, return and press Stop twice. Verify one request to the originating chat, immediate pending copy, an honest terminal state and restored composer focus; confirm the sibling turn and draft are unaffected. Use a synthetic corpus and record capability without model inventory.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > stops the exact active session once and waits for the host terminal event 485ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > shows cancellation request failure and safely allows retry 172ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > keeps Stop routing isolated when two chats are busy 310ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > auto-creates a linked chat for the first question and preserves keyboard composer behavior 199ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > Stop accessible name states it cancels the current turn 19ms
```


## Issue 680

**Linked chat: expose recoverable trash and deletion lifecycle in Explorer rail.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/680)

**Main history.** [`ee4b2409`](https://github.com/chriscase/ContextDesk/commit/ee4b2409), [`7b86fed9`](https://github.com/chriscase/ContextDesk/commit/7b86fed9), [`213446cd`](https://github.com/chriscase/ContextDesk/commit/213446cd).

- The requested **Explorer rail** management surface still only exposes Rename, Pin, Archive/Reopen (`desktop/src/components/logExplorer/LinkedChatRail.tsx:2184–2237`). The shared archive has Trash and confirmation (`desktop/src/components/panes/ChatArchivePane.tsx:17,129,290–349`) and corpus listing excludes trashed chats (`crates/cd-core/src/sessions.rs:1221`). Existing retirement fencing in the rail handles late Activity events, but it is not a rail trash/restore/delete flow (`LinkedChatRail.tsx:666–730`).
- **Unmet:** recoverable Move to trash, per-corpus recovery surface, trash-only permanent delete, deterministic next/empty active chat and late-turn/draft containment after a rail mutation. Narrow/focus/labels and archive-vs-trash/restore/permanent/corpus-isolation tests are **Unverified** at `LinkedChatRail.test.tsx:1764,2962`, which exercise the existing actions.
The scoped `git log main --grep='#680\b'` returned no direct issue subject. The SHAs above were located by symbol or neighboring implementation.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > renames, pins, archives, and reopens only the active linked chat 144ms
✓ src/components/shell/ChatPane.activityLifecycle.test.tsx > ChatPane late activity lifecycle > clears cached activity for a session reported retired, regardless of mode 34ms
✓ src/hooks/useChatSessions.trashReconciliation.test.tsx > ordinary recoverable trash reconciliation > does not override a newer selected chat when old trash finishes 253ms
✓ src/components/shell/mainWindowA11y.test.tsx > archive scope tabs are reachable by keyboard > roves focus with arrow keys so Trash can be reached without a pointer 172ms
```


## Issue 684

**Log Explorer can render a populated lane blank after visible lane-count changes.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/684)

**Main history.** [`fa3085f7`](https://github.com/chriscase/ContextDesk/commit/fa3085f7).

- Measured scroll state clamps against the new spacer and reconciles with actual scrollTop before paint. Lane composition survives hidden counts, and empty lanes present a distinct state. See `desktop/src/components/logExplorer/VirtualizedEventList.tsx:532–607,688–741`, `VirtualizedEventList.test.tsx:117,446,527` and `LogExplorer.test.tsx:3082,6863,7516`. The list regression swaps a shared axis for a lane-local view, while the Explorer tests cover width gating and a 2L → 1L → 2L membership round trip. **Unverified:** the required combined 4L → 1L → 2L paint and resize regression.
- **Owner proof:** install the pinned seven-day 25k Log Lab input. At ultrawide compose API+worker and worker+database+queue. Scroll a populated lane, cycle 4L → 1L → 2L and resize to normal. Verify painted rows match nonzero resident headers, valid offsets persist, invalid offsets clamp, and an intentionally empty lane remains visibly distinct.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > keeps populated rows painted when a shared alignment axis becomes lane-local 113ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > preserves hidden lane memberships across visible lane-count changes 318ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > gates lane counts by usable evidence width and restores the preferred composed lanes 566ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > attaches resize observation after an empty list becomes populated 5ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > clamps the retained within-row anchor when a measured row shrinks 12ms
```


## Issue 688

**Let the Log Explorer timeline use the full investigation width.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/688)

**Main history.** [`efd2dc96`](https://github.com/chriscase/ContextDesk/commit/efd2dc96).

- The histogram/scrub target occupies the full timeline grid row; bucket/readout disclosure sits within that layout. Legend, coverage, status, keyboard seek, collapse, and Help remain. The full Timeline data disclosure was removed: the structural test explicitly expects “Timeline data” to be absent at `TimelineNavigator.test.tsx:451`. The replacement offers current-bucket detail rather than the prior full disclosure. See `desktop/src/components/logExplorer/TimelineNavigator.css:48–65,412–468`, `TimelineNavigator.tsx:914–1017,1125–1186,1377–1430` and `TimelineNavigator.test.tsx:180,218,379,435,1292`.
- **Owner proof:** open the seven-day 25k fixture in a native build at normal and ultrawide sizes and compare plot/scrubber edges against the center strip with disclosures opened/closed. Use keyboard and pointer to seek and show exact data/coverage; check narrow remains bounded and no toolbar control appeared.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > keeps controls inside a full-width track instead of reserving a side column 12ms
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > keeps the timeline on a full lane-strip row when adjacent disclosures can fit 26ms
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > previews range dragging without querying until the position is committed 22ms
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > is visible by default, collapses accessibly, and does no work while closed 58ms
```


## Issue 689

**Make Log Explorer rows payload-first by default.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/689)

**Main history.** [`746070ba`](https://github.com/chriscase/ContextDesk/commit/746070ba).

- A new profile defaults to Compact/Payload with payload-first column widths; legacy explicit choices remain, and the Rows trigger exposes emphasis. Full labels, Balanced and Metadata stay available, and the focus labels and inspector/authoritative original use the same event. See `desktop/src/components/logExplorer/LogExplorer.tsx:1240–1251,1596–1618,6040–6100,8100–8191`, `desktop/src/lib/logExplorer/columnWidths.ts:1–75` and `VirtualizedEventList.test.tsx:679,833`.
- **Owner proof:** launch a clean-profile package on 25k and 100k synthetic plain and structured data at narrow/normal widths; verify compact/payload defaults and more Message width with both rails open. Switch to Full/Balanced and Metadata, resize all four columns, check token focus and both inspector views, then quit/relaunch to verify explicit choices survive.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > starts new investigations with compact payload-first rows 128ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > keeps explicit metadata and field-emphasis choices inside Rows and persists them 347ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > uses a compact payload-first default without hiding complete provenance 6ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > resizes every event column by keyboard/pointer and supports auto-fit/reset 529ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > lazily reveals and copies the authoritative redacted original with fidelity notices 176ms
```


## Issue 693

**Main chat: attach one or more log corpora as governed context.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/693)

**Main history.** [`1c9b87bf`](https://github.com/chriscase/ContextDesk/commit/1c9b87bf), [`30c92fa8`](https://github.com/chriscase/ContextDesk/commit/30c92fa8).

- The single Add context control covers files/folders and one named corpus. Unlinked chats remain ordinary, tools-disabled and stale scope fail visibly, and attachment/detachment is host-first. See `desktop/src/components/SessionContextBar.tsx:309–358,401–500`, `desktop/src/hooks/useLinkedCorpusAttachment.ts:38–77` and `desktop/src-tauri/src/lib.rs:945–1018,14594–14661`.
- **Unmet:** simultaneous attachment/removal of several corpus IDs, scoped multi-corpus verification, provenance/caps across multi-corpus tool results, durable multi-corpus switching and isolation matrix, and corresponding Help/egress contract. Durable storage is one `Option<String>` at `crates/cd-core/src/sessions.rs:142,815`; the handbook explicitly plans broader scope at `docs/design/proven-methods/DETERMINISTIC_CONTEXT_ASSEMBLY.md:622`. The narrowly scoped tests at `desktop/src/components/SessionContextBar.test.tsx:129,185,209` establish the single-corpus slice.
The scoped `git log main --grep='#693\b'` returned no direct issue subject. The SHAs above were located by symbol or neighboring implementation.
**Focused local output** (selected passing cases).


```text
✓ src/hooks/useLinkedCorpusAttachment.test.tsx > useLinkedCorpusAttachment governed mutation > waits for host validation before advertising attached context 50ms
✓ src/components/SessionContextBar.test.tsx > SessionContextBar compact disclosure > attaches one imported corpus from the compact Add context dialog 351ms
✓ src/components/SessionContextBar.test.tsx > SessionContextBar compact disclosure > fails stale corpus context closed and dismisses Add context with Escape 194ms
```


## Issue 695

**Main chat: attach one governed log corpus as context.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/695)

**Main history.** [`1c9b87bf`](https://github.com/chriscase/ContextDesk/commit/1c9b87bf), [`30c92fa8`](https://github.com/chriscase/ContextDesk/commit/30c92fa8), [`07268a7d`](https://github.com/chriscase/ContextDesk/commit/07268a7d).

- **Production:** the compact Add context dialog offers files/folders and imported corpus selection. The chip shows availability/count and supports Explorer or detach. The governed mutation and turn preflight use durable identity and validate storage and capability before the provider; absence of a binding follows the ordinary route, and invalid scope fails visibly. See `desktop/src/components/SessionContextBar.tsx:309–358,401–500`, `desktop/src/hooks/useLinkedCorpusAttachment.ts:38–77`, and `desktop/src-tauri/src/lib.rs:945–1018,14594–14661`. Egress and the single-corpus limit are stated in `docs/design/proven-methods/DETERMINISTIC_CONTEXT_ASSEMBLY.md:263–285,572–576,622`.
- Tests cover selector choice, removal, stale/inactive UI, failed host validation and original citation navigation (`desktop/src/components/SessionContextBar.test.tsx:129–235`, `useLinkedCorpusAttachment.test.tsx:39–116`, `ChatPane.logCitations.test.ts:13–87`). The store has a persistence/isolation test at `crates/cd-core/src/sessions.rs:2260`. **Unverified:** one focused normal/narrow actual attached-chat interaction and the current full host path under missing/corrupt, tools-disabled and ordinary sibling cases together. Storage and mock UI results alone do not prove this regression matrix.
**Focused local output** (selected passing cases).


```text
✓ src/components/shell/ChatPane.logCitations.test.ts > persisted log citation routing (#698) > opens the citation's original corpus after detach or replacement 3ms
✓ src/hooks/useLinkedCorpusAttachment.test.tsx > useLinkedCorpusAttachment governed mutation > waits for host validation before advertising attached context 50ms
✓ src/components/SessionContextBar.test.tsx > SessionContextBar compact disclosure > attaches one imported corpus from the compact Add context dialog 351ms
✓ src/components/SessionContextBar.test.tsx > SessionContextBar compact disclosure > fails stale corpus context closed and dismisses Add context with Escape 194ms
✓ src/components/SessionContextBar.test.tsx > SessionContextBar compact disclosure > discloses and disables context controls while host validation is pending 91ms
```

Exact-main hosted test output, [CI job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

```text
test sessions::tests::linked_corpus_listing_migrates_legacy_metadata_and_honors_bound ... ok
test sessions::tests::linked_corpus_listing_uses_validated_metadata_without_loading_messages ... ok
test sessions::tests::linked_corpus_set_list_and_reopen ... ok
```


## Issue 698

**Chat citations: preserve corpus provenance across detach and relink.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/698)

**Main history.** [`30c92fa8`](https://github.com/chriscase/ContextDesk/commit/30c92fa8), [`07268a7d`](https://github.com/chriscase/ContextDesk/commit/07268a7d).

- Host-produced provenance is stamped on governed evidence; generic renderer saves preserve trusted metadata and legacy data fails closed. Both chats route through host exact-nav, keeping original corpus ID in detach/relink and producing visible unavailable/malformed outcomes. See `desktop/src-tauri/src/lib.rs:6865–6943,19596–19702,20631–20824`, `desktop/src/lib/citations.ts:186–255`, and `desktop/src/components/logExplorer/LinkedChatRail.tsx:1079–1134`.
- Current renderer tests cover original targeting after detach/replacement, typed event/template navigation, discarded/missing and legacy presentation at `desktop/src/components/shell/ChatPane.logCitations.test.ts:13–87` and `LinkedChatRail.test.tsx:1081,1178`. **Unverified:** host persistence/restart with colliding IDs in separate real corpus caches and ordinary message preservation on an executed host run. Existing host source tests at `desktop/src-tauri/src/lib.rs:19646,20674,20793` cover parts of that matrix; they were not run by the tauri-host CI gate.
**Focused local output** (selected passing cases).


```text
✓ src/components/shell/ChatPane.logCitations.test.ts > persisted log citation routing (#698) > opens the citation's original corpus after detach or replacement 3ms
✓ src/components/shell/ChatPane.logCitations.test.ts > persisted log citation routing (#698) > routes event and template through host exact-nav with string ids 2ms
✓ src/components/shell/ChatPane.logCitations.test.ts > persisted log citation routing (#698) > fails visibly when the original corpus was discarded 2ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > reveals same-corpus log_event citations and fails closed for legacy/malformed (#701/#698) 319ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > reveals same-corpus log_event citations and fails closed for legacy/malformed (#701/#698) 319ms
```


## Issue 700

**Log corpus IDs: enforce cache containment before opening storage.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/700)

**Main history.** [`5327ab88`](https://github.com/chriscase/ContextDesk/commit/5327ab88), [`9dbf8b60`](https://github.com/chriscase/ContextDesk/commit/9dbf8b60).

- The public open path validates ID grammar/canonical containment before opening mutable state and compares requested ID with persisted metadata. Import staging has a separate validated grammar. See `crates/cd-core/src/log_analysis/store.rs:714–821,1868–1900,2414–2569`. Exact-main core tests cover invalid IDs, out-of-root directory symlinks, mismatched metadata and valid generated/legacy IDs.

**Draft close comment for #700**

#700: The storage open path validates the identifier and canonical cache boundary, then checks persisted metadata before database initialization.

- Merged SHA: `5327ab885506e3c4ce765edbece9cbc6dc855f06`
- Merged SHA: `9dbf8b6038a89aae508356da19bf5754a281e3d9`

Exact-main hosted test output, [CI job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847).

```text
test log_analysis::store::tests::open_accepts_generated_and_safe_legacy_corpus_ids ... ok
test log_analysis::store::tests::open_rejects_metadata_id_mismatch_before_db_initialization ... ok
test log_analysis::store::tests::open_rejects_symlink_escape_before_db_initialization ... ok
test log_analysis::store::tests::open_rejects_unsafe_corpus_ids_before_db_initialization ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```


Adversarial: CONFIRMED — The cache containment tests challenged malformed identifiers, directory symlinks, metadata disagreement and valid generated/legacy IDs.

Agent: codex

Model: unknown

Handbook impact: none — reconciliation records current behavior and changes no product code.


## Issue 701

**Chat citations: do not route log evidence through the file reader.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/701)

**Main history.** [`0ecc1141`](https://github.com/chriscase/ContextDesk/commit/0ecc1141), [`07268a7d`](https://github.com/chriscase/ContextDesk/commit/07268a7d).

- **Original checklist satisfied in the renderer.** The real turn-completion hook classifies file/Help/log/malformed before dispatch. File reading occurs only for file locators, Help remains click-routed, and malformed locators show a visible error. See `desktop/src/hooks/useTurnController.ts:363–387` and `useTurnController.test.tsx:157–212`. Linked event clicks use the host-scoped exact reveal and legacy/malformed evidence fails closed at `desktop/src/components/logExplorer/LinkedChatRail.tsx:1079–1134`.
- **Follow-up residual:** [the maintainer comment](https://github.com/chriscase/ContextDesk/issues/701#issuecomment-5125954083) also requests temporary reveal/restore for a hidden event and dedicated wrong/missing interaction tests. In current Explorer the exact citation branch explicitly preserves filters and only reports “hidden by the current filters”; the separate bookmark reveal/restore control does not complete that citation click path. See `desktop/src/components/logExplorer/LogExplorer.tsx:3015–3034,4338` and `LogExplorer.test.tsx:4374`. Keep the follow-up open while recognizing the auto-read defect is fixed.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > reveals same-corpus log_event citations and fails closed for legacy/malformed (#701/#698) 319ms
✓ src/hooks/useTurnController.test.tsx > useTurnController completed citation routing (#701) > keeps governed evidence log_template:7 out of the workspace file reader 25ms
✓ src/hooks/useTurnController.test.tsx > useTurnController completed citation routing (#701) > keeps canonical Help citations on their existing click-routed path 25ms
✓ src/hooks/useTurnController.test.tsx > useTurnController completed citation routing (#701) > preserves automatic loading for ordinary file citations 36ms
✓ src/hooks/useTurnController.test.tsx > useTurnController completed citation routing (#701) > fails closed and visibly for malformed or unknown locator help://../secret 15ms
```


## Issue 703

**Log Explorer: keep panel collapse affordance clear of Investigation title.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/703)

**Main history.** [`16e1d11c`](https://github.com/chriscase/ContextDesk/commit/16e1d11c).

- The Investigation header reserves a distinct Collapse/Expand control with labels, focus and separate geometry; collapse/reopen does not reset the active Explorer state. See `desktop/src/components/logExplorer/EvidencePanel.tsx:568`, `desktop/src/components/logExplorer/LinkedChatRail.tsx:1915,1952`, and `LogExplorer.test.tsx:3020,3712,3802`. DOM interaction proves focus and view preservation, while physical overlap is a native acceptance criterion.
- **Owner proof:** open the 25k fixture with Investigation expanded at narrow and normal window widths. Verify readable title, visible focus and click target; collapse/reopen using keyboard and pointer and verify no unexpected horizontal clip or log viewport jump.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > collapses either side rail, preserves active filters, and restores focus 359ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > keeps compact rail controls, event rows, and timestamps keyboard focusable 177ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > keeps narrow logs primary with keyboard-safe filter and chat drawers 564ms
```


## Issue 704

**Log Explorer: keep variable-height deep rows measured and unclipped.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/704)

**Main history.** [`88c59788`](https://github.com/chriscase/ContextDesk/commit/88c59788), [`759d5251`](https://github.com/chriscase/ContextDesk/commit/759d5251), [`849670ec`](https://github.com/chriscase/ContextDesk/commit/849670ec).

- The measured list joins ResizeObserver measurements with row-height estimation/clamp and a stable within-row anchor; Align uses the maximum painted height across the shared slot. Measured heights are invalidated when widths, density, expansion, lane shape and excerpts change. Authoritative original is read by the inspector independently. See `desktop/src/components/logExplorer/VirtualizedEventList.tsx:417–430,532–607,688–741`, `LogExplorer.tsx:5291–5358,8100–8191`, and `VirtualizedEventList.test.tsx:328–445,482–553`.
- **Owner proof:** load the deterministic 25k and 100k inputs in a package. In Deep/Payload and Preview, put wrapped stack traces beside long unbroken JSON, resize each relevant column and change density, emphasis, lane count and expansion while paging both ways. Check complete last lines, no empty over-allocation and stable anchor; open Original (redacted) and compare the same event.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > remeasures wrapped payloads from painted content without clipping or blank maximum height 10ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > reports painted Align slot heights to the shared lane axis 5ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > clamps the retained within-row anchor when a measured row shrinks 12ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > lazily reveals and copies the authoritative redacted original with fidelity notices 176ms
```


## Issue 705

**Log Explorer: keep Find input concise and move guidance into contextual Help.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/705)

**Main history.** [`168753ec`](https://github.com/chriscase/ContextDesk/commit/168753ec).

- The input independently names itself **Find in logs**, renders `Find logs…` or `Regex…`, and opens the adjacent canonical Find-vs-Filter Help. Return remains wired to Find, and search paths still use bounded modes/navigation and Filter intersection. See `desktop/src/components/logExplorer/LogExplorer.tsx:6760–6789,6791–6849,6862–6901`, `desktop/src/lib/helpContent.ts:36` and rendered tests at `LogExplorer.test.tsx:3186,8488,9282,9432`.
- **Owner proof:** exact packaged Explorer at normal/narrow widths, enter a literal term, switch to bounded Regex, Return, navigate previous/next and recall history, then cancel one active search with a Filter applied. Show the short placeholders and use Tab/keyboard and pointer to open/dismiss Help with visible focus and unchanged surrounding rows.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > focuses Find with the platform find shortcut 105ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > navigates cursor-paged Find results without materializing every hit 274ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > reruns active Find inside a keyword Filter and ignores the stale unfiltered response 225ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > does not allow a late Find response to replace a newer query 200ms
```


## Issue 706

**Log Explorer: specify extensible time-series tracks aligned with log evidence.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/706)

**Main history.** [`8e9e1834`](https://github.com/chriscase/ContextDesk/commit/8e9e1834), [`bd2bab2f`](https://github.com/chriscase/ContextDesk/commit/bd2bab2f), [`4602df48`](https://github.com/chriscase/ContextDesk/commit/4602df48), [`6575b3e4`](https://github.com/chriscase/ContextDesk/commit/6575b3e4), [`330daf85`](https://github.com/chriscase/ContextDesk/commit/330daf85).

- The versioned schema and adapter at `docs/design/OPERATIONAL_METRIC_TRACKS.md:215–337,368–397` describe offset time, provenance, units, labels, thresholds, declared gaps and bounded sampling. The real renderer plots irregular samples at their timestamps, preserves declared gaps, uses separate scales and a shared log-domain cursor, supports three heights and resettable brush/zoom with finer range samples. See `desktop/src/components/logExplorer/OperationalMetricTracks.tsx:143–185,389–466,660–748`, `TimelineNavigator.tsx:1277–1368`, and the named component tests below. The older session-only residual is superseded by corpus-bound durable attachment keyed to digest, with replacement, corruption and removal tests at `TimelineNavigator.test.tsx:736–850`.
- **Residual:** the current controls globally show/hide tracks and select density, and the renderer maps stored series order. Independent per-track hide/reorder remains absent at `TimelineNavigator.tsx:972–988,1277–1297` and `OperationalMetricTracks.tsx:669–750`. The design contract accounts for bounded tool/context evolution at `docs/design/OPERATIONAL_METRIC_TRACKS.md:291–304,368–397`; a shipped tool/chat path for user-selected metric-range summaries, month-scale performance/qualification against those budgets and production data adapter round trip across the requested examples are **Unverified**.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > restores a durable metric attachment when the same corpus reopens 33ms
✓ src/components/logExplorer/OperationalMetricTracks.test.tsx > OperationalMetricTracks > keeps unlike units in separate stacked tracks with their own scales 71ms
✓ src/components/logExplorer/OperationalMetricTracks.test.tsx > OperationalMetricTracks > previews one shared pointer crosshair across every track 16ms
✓ src/components/logExplorer/OperationalMetricTracks.test.tsx > OperationalMetricTracks > plots irregularly timed samples without inventing a data gap 8ms
✓ src/lib/logExplorer/operationalMetrics.test.ts > operational metric rendering helpers > bounds dense data deterministically while retaining endpoints and spikes 11ms
✓ src/lib/logExplorer/operationalMetrics.test.ts > operational metric rendering helpers > selects only a zoomed source range before rendering finer detail 3ms
```


## Issue 707

**Log Explorer: offer informed responsive timeline workspace placement.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/707)

**Main history.** [`20647b1d`](https://github.com/chriscase/ContextDesk/commit/20647b1d), [`efd2dc96`](https://github.com/chriscase/ContextDesk/commit/efd2dc96).

- The current Explorer mounts Timeline in the lane strip above the grid (`desktop/src/components/logExplorer/LogExplorer.tsx:7646–7669`). Its accessible disclosure hides work on collapse (`TimelineNavigator.tsx:426–447,831–865)). A compact-side metrics renderer is testable in isolation, and `20647b1d` gates eligible time basis. Neither connects an Above/Beside placement control to the whole log and metrics timeline.
- **Unmet:** Auto/Above/Beside/Hidden chooser, reasoned previews/current mode, real evidence-width/lane/rail gate and disabled reason, shared Above/Beside timeline state/query, choice persistence and fallback/restore. Keyboard/Escape/focus/non-color picker, 1–4-lane/rail/resize and native tests remain **Unverified** at `OperationalMetricTracks.test.tsx:182–227` and `TimelineNavigator.test.tsx:180–275`.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > keeps the timeline on a full lane-strip row when adjacent disclosures can fit 26ms
✓ src/components/logExplorer/OperationalMetricTracks.test.tsx > OperationalMetricTracks > uses one shared renderer and interaction model in compact side presentation 23ms
✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > is visible by default, collapses accessibly, and does no work while closed 58ms
```


## Issue 709

**Linked Log Explorer chat is not persisted before its first turn.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/709)

**Main history.** [`f71b18e7`](https://github.com/chriscase/ContextDesk/commit/f71b18e7), [`7eda50eb`](https://github.com/chriscase/ContextDesk/commit/7eda50eb), [`07268a7d`](https://github.com/chriscase/ContextDesk/commit/07268a7d).

- The creation reservation calls the governed attach/mutate path before the first send and coalesces concurrent New/Send. The host validates corpus identity before creation, and generic saves cannot forge the durable link. See `desktop/src/components/logExplorer/LinkedChatRail.tsx:1136–1200,1306–1353`, `desktop/src-tauri/src/lib.rs:14594–14661,20214–20336,20462` and `LinkedChatRail.test.tsx:771,947,975`. Explorer component coverage at `LogExplorer.test.tsx:9521` drives create/send/persist/reopen. The diagnostic CI log does not execute the Tauri unit target.
- **Owner proof:** in packaged Explorer on a synthetic imported corpus, select a tools-enabled profile, choose New, and submit the first question through Return and, in a fresh session, Send. Confirm the turn gets past session lookup (provider failure stays distinct), session binds only the originating corpus and survives quit/reopen. In a separate invalid-corpus attempt verify no orphan appears.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > coalesces concurrent New and Send into one durable linked session (#709) 119ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > stops before the first turn when governed linked-chat creation fails 195ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > creates, sends, persists, and reopens a linked chat 287ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > auto-creates a linked chat for the first question and preserves keyboard composer behavior 199ms
```


## Issue 713

**Logs: export a privacy-reviewed portable diagnostic bundle.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/713)

**Main history.** [`5d6ecbe8`](https://github.com/chriscase/ContextDesk/commit/5d6ecbe8), [`e0493839`](https://github.com/chriscase/ContextDesk/commit/e0493839), [`81b32480`](https://github.com/chriscase/ContextDesk/commit/81b32480).

- Both Logs and active Explorer expose Export diagnostics. Logs retains only one replaceable failed-ingest diagnostic; successful and failed previews and active view omit log payloads/paths/model inventory. See `desktop/src/components/panes/LogPane.tsx:925–980,1678–1702,2320–2335`, `desktop/src/components/logExplorer/LogExplorer.tsx:6208–6227`, and `desktop/src-tauri/src/log_diagnostic_report.rs:373–459,614–778,901–946`. The preview uses the same bounded reviewed host artifact for copy/save; host save uses exclusive publication, and Help distinguishes diagnosis from corpus sharing (`desktop/src-tauri/src/lib.rs:10446–10533`, `desktop/src-tauri/src/log_diagnostics.rs:43–95`, `docs/help/log-analysis/log-explorer.md:500–542`).
- **Owner proof:** in a package, use a clean profile and a 25k synthetic corpus with an active filter/view, plus a deliberately failing synthetic import. From both Logs and Explorer compare preview with copied Markdown/saved Markdown or JSON, check data exclusion and note handling, cancel a save and try an existing destination; verify no overwrite. Confirm failed ingest publishes no corpus and a subsequent trial replaces/clears the transient diagnostic. The renderer tests below and host diagnostic module pass cover the automation, not OS dialogs.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > exports a bounded active-view diagnostic without payload, source, filter text, chats, or models 609ms
✓ src/components/panes/LogPane.test.tsx > LogPane > previews, copies, and safely saves privacy-bounded corpus diagnostics 443ms
✓ src/components/panes/LogPane.test.tsx > LogPane > previews, copies, and clears one failed-ingest diagnostic without publishing a corpus 297ms
✓ src/components/panes/LogPane.test.tsx > LogPane > replaces repeated failure evidence and clears it when a later import succeeds 110ms
✓ src/components/panes/LogPane.test.tsx > LogPane > clears a stale raw-ingest diagnostic when a package import attempt begins 25ms
```

Isolated host-module tests (preview/privacy and filesystem publication).

```text
test log_diagnostic_report::tests::host_scrubs_every_free_text_field_and_renders_exact_stored_preview ... ok
test log_diagnostics::tests::host_selected_path_publishes_atomically_and_leaves_no_sibling_temp ... ok
test log_diagnostics::tests::native_unix_no_replace_publication_never_clobbers_a_racing_destination ... ok
test log_diagnostics::tests::failed_ingest_and_active_view_json_are_detected_at_the_host_boundary ... ok
test result: ok. 22 passed; 0 failed; 0 ignored; 0 measured; 19 filtered out; finished in 0.03s
```


## Issue 728

**Log Explorer facets: show per-source severity distributions at a glance.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/728)

**Main history.** [`91724b65`](https://github.com/chriscase/ContextDesk/commit/91724b65), [`f2da353c`](https://github.com/chriscase/ContextDesk/commit/f2da353c).

- Top sources show a compact query-scoped severity glyph with precise percentage/count disclosures. Backend uses one bounded query, fixed bands, remainder-to-unknown and deterministic ordering; no per-source calls. Focus/hover, Escape/outside/scroll dismissal, false-zero avoidance and viewport clamp are covered. See `crates/cd-core/src/log_analysis/query.rs:2113–2168,5134`, `desktop/src/components/logExplorer/SourceSeverityGlyph.tsx:8–79` and `SourceSeverityGlyph.test.tsx:11–78`.
- **Unmet:** All sources rows in the catalog omit breakdown and count (`desktop/src/components/logExplorer/LogExplorer.tsx:7292–7303,7355–7364`); temporary evidence reveal explicitly hides the distributions (same file, line 7301), whereas AC asks for counts updated for that query. The grouping is bounded at 200 results, with actual index reliance/performance **Unverified** at `query.rs:2145–2155`. The SQL classifies the display `level`; mapped/inferred INFO compared with unparsed typed provenance under every format is **Unverified** at `query.rs:2149–2168`. Renderer theme coverage exists at `desktop/visual/source-severity.test.tsx:8–38`; native narrow/normal/wide and full inventory interaction remain **Unverified**.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/SourceSeverityGlyph.test.tsx > source severity glyph > opens labeled exact counts and percentages on hover and focus 337ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > clears prior severity aggregates when a filtered facet refresh fails 201ms
✓ src/components/logExplorer/SourceSeverityGlyph.test.tsx > source severity glyph > does not turn missing, mismatched or nonfinite counters into zeros 26ms
✓ src/components/logExplorer/SourceSeverityGlyph.test.tsx > source severity glyph > dismisses on Escape, outside click, scroll and resize without source selection 77ms
✓ src/components/logExplorer/SourceSeverityGlyph.test.tsx > source severity glyph > clamps a long-source popover inside a 240px viewport 13ms
```

Exact-main hosted test output, [CI job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847).

```text
test log_analysis::query::tests::source_severity_counts_cover_bands_and_every_event_filter ... ok
```

Headless Chromium renderer matrix remains **Unverified** in this environment.

```text
$ vitest run --config vitest.visual.config.ts visual/source-severity.test.tsx --reporter=verbose
Error: page.goto: Page crashed
      Tests  no tests
```


## Issue 730

**Log Explorer: eliminate flicker when infinite scroll swaps resident pages.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/730)

**Main history.** [`4cbda753`](https://github.com/chriscase/ContextDesk/commit/4cbda753), [`759d5251`](https://github.com/chriscase/ContextDesk/commit/759d5251), [`c03a0214`](https://github.com/chriscase/ContextDesk/commit/c03a0214).

- Current virtualization keeps a stable event/within-row anchor in a layout effect, bounds the resident list across both directions and retains prior evidence on slow/failing pages. Stale generation tests, edge tests and programmatic aligned scrolling exist at `desktop/src/components/logExplorer/VirtualizedEventList.tsx:532–607`, `VirtualizedEventList.test.tsx:155,300,328,583`, `LogExplorer.test.tsx:8159,8289` and `desktop/src/lib/logExplorer/residentWindow.test.ts:31–112`.
- **Concrete gap:** the footer is conditionally inserted when paging starts and uses flex layout/padding rather than a geometry-invariant overlay (`desktop/src/components/logExplorer/LogExplorer.tsx:7988–8012`, `desktop/src/styles/components/log-explorer.css:644–662`). **Unverified:** a browser-frame trace with slow/failed consecutive bidirectional responses, measured adjacent Deep/expanded heights, head/tail eviction and timeline cursor/range committed with the resident window. Review `VirtualizedEventList.tsx:532–607` and `LogExplorer.tsx:7940–7951`; component slices do not rule out one-frame spacer/remount or prove full-layout-cycle instrumentation. Native 100k normal/high-velocity wheel/trackpad in both directions, filters and Follow/Align remains **Unverified**.
The scoped `git log main --grep='#730\b'` returned no direct issue subject. The SHAs above were located by symbol or neighboring implementation.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > preserves a stable event pixel anchor across prepend and head eviction 35ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > uses content-aware variable row offsets when preserving the anchor 11ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > keeps a paging failure local to its lane and retries without clearing evidence 131ms
✓ src/lib/logExplorer/residentWindow.test.ts > residentWindow > stays bounded and gap-free while alternating both paging directions 17ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > invalidates a late paging response when filters start a new generation 121ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > requests older and newer pages when the viewport reaches either edge 105ms
```


## Issue 732

**First run: optionally seed a packaged Log Explorer demo corpus.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/732)

**Main history.** [`4e24e4e9`](https://github.com/chriscase/ContextDesk/commit/4e24e4e9), [`1a8935c4`](https://github.com/chriscase/ContextDesk/commit/1a8935c4), [`864f163a`](https://github.com/chriscase/ContextDesk/commit/864f163a), [`a106613d`](https://github.com/chriscase/ContextDesk/commit/a106613d).

- Optional start/skip, description, progress/Cancel/failure/Retry, browser unavailability and idempotent routing to Logs are exercised in `desktop/src/components/launch/PreLaunchScreen.test.tsx` under “optional first-run demo corpus.” Actual host validation matches files before triggering ordinary bounded ingest, then verifies the managed corpus before marking installed; the config maps only the import tree. See `desktop/src-tauri/tauri.conf.json:51`, `desktop/src-tauri/src/lib.rs:9759–9950,11237–11515`, and `docs/help/log-analysis/demo-datasets.md:35–60`. The Node guard run below independently checks checked-in bytes, mapping and fixture isolation.
- **Owner proof:** on the exact package from main, use a new clean profile, skip once, reopen pre-launch, choose Install demo log corpus, then cancel/retry and finish. Verify bundled resource maps to 10 inputs/25,000 events without checkout dependency, truth or metrics, no duplicate on repeat/relaunch and no existing user corpus replaced. Enter Logs and open the installed Explorer. Record the package name/platform, SHA and progress/cancel outcomes.
**Focused local output** (selected passing cases).


```text
✓ src/components/launch/PreLaunchScreen.test.tsx > optional first-run demo corpus (#732) > defaults to skip and preserves the existing Enter-app path 396ms
✓ src/components/launch/PreLaunchScreen.test.tsx > optional first-run demo corpus (#732) > does not block entry when selected, then shows real progress and blocks only while running 413ms
✓ src/components/launch/PreLaunchScreen.test.tsx > optional first-run demo corpus (#732) > requests cancellation through the ordinary ingest cancel path 219ms
✓ src/components/launch/PreLaunchScreen.test.tsx > optional first-run demo corpus (#732) > handles the idempotent already-installed result and routes Enter to Logs 161ms
✓ src/components/launch/PreLaunchScreen.test.tsx > optional first-run demo corpus (#732) > renders browser unavailability honestly without blocking entry 89ms
✓ src/components/launch/PreLaunchScreen.test.tsx > optional first-run demo corpus (#732) > keeps the full optional flow operable at narrow, normal, and wide widths 401ms
```

Offline packaging/manifest guard.

```text
$ node --test scripts/check_packaged_demo_manifest.test.mjs
✔ the checked-in host manifest matches the checked-in fixture exactly (77.736198ms)
✔ a one-byte mutation is rejected (21.444359ms)
✔ truncation is rejected (1.288088ms)
✔ same-name replacement with different content is rejected (11.751333ms)
✔ an extra packaged file is rejected (1.154236ms)
✔ a symlinked fixture entry is rejected (1.085884ms)
✔ packaging evaluator truth or metrics is rejected (4.256658ms)
ℹ pass 14
ℹ fail 0
```


## Issue 733

**Host test: track linked preflight helper instead of stale inline guard name.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/733)

**Main history.** [`b4e1a69b`](https://github.com/chriscase/ContextDesk/commit/b4e1a69b), [`bea0ff33`](https://github.com/chriscase/ContextDesk/commit/bea0ff33).

- The stale source-order test was replaced by `startup_host_tests::linked_tools_disabled_preflight_validates_corpus_before_refusal_and_precedes_host_readiness` at `desktop/src-tauri/src/lib.rs:19807`. It checks the real helper's refusal against missing/corrupt/valid fixtures and binds structural ordering before both fallback construction and ordinary readiness. The corpus lookup precedes the tools check at `lib.rs:945–1018`; the change in `bea0ff33` modifies the test rather than weakening production gating.
- **Unverified:** the issue explicitly requires the exact test and broad Tauri library suite to pass. The hosted Tauri gate runs fmt/clippy/check and does not run library tests (`.github/workflows/ci.yml:976–1018`). The local attempt is recorded under Verification scope. Until a real library-test result exists, the structural and behavioral assertions are evidence of the fix rather than evidence that this acceptance criterion passes.

## Issue 736

**Log Explorer: place the start-of-results boundary above lane rows.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/736)

**Main history.** [`0defd9e6`](https://github.com/chriscase/ContextDesk/commit/0defd9e6).

- The start live region precedes `VirtualizedEventList`, with per-lane accessible label. End/loading/retry remain below. The rendered interaction test asserts document order, not source strings; automatic both-edge paging and isolation remain covered. See `desktop/src/components/logExplorer/LogExplorer.tsx:7876–7892,7963–8012` and `LogExplorer.test.tsx:2230,8114–8157,8159`.
- **Owner proof:** native Explorer on a synthetic corpus with multiple result pages, first 1L then 2L with different source groups. Scroll to start/end and trigger a load/retry. Verify Start is above the correct rows, lower status belongs to its lane, and both lanes still page automatically.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > places the start boundary above the lane event viewport 55ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > labels exact matched-range boundaries without inert paging controls 112ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > keeps a paging failure local to its lane and retries without clearing evidence 131ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > uses row-only pagination in both directions without recounting 332ms
```


## Issue 737

**Log Explorer: keep Find busy and cancellation state truthful.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/737)

**Main history.** [`9ffe42e4`](https://github.com/chriscase/ContextDesk/commit/9ffe42e4), [`13e5c0ef`](https://github.com/chriscase/ContextDesk/commit/13e5c0ef).

- Search and context-location phases are separate. Terminal search retires Cancel before seeking; term/mode/filter changes fence both phases, and unmount cancels its exact active request once. Cancellation intent is recorded before asynchronous acknowledgement. See `desktop/src/components/logExplorer/LogExplorer.tsx:1373,1578–1587,3161–3370,3450–3486,6800–6839`. Rendered tests drive search, Cancel, next page, and late outcomes while preserving the old rows, caps, highlighting and filtered result scope (`LogExplorer.test.tsx:8488,8976–9479`).

**Draft close comment for #737**

#737: Find now shows separately when it can cancel a backend search and when it is locating a result already returned by the host. Term, mode and filter changes invalidate the old operation, and unmount cancels only an active search.

- Merged SHA: `9ffe42e46a170660b166e36bbcc5be118d89dc52`
- Merged SHA: `13e5c0efdbda4de148921956a132a4d08df1c447`

Local Vitest, production component with deferred synthetic IPC responses.

```text
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > retires backend cancellation before locating a nonresident Find match 123ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > clears Find-owned state and ignores a late search response when the term changes 375ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > ignores a late Find neighborhood after the match mode changes 265ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > cancels one active backend Find request when Explorer unmounts 77ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > uses the locating phase when cursor pagination reveals a nonresident match 166ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > cancels an in-flight Find without replacing the previous visible results 123ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > allows cancellation to be retried when the backend request is not registered yet 109ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > reruns active Find inside a keyword Filter and ignores the stale unfiltered response 225ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > does not locate a late result when cancellation acknowledgement (true) races backend retirement 240ms
 Test Files  43 passed (43)
      Tests  584 passed (584)
```


Adversarial: CONFIRMED — Open Filters → Find, enter a term, click Find and then Next for a nonresident result. The rendered assertions observe 0 Cancel controls and 0 cancellation calls while “result page ready · locating match” is visible (LogExplorer.test.tsx:9002–9014), then “Match 2 of 2” with 1 resident result identity (lines 9241–9252). Cancelling a deferred search and racing host acknowledgement left 0 late target rows and exactly 1 cancel call (lines 9255–9275).

Agent: codex

Model: unknown

Handbook impact: none — reconciliation records current behavior and changes no product code.


## Issue 738

**Diagnostic export: neutralize active Markdown in user-controlled fields.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/738)

**Main history.** [`81b32480`](https://github.com/chriscase/ContextDesk/commit/81b32480).

- The trusted report builder re-redacts free text and neutralizes punctuation when rendering Markdown, leaving trusted structure and structured JSON intact. This covers note, corpus label, statuses, examples and suppression annotations. The host uses the stored preview and maintains platform no-clobber behavior. See `desktop/src-tauri/src/log_diagnostic_report.rs:373–459,901–946,946–1336,1617–1714`, `desktop/src-tauri/src/log_diagnostics.rs:43–95` and `desktop/src-tauri/src/lib.rs:10499–10533`. The actual source modules' tests below exercise Markdown and JSON, redaction and atomic publication; renderer tests cover preview/copy/save and cancel interaction.

**Review note (2026-12-16).** The test run below compiled the host modules in an out-of-repo crate (`../diagnostic-host-probe`), so it is not proof for the shipped crate. Hosted CI does not run `desktop/src-tauri` tests. The verdict is DONE-EXCEPT-OWNER-PROOF until `cargo test log_diagnostic` passes in `desktop/src-tauri` on the owner Mac.

**Draft close comment for #738**

#738: Host-rendered diagnostic Markdown neutralizes user-controlled Markdown while preserving safe literal text, structured JSON and the reviewed preview. The existing save path still refuses to overwrite an existing destination.

- Merged SHA: `81b3248034c97f09775d68c20dcaba91554a9fb8`

Local isolated host-module test run.

```text
$ cargo test --offline --manifest-path ../diagnostic-host-probe/Cargo.toml -j 1 log_diagnostic
test log_diagnostic_report::tests::host_markdown_neutralizes_active_content_without_changing_json_values ... ok
test log_diagnostic_report::tests::markdown_literal_neutralizes_ascii_syntax_and_encoded_delimiters ... ok
test log_diagnostic_report::tests::host_scrubs_every_free_text_field_and_renders_exact_stored_preview ... ok
test log_diagnostics::tests::native_unix_no_replace_publication_never_clobbers_a_racing_destination ... ok
test result: ok. 22 passed; 0 failed; 0 ignored; 0 measured; 19 filtered out; finished in 0.03s
```
Local renderer output.

```text
✓ src/components/panes/LogPane.test.tsx > LogPane > previews, copies, and safely saves privacy-bounded corpus diagnostics 443ms
✓ src/components/panes/LogDiagnosticDialog.test.tsx > LogDiagnosticDialog short-height layout > uses one keyboard-scrollable body while header and primary actions stay outside it 207ms
```


Adversarial: CONFIRMED — The checked-in tests vary active markup and multiline input, compare JSON with the reviewed values, and check atomic no-replace behavior. Preview, copy and save were exercised in the renderer interaction.

Agent: codex

Model: unknown

Handbook impact: none — reconciliation records current behavior and changes no product code.


## Issue 739

**Packaged demo: verify the exact bundled fixture before publication.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/739)

**Main history.** [`864f163a`](https://github.com/chriscase/ContextDesk/commit/864f163a), [`a106613d`](https://github.com/chriscase/ContextDesk/commit/a106613d).

- The host verifies normalized paths, lengths and digests, rejects unknown/missing/mutated/symlinked inputs and validates source/event counts before activating a managed corpus. Cancellation, scoped cleanup and repeat handling are explicit. See `desktop/src-tauri/src/lib.rs:9616–9620,9759–9901,9940–9950,11237–11515` and `desktop/src-tauri/tauri.conf.json:51`. The guard validates the real fixture and excludes sibling evaluator/metric directories. Help limits the manifest claim to fixture identity (`docs/help/log-analysis/demo-datasets.md:46–58`).
- **Unverified:** post-ingest source/event mismatches and atomic cleanup/idempotency under a real executed Tauri suite. The named tests exist at `desktop/src-tauri/src/lib.rs:18420,18468,18501`, but the Node proof is a packaging/fixture guard and the hosted Tauri CI gate does not run host unit tests. This report therefore leaves the at-publication half open for verification.
**Focused local output** (selected passing cases).


```text
✓ src/components/panes/HelpDemoDatasets.test.tsx > rendered demo-dataset Help (#715) > keeps first-run Help explicit about opt-in, progress, idempotency, and truth isolation 2ms
```

Offline packaging/manifest guard.

```text
$ node --test scripts/check_packaged_demo_manifest.test.mjs
✔ the checked-in host manifest matches the checked-in fixture exactly (77.736198ms)
✔ a one-byte mutation is rejected (21.444359ms)
✔ truncation is rejected (1.288088ms)
✔ same-name replacement with different content is rejected (11.751333ms)
✔ an extra packaged file is rejected (1.154236ms)
✔ a symlinked fixture entry is rejected (1.085884ms)
✔ packaging evaluator truth or metrics is rejected (4.256658ms)
ℹ pass 14
ℹ fail 0
```


## Issue 745

**Linked log chat: make general triage effective on 250k+ corpora.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/745)

**Main history.** [`76994b90`](https://github.com/chriscase/ContextDesk/commit/76994b90), [`807400ce`](https://github.com/chriscase/ContextDesk/commit/807400ce), [`7d0f7518`](https://github.com/chriscase/ContextDesk/commit/7d0f7518).

- Current host builds a bounded brief before the first provider call, pins corpus/suppression revisions, stages validated retrieval and gets a typed result or failure. Exact-main scripted and unit results below exercise bounded brief/typed answer, prefixed rare severe reserve, structured facts and retry/capability isolation. Product boundary and privacy scope are in `crates/cd-core/src/tool_host.rs:2799–2828,3105–3158` and `docs/help/log-analysis/log-explorer.md:374–495`. The [#803 receipt](https://github.com/chriscase/ContextDesk/issues/745#issuecomment-5131507879) records historical literal 250k synthetic evidence, separately from this main.
- **Unmet:** the [latest owner follow-up](https://github.com/chriscase/ContextDesk/issues/745#issuecomment-5229104904) identifies the concrete degraded projection. On a non-cancellation correlation error the host emits `correlation_error`, then still puts the raw fallback `error_event_count` in `episode_adjusted_count` when projection is absent (`tool_host.rs:2814–2822,3126–3141`). It also needs an exact packaged synthetic 250k tools-enabled turn where the provider deepens the host brief with bounded validated tool evidence and returns sourced output or a visible typed failure. Record the capability, result and error surface separately from synthetic/model-free tests; keep private data and model names out.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > shows deterministic broad-triage preparation and bounded completion 25ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > persists and visibly surfaces a tools-disabled linked result 65ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > ends streaming, keeps a host-readiness error visible, and permits retry 71ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > preserves governed evidence and retries synthesis without another user turn or retrieval 66ms
```

Exact-main hosted test output, [CI job 141086834856](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834856).

```text
test scripted_broad_triage_turn_exposes_brief_and_accepts_typed_v1_answer ... ok
test result: ok. 18 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 7.54s
```

Exact-main hosted test output, [CI job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

```text
test tool_host::tests::broad_triage_prefixed_cause_cannot_evict_rare_error_candidate ... ok
test tool_host::tests::broad_triage_stages_lead_with_correlated_support_but_not_support_or_unknown_groups ... ok
```


## Issue 767

**UI polish: align reading surfaces and harden focus and target accessibility.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/767)

**Main history.** [`3211a80e`](https://github.com/chriscase/ContextDesk/commit/3211a80e), [`702d6650`](https://github.com/chriscase/ContextDesk/commit/702d6650).

- Shared typography definitions, shared centered chat measure, metric label surface/accent focus, Help code focus and forced-colors CSS are present. See `desktop/src/styles/tokens.css:38–56`, `handbook.css:119–158`, `help.css:375–394`, `base.css:149–176`, `components/chat.css:1–15,573–589,696–712`, and `desktop/src/components/logExplorer/OperationalMetricTracks.css:110–155,451–471`. Current tests show common measure/gutters, focus-style rules and keyboard tab traversal.
- **Unverified:** computed monotonic h1–h4 size, real centered edges of transcript/shelf/composer at 1440px, 8px metric label clearance and no series occlusion, actual forced-colors focus on all interactive targets (including first/last pane tabs and virtualized rows), and every small button/timeline control reaching 24×24 at 90/100/110% without altering status/compact density. Existing tests at `desktop/src/styles/chatMeasure.test.ts:78–130`, `OperationalMetricTracks.test.tsx:604`, `desktop/visual/log-explorer.test.tsx:1073` exercise narrower subsets. Five-theme/compact layout coverage is also **Unverified** for the full combined matrix.
**Focused local output** (selected passing cases).


```text
✓ src/components/logExplorer/OperationalMetricTracks.test.tsx > OperationalMetricTracks > uses the app accent for focus and preserves high-contrast chart roles 0ms
✓ src/styles/chatMeasure.test.ts > chat input-stack alignment (#699, #767) > transcript, context shelf, and composer resolve one shared measure 137ms
✓ src/styles/chatMeasure.test.ts > chat input-stack alignment (#699, #767) > the transcript scrollport and the composer dock use equal inline gutters 36ms
✓ src/components/shell/mainWindowA11y.test.tsx > archive scope tabs are reachable by keyboard > supports Home and End across the scope tabs 33ms
```


## Issue 797

**Log Explorer: synchronize followed lane scrolling without visible catch-up.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/797)

**Main history.** [`c03a0214`](https://github.com/chriscase/ContextDesk/commit/c03a0214), [`d3daa8ed`](https://github.com/chriscase/ContextDesk/commit/d3daa8ed).

- Under Align, the source handler imperatively fans its scroll offset out to every registered port in the same task, echo-suppressed, and initializes remounted ports. Independent retains its own scroll path. This avoids the previous React post-commit catch-up for resident data while paging remains a backend operation. See `desktop/src/lib/logExplorer/linkedScrollCoordinator.ts:19–78`, `desktop/src/components/logExplorer/VirtualizedEventList.tsx:450–500`, `LogExplorer.tsx:7891–7905` and `LogExplorer.test.tsx:7159`. The [historical package receipt](https://github.com/chriscase/ContextDesk/issues/797#issuecomment-5130471332) recorded artifact identity and left same-frame observation pending.
- **Owner proof:** in an exact packaged app with a sparse/busy 25k or 100k synthetic corpus, configure at least two wall-clock lanes with visible gaps. In Align drive each leader by wheel, trackpad, scrollbar, keyboard and a programmatic reveal. Observe/capture simultaneous resident scrolling with no echo or fight; repeat in Independent to verify isolation. Separately record backend edge-page wait without treating it as resident sync lag.
**Focused local output** (selected passing cases).


```text
✓ src/lib/logExplorer/linkedScrollCoordinator.test.ts > linkedScrollCoordinator > synchronizes either leader immediately without rebroadcasting echoes 11ms
✓ src/components/logExplorer/VirtualizedEventList.test.tsx > VirtualizedEventList > synchronizes a programmatic reveal through the resident lane coordinator 112ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > aligns wall-clock lanes on shared virtual rows with explicit empty cells and synchronized scroll 357ms
✓ src/lib/logExplorer/linkedScrollCoordinator.test.ts > linkedScrollCoordinator > keeps one-pixel tolerance from creating scroll fights 0ms
```


## Issue 813

**Timezone resolution: apply one reviewed declaration across unresolved source groups.** [Issue and comments](https://github.com/chriscase/ContextDesk/issues/813)

**Main history.** [`6124d339`](https://github.com/chriscase/ContextDesk/commit/6124d339), [`ab589786`](https://github.com/chriscase/ContextDesk/commit/ab589786), [`57d5feff`](https://github.com/chriscase/ContextDesk/commit/57d5feff), [`8b546248`](https://github.com/chriscase/ContextDesk/commit/8b546248), [`b5a7fe0b`](https://github.com/chriscase/ContextDesk/commit/b5a7fe0b), [`24537aab`](https://github.com/chriscase/ContextDesk/commit/24537aab).

- **Shipped since the comments:** successful reviewed import shows a non-blocking TimeReviewCard with default-all unresolved scope, explicit IANA choice, deterministic format/reason groups, bounded auto-preview before commit, queued Apply, atomic multi-source publish, active scope/Change/Undo, and **Decide later**. Time-revision events refresh existing Explorer windows. See `desktop/src/components/importFlow/ImportFlow.tsx:589`, `TimeReviewCard.tsx:92–124,207–342`, `importFlowState.ts:478–519`, `desktop/src/components/panes/LogPane.test.tsx:3588`, `desktop/src/components/logExplorer/LogExplorer.test.tsx:1029`, and `crates/cd-core/src/log_analysis/timezone_application.rs:732`. Help describes that path at `docs/help/log-analysis/log-analysis-pipeline.md:112–127`.
- **Unmet:** Explorer is still source-by-source via `LogTimezoneStatus` in `desktop/src/components/logExplorer/ExplorerTimeResolutionDialog.tsx:137–159`, so there is no same grouped workflow/active group scope with Review exceptions there. The import exception UI toggles entire groups without individual source selection in the card (`TimeReviewCard.tsx:442–477`). Current totals aggregate DST/rejections as remaining and the card has no explicit per-source local sample/instant/fold-gap breakdown nor separately tested contradictory explicit-time evidence (`TimeReviewCard.tsx:207–225,408–477`). The in-progress apply has visible status and an error/retry route, with definitive user cancellation during the host commit **Unverified** at `TimeReviewCard.tsx:240–278,380–435`. Event Inspector retains original local evidence and provides Resolve time at `LogExplorer.tsx:8100–8165`; an actionable Timeline-local entry and complete active scope inspection after reopening are **Unverified** at `LogExplorer.tsx:7656–7698`. Exact native large multi-file plus one deliberate exception on both entry paths and screen-reader/keyboard review remain **Unverified**. The older picker opacity issue was addressed in `8219b117`, with the earlier partial native receipt at [issue comment 5134229849](https://github.com/chriscase/ContextDesk/issues/813#issuecomment-5134229849).
**Focused local output** (selected passing cases).


```text
✓ src/components/panes/LogPane.test.tsx > LogPane time-revision refresh signalling (#875) > broadcasts once per apply and once per undo, and never re-runs the import 244ms
✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > external time-revision refresh (#875) > re-reads summary and rows when a timezone apply happens outside this Explorer 250ms
✓ src/components/importFlow/ImportFlow.test.tsx > ImportFlow timezone tail > shows the corpus-wide time card only when sources are unresolved 184ms
✓ src/components/importFlow/TimeReviewCard.test.tsx > TimeReviewCard > applies atomically, shows the scope chip, and undo returns to order-only 433ms
✓ src/components/importFlow/TimeReviewCard.test.tsx > TimeReviewCard > excluding a group scopes Apply to the remaining sources 110ms
✓ src/components/importFlow/TimeReviewCard.test.tsx > TimeReviewCard > Decide later dismisses without applying anything 73ms
```

Exact-main hosted test output, [CI job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847).

```text
test log_analysis::timezone_application::tests::multi_source_apply_is_one_atomic_revision_and_fails_whole_on_any_stale_token ... ok
```


## Closure handling

The draft comments are prepared for owner review under
`docs/CLOSE_PROOF.md:15–68`. When the owner closes an issue with a draft comment,
the corresponding draft attribution labels are `agent:codex` and
`model:unknown`. The audit branch records the evidence only.
