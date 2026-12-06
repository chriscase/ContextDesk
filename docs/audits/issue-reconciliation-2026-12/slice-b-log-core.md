# Issue reconciliation 2026-12 · Slice B (log core)

Audited `main` at [`9eb5c68d999f87de94a9e5afd04c432d962e3f5c`](https://github.com/chriscase/ContextDesk/commit/9eb5c68d999f87de94a9e5afd04c432d962e3f5c), tree `296b169e636c216a8c9018827f3da1c46b49dd2d`. The history check followed `git fetch --unshallow origin`. `git rev-parse --is-shallow-repository` returned `false`.

The issue and comment links below identify the requested criteria. Comment counts matched GitHub issue metadata for all 34 reads. The workspace GitHub CLI reported `To get started with GitHub CLI, please run: gh auth login`, so issue bodies and all comment pages were retrieved through the GitHub connector. Review order follows the checklist, relevant production entry point, implementation history and focused test evidence. The status convention follows `docs/ISSUE_HONESTY.md:5–25`, `docs/CLOSE_PROOF.md:7–68` and the current living backlog at `docs/design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md:3–8,23–33,50–51`.

Rust excerpts labeled hosted came from the audited SHA’s [CI run 46176283874](https://github.com/chriscase/ContextDesk/actions/runs/46176283874). Each result summary covers the recorded test binary or shard. Desktop excerpts labeled local used the checked-out source and installed packages from the offline npm cache. A hosted test marked `ignored` provides no runtime or performance observation. Native packaged acceptance remains **Unverified** unless the issue section cites a specific prior native observation.

Local Rust build attempts hit the missing D-Bus development package metadata and then a full shared target filesystem. The isolated offline retry remained in bundled DuckDB compilation. Local test execution is **Unverified** for those Rust commands. The workspace compile and test results in this report come from the exact-main hosted jobs. Local checks returned `check_design_handbook: OK` and `check_help_corpus: OK`.

## Summary

| Issue | Title | Verdict | Evidence on main | What is left |
| --- | --- | --- | --- | --- |
| [#359](#issue-359) | Template embedding: local ONNX (fastembed) default + cloud opt-in, content-hash cached | PARTIAL | [`b398c782`](https://github.com/chriscase/ContextDesk/commit/b398c782), [`17b6a4ea`](https://github.com/chriscase/ContextDesk/commit/17b6a4ea) | Trusted per-corpus cloud consent and offline cold-start proof |
| [#532](#issue-532) | Investigation workspace: evidence bookmarks, collaborative notes, and cited reports | PARTIAL | [`b60f233c`](https://github.com/chriscase/ContextDesk/commit/b60f233c), [`25194b5a`](https://github.com/chriscase/ContextDesk/commit/25194b5a) | Complete portable case and collaborative notebook, report lifecycle and native workflow |
| [#542](#issue-542) | Extend Log Lab with long-duration, behavior-rich scale profiles | PARTIAL | [`8952904f`](https://github.com/chriscase/ContextDesk/commit/8952904f), [`5216366a`](https://github.com/chriscase/ContextDesk/commit/5216366a) | Packaged bidirectional 100k and long-duration matrix with measurements |
| [#601](#issue-601) | Chat: deterministically assemble cross-source evidence before AI synthesis | PARTIAL | [`ac87bf87`](https://github.com/chriscase/ContextDesk/commit/ac87bf87) | Packaged cross-source walkthrough and real provider proof; complete combined budget/failure proof |
| [#646](#issue-646) | Add persistent Findings walkthrough to the Investigation workspace | PARTIAL | [`257d016f`](https://github.com/chriscase/ContextDesk/commit/257d016f), [`316ea0a7`](https://github.com/chriscase/ContextDesk/commit/316ea0a7) | Full detector and finding lifecycle proof, native 25k/100k accessibility matrix |
| [#649](#issue-649) | Linked chat: make multi-round provider deadlines phase-aware and evidence-preserving | DONE-EXCEPT-OWNER-PROOF | [`ae84dc67`](https://github.com/chriscase/ContextDesk/commit/ae84dc67), [`831b3a13`](https://github.com/chriscase/ContextDesk/commit/831b3a13) | Packaged slow-local zero-prep retrieval, cancellation and synthesis-only retry |
| [#650](#issue-650) | Linked chat: one Ollama model must not disable tools for sibling models | DONE-EXCEPT-OWNER-PROOF | [`17ebd213`](https://github.com/chriscase/ContextDesk/commit/17ebd213), [`f656b470`](https://github.com/chriscase/ContextDesk/commit/f656b470) | Packaged Mistral → rejected Dolphin → successful Mistral sequence |
| [#656](#issue-656) | Investigation foundation: durable manual findings, evidence sets, cited notes, and reversible views | PARTIAL | [`30c99579`](https://github.com/chriscase/ContextDesk/commit/30c99579), [`ab1bab1a`](https://github.com/chriscase/ContextDesk/commit/ab1bab1a), [`257d016f`](https://github.com/chriscase/ContextDesk/commit/257d016f) | Exact restore failure paths and native selection/preview/restore/relaunch matrix |
| [#667](#issue-667) | Log Explorer: pluggable correlated time-series signal tracks | PARTIAL | [`330daf85`](https://github.com/chriscase/ContextDesk/commit/330daf85), [`20647b1d`](https://github.com/chriscase/ContextDesk/commit/20647b1d) | Extensible track controls, counter/reset semantics, evidence links and scale proof |
| [#668](#issue-668) | Linked log chat: first-class reported-time incident windows | PARTIAL | [`2b9f9c5d`](https://github.com/chriscase/ContextDesk/commit/2b9f9c5d), [`b0c29766`](https://github.com/chriscase/ContextDesk/commit/b0c29766) | Reported-around capture, uncertainty, durable evidence context and native proof |
| [#670](#issue-670) | Log ingest: explicit timestamp provenance, timezone normalization, and clock-quality alignment | PARTIAL | [`b0c29766`](https://github.com/chriscase/ContextDesk/commit/b0c29766), [`933ec7fe`](https://github.com/chriscase/ContextDesk/commit/933ec7fe), [`20647b1d`](https://github.com/chriscase/ContextDesk/commit/20647b1d), [`355aff81`](https://github.com/chriscase/ContextDesk/commit/355aff81) | Lossless subsecond storage, separate axes, reference year and full preview/native proof |
| [#671](#issue-671) | Log Explorer: durable, auditable noise-suppression rules | PARTIAL | [`4b6fc6f5`](https://github.com/chriscase/ContextDesk/commit/4b6fc6f5), [`0cd1bb4a`](https://github.com/chriscase/ContextDesk/commit/0cd1bb4a), [`1fd4b7f0`](https://github.com/chriscase/ContextDesk/commit/1fd4b7f0) | General predicate coverage and full audit/scale/accessibility matrix |
| [#672](#issue-672) | search_logs: expose bounded reported-time window parameters | DONE-ON-MAIN | [`2b9f9c5d`](https://github.com/chriscase/ContextDesk/commit/2b9f9c5d) | None for the bounded search tool |
| [#673](#issue-673) | Log Explorer: preserve and reveal authoritative original event representation | PARTIAL | [`92a68e2f`](https://github.com/chriscase/ContextDesk/commit/92a68e2f), [`769f85b1`](https://github.com/chriscase/ContextDesk/commit/769f85b1) | Literal cross-format and native inspector/copy/theme proof |
| [#676](#issue-676) | Log ingest: preserve bounded Original (redacted) event records | DONE-ON-MAIN | [`92a68e2f`](https://github.com/chriscase/ContextDesk/commit/92a68e2f) | None for the core storage scope |
| [#690](#issue-690) | Log analysis: versioned cross-corpus application baselines | NOT-STARTED | No issue-number hit or matching cross-corpus implementation in the examined main history | Implement named, reviewed, immutable application baselines |
| [#712](#issue-712) | Log ingest: safely recurse bounded nested archive bundles | DONE-ON-MAIN | [`e058f3fa`](https://github.com/chriscase/ContextDesk/commit/e058f3fa), [`fc9f3bde`](https://github.com/chriscase/ContextDesk/commit/fc9f3bde), [`0978cb2d`](https://github.com/chriscase/ContextDesk/commit/0978cb2d) | None for nested raw ZIP import |
| [#725](#issue-725) | Multi-model pipeline: explicit role bindings and governed orchestration | PARTIAL | [`26966936`](https://github.com/chriscase/ContextDesk/commit/26966936), [`a7528699`](https://github.com/chriscase/ContextDesk/commit/a7528699), [`50c703c0`](https://github.com/chriscase/ContextDesk/commit/50c703c0) | Complete role-by-role egress, contributor/retrieval provenance, and native single/split proof |
| [#726](#issue-726) | Model qualification lab: score role bindings on deterministic investigations | PARTIAL | [`c848e77d`](https://github.com/chriscase/ContextDesk/commit/c848e77d), [`61d5af5e`](https://github.com/chriscase/ContextDesk/commit/61d5af5e), [`cf8efb6e`](https://github.com/chriscase/ContextDesk/commit/cf8efb6e) | Measured composed-pipeline comparison and default recommendation |
| [#729](#issue-729) | Timeline: never plot order-only sequence values on a wall-clock axis | PARTIAL | [`99d86257`](https://github.com/chriscase/ContextDesk/commit/99d86257), [`5aca1fde`](https://github.com/chriscase/ContextDesk/commit/5aca1fde), [`2192b192`](https://github.com/chriscase/ContextDesk/commit/2192b192) | Eliminate mixed-basis numeric bucket path; validate exact 471+3 packaged scenario |
| [#750](#issue-750) | Log import: safely detect and extract diagnostic records from HTML reports | DONE-ON-MAIN | [`b77422bf`](https://github.com/chriscase/ContextDesk/commit/b77422bf), [`8878ca35`](https://github.com/chriscase/ContextDesk/commit/8878ca35) | None for the conservative HTML import scope |
| [#751](#issue-751) | Log import: reusable declarative format profiles with preview and safe fallback | PARTIAL | [`fdd29809`](https://github.com/chriscase/ContextDesk/commit/fdd29809), [`57d5feff`](https://github.com/chriscase/ContextDesk/commit/57d5feff), [`80185352`](https://github.com/chriscase/ContextDesk/commit/80185352) | Persisted/portable reviewed profiles wired into ordinary imports and reversibility |
| [#753](#issue-753) | Log corpus cache: make discard lifecycle atomic and corpus opens single-flight | DONE-EXCEPT-OWNER-PROOF | [`c1d3bea1`](https://github.com/chriscase/ContextDesk/commit/c1d3bea1), [`5f07563e`](https://github.com/chriscase/ContextDesk/commit/5f07563e), [`9eb5c68d`](https://github.com/chriscase/ContextDesk/commit/9eb5c68d) | Packaged multi-window discard/open and linked evidence proof |
| [#759](#issue-759) | Investigation runtime: unify truthful progress, deterministic triage, and reviewable findings | PARTIAL | [`50c703c0`](https://github.com/chriscase/ContextDesk/commit/50c703c0), [`316ea0a7`](https://github.com/chriscase/ContextDesk/commit/316ea0a7), [`831b3a13`](https://github.com/chriscase/ContextDesk/commit/831b3a13) | A single durable shared run across import, triage, synthesis and proposal review |
| [#763](#issue-763) | Incident Evidence Bundle: versioned low-friction export contract for logs, metrics, and provenance | PARTIAL | [`01996d9d`](https://github.com/chriscase/ContextDesk/commit/01996d9d), [`38c95849`](https://github.com/chriscase/ContextDesk/commit/38c95849), [`fdd29809`](https://github.com/chriscase/ContextDesk/commit/fdd29809), [`4a2c4dd4`](https://github.com/chriscase/ContextDesk/commit/4a2c4dd4) | Authoritative live role attachment and complete producer/packaged qualification |
| [#787](#issue-787) | Log model: separate event time, observed time, and ingest order with subsecond precision | PARTIAL | [`7fb4df28`](https://github.com/chriscase/ContextDesk/commit/7fb4df28), [`90e9976f`](https://github.com/chriscase/ContextDesk/commit/90e9976f), [`933ec7fe`](https://github.com/chriscase/ContextDesk/commit/933ec7fe) | Integrate independent clocks into production storage/query and dependent paths |
| [#788](#issue-788) | Log ingest: bounded logical-record framing with physical provenance | PARTIAL | [`c4533c35`](https://github.com/chriscase/ContextDesk/commit/c4533c35), [`d5f2fc29`](https://github.com/chriscase/ContextDesk/commit/d5f2fc29), [`0d5566f8`](https://github.com/chriscase/ContextDesk/commit/0d5566f8) | Logical-record identity/provenance, decoder and non-newline framers, measured comparison |
| [#789](#issue-789) | Log model: preserve structured body, attributes, resources, and typed correlation IDs | PARTIAL | [`7fb4df28`](https://github.com/chriscase/ContextDesk/commit/7fb4df28), [`c4533c35`](https://github.com/chriscase/ContextDesk/commit/c4533c35), [`b41a67c3`](https://github.com/chriscase/ContextDesk/commit/b41a67c3) | Wire structured event preservation, mapped fields and correlation keys into live corpus and inspector |
| [#790](#issue-790) | Log model: loss-minimizing severity normalization with original source semantics | PARTIAL | [`6a3c3a39`](https://github.com/chriscase/ContextDesk/commit/6a3c3a39), [`9ca1047e`](https://github.com/chriscase/ContextDesk/commit/9ca1047e), [`91724b65`](https://github.com/chriscase/ContextDesk/commit/91724b65) | Preserve declared conflict values and structured non-severity source semantics |
| [#791](#issue-791) | Log parsing: bounded recursive envelope and payload interpretation | PARTIAL | [`1d09415b`](https://github.com/chriscase/ContextDesk/commit/1d09415b), [`c4533c35`](https://github.com/chriscase/ContextDesk/commit/c4533c35), [`80185352`](https://github.com/chriscase/ContextDesk/commit/80185352), [`6a3c3a39`](https://github.com/chriscase/ContextDesk/commit/6a3c3a39) | Ordered per-layer provenance and bounded registered recursion |
| [#796](#issue-796) | Log ingest: bounded source adapters and encoding-aware decoding | PARTIAL | [`34064dd4`](https://github.com/chriscase/ContextDesk/commit/34064dd4), [`d9c7db1e`](https://github.com/chriscase/ContextDesk/commit/d9c7db1e), [`d5f2fc29`](https://github.com/chriscase/ContextDesk/commit/d5f2fc29) | Bounded decoding/adapter contract and native/transport families |
| [#814](#issue-814) | Log time: preserve parseable offsetless timestamps on an honest local-clock axis | PARTIAL | [`b0c29766`](https://github.com/chriscase/ContextDesk/commit/b0c29766), [`57d5feff`](https://github.com/chriscase/ContextDesk/commit/57d5feff), [`355aff81`](https://github.com/chriscase/ContextDesk/commit/355aff81) | Implement a distinct local-clock axis and reversible group mapping |
| [#819](#issue-819) | Noise suppression: stale rules and findings fail visibly after corpus revisions | PARTIAL | [`0cd1bb4a`](https://github.com/chriscase/ContextDesk/commit/0cd1bb4a), [`1fd4b7f0`](https://github.com/chriscase/ContextDesk/commit/1fd4b7f0), [`25197985`](https://github.com/chriscase/ContextDesk/commit/25197985), [`24537aab`](https://github.com/chriscase/ContextDesk/commit/24537aab) | Versioned engine/transport conformance and combined revision/recompute proof |
| [#824](#issue-824) | Log ingest: bound 250k time-to-first-use and keep the desktop responsive | PARTIAL | [`3777f2ad`](https://github.com/chriscase/ContextDesk/commit/3777f2ad), [`274e9c65`](https://github.com/chriscase/ContextDesk/commit/274e9c65), [`cf5e9577`](https://github.com/chriscase/ContextDesk/commit/cf5e9577) | Reproduce phase timings, hostile-input/cancellation bounds and native first-use loop |

| Verdict | Count |
| --- | ---: |
| DONE-ON-MAIN | 4 |
| DONE-EXCEPT-OWNER-PROOF | 3 |
| PARTIAL | 26 |
| NOT-STARTED | 1 |
| SUPERSEDED | 0 |

## Issue 359

**Template embedding: local ONNX (fastembed) default + cloud opt-in, content-hash cached**

**Verdict** PARTIAL

[Issue #359](https://github.com/chriscase/ContextDesk/issues/359) and its 9 comments reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/359#issuecomment-5079460120).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `b398c782`, `17b6a4ea`).

- The desktop enables the local ONNX feature and the core default can defer large imports. The crate explicitly describes a first-use model download. “Fully offline” for a fresh installation or without a staged model is **Unverified**. See `crates/cd-core/Cargo.toml:48–50,79–80` and `crates/cd-core/src/log_analysis/embed_policy.rs:67–111`.
- Distinct template embedding and repeat content-hash reuse have a focused regression at `crates/cd-core/src/log_analysis/ingest.rs:7466`. Core Cloud consent is exercised by `cloud_blocked_without_confirm` and `cloud_ok_with_confirm` at `crates/cd-core/src/log_analysis/embed_policy.rs:149–166`. The trusted import path and agent tool use controlled policies; an actual user-triggered, persisted per-corpus cloud opt-in and content-leaves-machine confirmation remain unproven at `crates/cd-workflow/src/import.rs:13` and `crates/cd-core/src/tool_host.rs:5339`. Core policy tests by themselves cover neither UI consent nor offline ONNX inference.

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::embed_policy::tests::cloud_blocked_without_confirm ... ok
test log_analysis::embed_policy::tests::cloud_ok_with_confirm ... ok
test log_analysis::ingest::tests::content_hash_cache_skips_reembed_of_same_pattern ... ok
test log_analysis::ingest::tests::local_policy_embeds_ordinary_input_and_defers_above_exact_byte_threshold ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

## Issue 532

**Investigation workspace: evidence bookmarks, collaborative notes, and cited reports**

**Verdict** PARTIAL

[Issue #532](https://github.com/chriscase/ContextDesk/issues/532) and its 5 comments reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/532#issuecomment-5152384844).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `b60f233c`, `25194b5a`).

- Durable corpus-linked evidence, exact-range and noncontiguous lookup, attributable findings/notes, stale reference handling and append-only edits are covered in `crates/cd-core/src/investigations/mod.rs:2789,3868,4195,4300,4407`. The trusted report path has section writes, proposals and explicit accept/dismiss, citation validation, and read-only rendering (`crates/cd-core/src/investigations/report.rs:235,298,392,478,641,2608`).
- The report Help still lists limitations for complete report patch editing with undo, unsupported-claim detection and HTML/PDF export (`docs/help/log-analysis/investigation-reports.md:149–159`). Broader editable notebook collaboration covering customer/external statements, conversation excerpts, grouped/tagged/reordered external evidence and portable multi-corpus case handoff is **Unverified** in the corpus Investigation store (`crates/cd-core/src/investigations/mod.rs:2262,2304,2335,2789`). The case-level SDK parity and guarded export privacy matrix are **Unverified** against the report adapter (`desktop/src/lib/engine/investigationReports.ts:1`).
- Native save panel, real provider proposal acceptance and narrow/normal/ultrawide linked workflow remain **Unverified**. The merged report slice and the explicit tracker correction are documented in the last comment, with merge `25194b5a`.

### Verification

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test investigations::report::tests::report_section_set_assemble_render_lifecycle_and_edit_idempotency ... ok
test investigations::report::tests::report_citations_must_exist_fail_closed ... ok
test investigations::report::tests::accept_creates_section_and_edit_and_accept_preserves_proposal_history ... ok
test investigations::tests::investigation_noncontiguous_evidence_reopens_and_duplicate_is_idempotent ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

Local Vitest · `InvestigationReport.test.tsx`

```text
 ✓ src/components/logExplorer/InvestigationReport.test.tsx > InvestigationReportExportDialog > restores modal focus after the native save sheet returns 118ms
 ✓ src/components/logExplorer/InvestigationReport.test.tsx > InvestigationReportExportDialog > surfaces a host save failure (for example an evicted artifact) verbatim 21ms
Test Files  2 passed (2)
Tests  23 passed (23)
```

## Issue 542

**Extend Log Lab with long-duration, behavior-rich scale profiles**

**Verdict** PARTIAL

[Issue #542](https://github.com/chriscase/ContextDesk/issues/542) and its 4 comments reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/542#issuecomment-5100134713).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `8952904f`, `5216366a`).

- The generator has separate duration, event count and disk-estimate controls, as well as deterministic profiles and truth fixtures (`crates/cd-core/examples/generate_log_lab.rs:254–283`, `crates/cd-core/tests/support/log_lab_behavior.rs:1`, `fixtures/log-lab/README.md:1`). The checked-in seven-day fixture and `log_lab_behavior_profiles_keep_their_declared_time_quality_after_import` exercise sparse/burst timing and actual time quality. Manifest evidence includes byte and source counts, sentinels, boundary targets, gaps and searches. See the generator and `crates/cd-core/tests/log_lab.rs:745,901`; fixture generation/safety scanning has separate tests in `crates/cd-core/tests/log_lab_fixtures.rs:1`. Safety scans for the entire opt-in large matrix remain **Unverified**.
- The 100k bidirectional production entrypoint is an opt-in Rust test (`crates/cd-core/tests/log_lab.rs:1697–1701`). The seven-day Navigator receipt in `5216366a` is narrower than the required packaged forward/backward fetch and eviction, bookmark recovery, Find/Filter, lane alignment, long-line reading and linked-context journey. A packaged UI-medium plus long-duration artifact/measurement matrix attached to the owner acceptance thread is **Unverified**, as are native CPU/memory, long-gap interaction costs, and packaged/development timing comparisons. See `docs/help/log-analysis/demo-datasets.md:109–135,247` and the last issue comment.

### Verification

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test log_lab_behavior_profiles_keep_their_declared_time_quality_after_import ... ok
test log_lab_ui_medium_100k_product_path_is_bounded_and_bidirectional ... ignored, explicit 100k Log Lab product-path proof
test log_lab_behavior_ui_profile_imports_pages_and_finds_deep_sentinels ... ok
test log_lab_medium_100k_streams_pages_and_cancels_without_publication ... ok
test result: ok. 8 passed; 0 failed; 3 ignored; 0 measured; 0 filtered out; finished in 66.49s
```

Local Vitest · `TimelineNavigator.test.tsx`

```text
 ✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > ignores a stale seek and reports an empty sparse bucket honestly 34ms
Test Files  1 passed (1)
Tests  37 passed (37)
```

## Issue 601

**Chat: deterministically assemble cross-source evidence before AI synthesis**

**Verdict** PARTIAL

[Issue #601](https://github.com/chriscase/ContextDesk/issues/601) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/601#issuecomment-5098037329).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `ac87bf87`).

- The production agent stages governed linked reads and requires successful log evidence before returning a grounded final. The scripted-provider fixture uses log, local-file, memory and read-only SQL tools with citations. See `crates/cd-core/src/agent.rs:4879,9230,10679` and `ac87bf87`. Ordinary and linked tool policy/scope isolation, eligible/consulted sources, and skill guidance versus observed evidence are exercised by the landed changes and the issue's current-main proof comment.
- **Unverified** across the full requested matrix: total and per-source budgets jointly stressed with long files, long memory, large SQL and 100k logs; all connector-disabled/capped/stale/failed/permission-required states attributable across simultaneous chat/window switches; packaged replay of the context/trail/error views and one real tools-enabled provider run. The fixture at `crates/cd-core/src/agent.rs:10679` proves scripted cross-source combination, and the runtime failure paths at `crates/cd-core/src/agent.rs:4138–4166` prove a narrower failure case. The bundled Help delta is in `ac87bf87`.

### Verification

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test agent::tests::linked_turn_combines_governed_cross_source_evidence ... ok
test agent::tests::ordinary_turn_has_no_explorer_context_or_implicit_log_tool_surface ... ok
test tool_host::tests::read_file_slice_discloses_line_and_output_caps ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

Local Vitest · `LinkedChatRail.test.tsx`

```text
 ✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > explains the bounded linked-chat context and privacy boundary 84ms
Test Files  1 passed (1)
Tests  50 passed (50)
```

## Issue 646

**Add persistent Findings walkthrough to the Investigation workspace**

**Verdict** PARTIAL

[Issue #646](https://github.com/chriscase/ContextDesk/issues/646) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `257d016f`, `316ea0a7`).

- Manual evidence/finding/note persistence and bounded exact references are in `crates/cd-core/src/investigations/mod.rs:940,3868,4088,4300`. Linked chat proposals use host-owned provenance, explicit acceptance/edit/dismiss, ranking input validation and reversible view handling. See `316ea0a7`, `crates/cd-core/src/investigations/proposed.rs:297` and `desktop/src/components/logExplorer/LogExplorer.tsx:4674–4737`.
- **Unverified** on the shipped path: deterministic detectors submitting through the same finding proposal contract, operator-visible rank inputs and supporting/contradicting semantics through all saved transitions, resolved/superseded history that never resurfaces, and all exact reveal/restore cases under paging, reload and chat deletion. Proposal privacy, session/corpus isolation and append-only storage have narrower tests in `crates/cd-core/src/investigations/mod.rs:3993,4195,4764`; the keyboard, screen-reader, focus, reduced-motion, layout and all-theme 25k/100k packaged matrix remains **Unverified** at `desktop/src/components/logExplorer/LogExplorer.test.tsx:6089`.

### Verification

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test investigations::proposed::tests::accept_preserves_proposal_provenance_and_edit_does_not_rewrite_history ... ok
test investigations::proposed::tests::concurrent_accept_second_fails_closed_on_revision ... ok
test investigations::tests::investigation_findings_and_notes_reopen_with_exact_citations_and_counts ... ok
test investigations::tests::investigation_apply_finding_view_fails_closed_on_stale_or_missing_refs ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

Local Vitest · `LogExplorer.test.tsx`

```text
 ✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > reloads investigation with suspended lens and blocks Apply under different noise policy (#819) 660ms
Test Files  1 passed (1)
Tests  6 passed | 139 skipped (145)
```

Local Vitest · `CreateInvestigationItemDialog.test.tsx`

```text
 ✓ src/components/logExplorer/CreateInvestigationItemDialog.test.tsx > CreateInvestigationItemDialog > requires an explicit finding kind and preserves multiline Enter behavior 203ms
 ✓ src/components/logExplorer/CreateInvestigationItemDialog.test.tsx > CreateInvestigationItemDialog > edits finding lifecycle without changing its evidence disclosure 45ms
Test Files  1 passed (1)
Tests  3 passed (3)
```

## Issue 649

**Linked chat: make multi-round provider deadlines phase-aware and evidence-preserving**

**Verdict** DONE-EXCEPT-OWNER-PROOF

[Issue #649](https://github.com/chriscase/ContextDesk/issues/649) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `ae84dc67`, `831b3a13`).

- Profile/deadline defaults, bounded per-operation/whole-turn caps, phase events and immediate cancellation are implemented in `ae84dc67`. Explicit override and legacy migration are covered at `crates/cd-core/src/router.rs:392–431` and documented in `docs/design/proven-methods/DETERMINISTIC_CONTEXT_ASSEMBLY.md:433–437,473`. The phase/cancellation checks are exercised in `crates/cd-core/src/agent.rs:13421–13507,13631–13691`. Evidence retention and scope-bound retry are covered by the first-call and post-grounding failure paths (`crates/cd-core/src/agent.rs:4138,12147,12475,13003–13050`). Host persistence before renderer save is exercised at `desktop/src-tauri/src/lib.rs:19286,19378`. Tools-unavailable controls and retry are exposed by `desktop/src/components/logExplorer/LinkedChatRail.tsx:1293,2078`.
- Owner proof: launch a packaged build from the audited SHA, import the deterministic 100k fixture, and ask a fresh linked chat a general investigation question on a slow tools-enabled local profile. Record choosing/retrieving/synthesizing, cancel once while active, then let a separate run with successful retrieval hit synthesis timeout. Use **Retry synthesis** and verify unchanged evidence/citations, zero additional retrieval, and an honest tools-disabled comparison. Record artifact/platform and observed phases.

### Verification

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test agent::tests::linked_retrieval_survives_synthesis_timeout_and_retries_without_tools ... ok
test agent::tests::operation_caps_never_extend_the_monotonic_whole_turn_deadline ... ok
test router::tests::explicit_deadline_precedes_provider_defaults_and_bounds_every_phase ... ok
test router::tests::serialized_legacy_budget_migrates_deadline_as_explicit ... ok
test agent::tests::agent_deadline_interrupts_never_resolving_provider_await ... ok
test agent::tests::agent_deadline_interrupts_never_resolving_tool_await ... ok
test agent::tests::first_call_linked_provider_failure_preserves_turn_without_grounding_or_retry ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

Local Vitest · `LinkedChatRail.test.tsx`

```text
 ✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > preserves governed evidence and retries synthesis without another user turn or retrieval 67ms
Test Files  1 passed (1)
Tests  50 passed (50)
```

## Issue 650

**Linked chat: one Ollama model must not disable tools for sibling models**

**Verdict** DONE-EXCEPT-OWNER-PROOF

[Issue #650](https://github.com/chriscase/ContextDesk/issues/650) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/650#issuecomment-5102438787).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `17ebd213`, `f656b470`).

- Per-provider/model learning, profile-wide explicit disablement and safe old-config handling are the landed changes in `17ebd213` and `f656b470`. Host test `learned_tool_rejection_is_scoped_to_one_provider_model` is at `desktop/src-tauri/src/lib.rs:21554`. Selector uses the exact model's capability, with model-only Retry tools (`desktop/src/components/logExplorer/LinkedChatRail.tsx:1293,2078`). The issue's comment includes prior exact-main host output and a native sibling-rejection observation, with the final successful Mistral call still owed.
- Owner proof: in the audited packaged build use the same Ollama profile with the synthetic linked corpus. Verify Mistral executes `search_logs`, switch to Dolphin and record a genuine native-tool rejection, then switch back and make a second successful Mistral tool call without changing or reconfiguring the provider. Record exact artifact/platform and the three trail outcomes.

### Verification

Historical host excerpt from the [original proof comment](https://github.com/chriscase/ContextDesk/issues/650#issuecomment-5102438787) for `f656b470`.

```text
chat_session_host_tests::learned_tool_rejection_is_scoped_to_one_provider_model ... ok
```

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test agent::tests::agent_tools_disabled_prefetch_stays_under_hard_budget ... ok
test capability_qualification::tests::profile_tools_disabled_is_authoritative ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

Local Vitest · `LinkedChatRail.test.tsx`

```text
 ✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > shows the configured model, persists a per-chat change, and sends explicit provider arguments 165ms
 ✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > reports truncated model choices with the exact Settings search route 44ms
Test Files  1 passed (1)
Tests  50 passed (50)
```

Local Vitest · `CapabilityQualificationPanel.test.tsx`

```text
 ✓ src/components/settings/CapabilityQualificationPanel.test.tsx > CapabilityQualificationPanel (#724) > does not auto-start qualification on mount 81ms
 ✓ src/components/settings/CapabilityQualificationPanel.test.tsx > CapabilityQualificationPanel (#724) > starts on explicit click and shows per-check status 37ms
Test Files  1 passed (1)
Tests  8 passed (8)
```

## Issue 656

**Investigation foundation: durable manual findings, evidence sets, cited notes, and reversible views**

**Verdict** PARTIAL

[Issue #656](https://github.com/chriscase/ContextDesk/issues/656) and its 2 comments reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/656#issuecomment-5105302445).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `30c99579`, `ab1bab1a`, `257d016f`).

- Manual notes, findings, exact noncontiguous evidence, legacy bookmark projection, preview and host-validated Apply are present (`crates/cd-core/src/investigations/mod.rs:1429,2789,3868,4088,4147,4300`). Citation and missing-reference failures, idempotency and scope are covered in the same store. `6ef407cc` repairs access to Restore when positioning fails.
- **Unverified** end to end: full selection/lane/link/Find/highlight/focus/logical-anchor restoration under failures and across chat deletion/relaunch, complete regression parity with paging, duplicate prevention and linked chat, and the packaged 25k/100k multiple-theme/long-label/stale-ref plus keyboard/screen-reader/focus/reduced-motion/width matrix. The instantiated view/policy handling in `desktop/src/components/logExplorer/LogExplorer.tsx:4674–4737` and test at `desktop/src/components/logExplorer/LogExplorer.test.tsx:6089` prove narrower paths.

### Verification

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test investigations::tests::investigation_noncontiguous_evidence_reopens_and_duplicate_is_idempotent ... ok
test investigations::tests::investigation_findings_and_notes_reopen_with_exact_citations_and_counts ... ok
test investigations::tests::investigation_apply_finding_view_fails_closed_on_stale_or_missing_refs ... ok
test investigations::tests::investigation_finding_view_preview_counts_stale_and_missing_without_payload ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

Local Vitest · `LogExplorer.test.tsx`

```text
 ✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > reloads investigation with suspended lens and blocks Apply under different noise policy (#819) 660ms
Test Files  1 passed (1)
Tests  6 passed | 139 skipped (145)
```

Local Vitest · `investigationView.test.ts`

```text
 ✓ src/lib/logExplorer/investigationView.test.ts > investigation view recipes > captures hidden lane membership and exact payload-free identities 8ms
 ✓ src/lib/logExplorer/investigationView.test.ts > investigation view recipes > describes only the logical state that applying a view will change 6ms
Test Files  1 passed (1)
Tests  2 passed (2)
```

Local Vitest · `CreateInvestigationItemDialog.test.tsx`

```text
 ✓ src/components/logExplorer/CreateInvestigationItemDialog.test.tsx > CreateInvestigationItemDialog > requires an explicit finding kind and preserves multiline Enter behavior 203ms
 ✓ src/components/logExplorer/CreateInvestigationItemDialog.test.tsx > CreateInvestigationItemDialog > protects a dirty cited note from accidental Escape dismissal 124ms
Test Files  1 passed (1)
Tests  3 passed (3)
```

## Issue 667

**Log Explorer: pluggable correlated time-series signal tracks**

**Verdict** PARTIAL

[Issue #667](https://github.com/chriscase/ContextDesk/issues/667) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `330daf85`, `20647b1d`).

- A bounded local operational-metric attachment with corpus persistence and wall-clock gate shipped. Shared-UTC tracks present explicit units/scale and gaps and expose values without a pointer. See `crates/cd-core/src/log_analysis/operational_metrics.rs:164,220,310` and `desktop/src/components/logExplorer/OperationalMetricTracks.tsx:137,402–424,484–551,566–687`.
- **Unverified** or missing at the fixed metrics surface: third-party/pluggable registration, per-track reorder and independent user scale/opt-in normalization or dual axis, documented counter reset/irregular and coarse/skew semantics, and conversion from a spike/range into bounded investigation evidence with causality caveat. Representative large DOM/pointer/memory tests and the exact packaged mixed-units/reset/skew/accessibility/theme matrix are **Unverified** (`desktop/src/components/logExplorer/OperationalMetricTracks.tsx:566–687`; `docs/design/proven-methods/LOG_EVIDENCE_PIPELINE.md:968`).

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::operational_metrics::tests::attachment_symlink_is_never_followed_or_removed_as_content ... ok
test log_analysis::operational_metrics::tests::corpus_discard_cleans_owned_attachment_only_with_the_corpus ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

Local Vitest · `OperationalMetricTracks.test.tsx`

```text
 ✓ src/components/logExplorer/OperationalMetricTracks.test.tsx > OperationalMetricTracks > keeps unlike units in separate stacked tracks with their own scales 134ms
 ✓ src/components/logExplorer/OperationalMetricTracks.test.tsx > OperationalMetricTracks > renders explicit gaps as broken lines with compact expandable detail 42ms
Test Files  1 passed (1)
Tests  20 passed (20)
```

## Issue 668

**Linked log chat: first-class reported-time incident windows**

**Verdict** PARTIAL

[Issue #668](https://github.com/chriscase/ContextDesk/issues/668) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/668#issuecomment-5106798027).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `2b9f9c5d`, `b0c29766`).

- The tool advertises and validates paired inclusive/exclusive bounds, composes structured filters, supplies compact output metadata and refuses calendar search for order-only corpora. See `crates/cd-core/src/log_analysis/tools.rs:75–104` and `crates/cd-core/src/tool_host.rs:1576–1609,5605–5626,5705–5712`. Source timezone preview/application is a separate capability, with DST fold/gap handling (`crates/cd-core/src/log_analysis/timezone_resolution.rs:634`).
- **Unverified**: human local/ISO entry with clarification and uncertainty, grouping and qualifying coarse/mixed windows across search/timeline/correlation/anomaly, a persistent Reported around marker without altered filters, evidence containing requested and actual resolved range/quality and exact identities, and the complete no-tool/DST/boundary/native incident journey. The finding recipe validator handles existing recipe shape at `crates/cd-core/src/investigations/mod.rs:1835,1991`; the bounded tool output and incident/baseline analysis operate on individual calls at `crates/cd-core/src/tool_host.rs:5705` and `crates/cd-core/src/log_analysis/why.rs:165–213`.

### Verification

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test tool_host::tests::search_logs_time_bounds_accept_absent_and_exact_maximum_ranges ... ok
test tool_host::tests::search_logs_time_bounds_reject_untrusted_invalid_ranges ... ok
test tool_host::tests::log_tools_use_active_corpus_without_arg ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::tools::tests::search_logs_schema_teaches_bounded_reported_time_semantics ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

## Issue 670

**Log ingest: explicit timestamp provenance, timezone normalization, and clock-quality alignment**

**Verdict** PARTIAL

[Issue #670](https://github.com/chriscase/ContextDesk/issues/670) and its 5 comments reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/670#issuecomment-5153519900).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `b0c29766`, `933ec7fe`, `20647b1d`, `355aff81`).

- The parser persists timezone/provenance, retained local source text and an active basis; legacy unknown remains explicit. Per-source IANA resolution detects ambiguity, preserves authoritative offsets, supports bounded epochs and has a reversible scoped revision (`crates/cd-core/src/log_analysis/parse.rs:83–138`, `crates/cd-core/src/log_analysis/timezone_resolution.rs:616–702,793–839,923`, `crates/cd-core/src/log_analysis/timezone_application.rs:480–499,595,906`; epoch commit `694094bb`). Metric linking is gated on wall time in `20647b1d`.
- Remaining: exact source precision/raw provenance across all documented grammars and operations; yearless reference-year/rollover policy; wall/relative/order axis separation and reviewed clock-skew mapping; complete parse-quality counts before publication and user-visible resolution/skew/precision details. The legacy and current event DTO still use a scalar seconds/order position (`crates/cd-core/src/log_analysis/store.rs:479–504`; `crates/cd-core/src/log_analysis/parse.rs:123–138`). The timezone tests do not prove subsecond duplicate paging, relative/skew round trips or the requested native cross-zone and fail-closed scenario (`crates/cd-core/src/log_analysis/timezone_application.rs:906–1008`). The newest issue comment's normal-row local-value observation requires a current packaged recheck.

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::timezone_resolution::tests::multiple_iana_zones_resolve_the_same_local_text_deterministically ... ok
test log_analysis::timezone_resolution::tests::dst_fold_gap_and_historic_rule_change_fail_closed ... ok
test log_analysis::timezone_resolution::tests::explicit_offset_remains_authoritative_in_preview ... ok
test log_analysis::timezone_application::tests::preview_apply_reopen_and_clear_are_revision_bound_and_reversible ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

Local Vitest · `TimeReviewCard.test.tsx`

```text
 ✓ src/components/importFlow/TimeReviewCard.test.tsx > TimeReviewCard > states the honest lead and never enables Apply without a valid zone 363ms
 ✓ src/components/importFlow/TimeReviewCard.test.tsx > TimeReviewCard > auto-previews a valid zone and enables Apply — no manual Preview step 208ms
Test Files  2 passed (2)
Tests  23 passed (23)
```

## Issue 671

**Log Explorer: durable, auditable noise-suppression rules**

**Verdict** PARTIAL

[Issue #671](https://github.com/chriscase/ContextDesk/issues/671) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `4b6fc6f5`, `0cd1bb4a`, `1fd4b7f0`).

- Durable named exact-template suppression, rationale/origin, match preview, confirmation, mutation and temporary reveal are implemented. Reads use the trusted lens; an unauthorized exclusion or stale renderer response fails closed. See `crates/cd-core/src/log_analysis/suppression.rs:539,706–727,2059,2504`, `crates/cd-core/src/log_analysis/suppression_lens.rs:116,211–249,368–435`, and `desktop/src/components/logExplorer/NoisePolicy.tsx:222`.
- Source/service/host and other reviewed multi-field/text predicates lack equivalent acceptance proof through the template-specific preview/activation APIs at `crates/cd-core/src/log_analysis/suppression.rs:706–727`. Counts/lens changes and saved policy-bound views are covered in `desktop/src/components/logExplorer/LogExplorer.test.tsx:1281,1721,6089`. The full analysis/linked-chat/candidate parity matrix, audited deliberate inclusive tool option, hidden-evidence reopen and Restore across all references, and wide/narrow/theme/keyboard matrix are **Unverified** at `desktop/src/components/logExplorer/LinkedChatRail.tsx:2390` and the cited Explorer tests. The flat enforcement test measures lens overhead, not end-to-end expensive predicate preview at 25k/100k/1M (`crates/cd-core/src/log_analysis/suppression_lens.rs:717–771`).

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::suppression::tests::preview_facts_and_representatives_are_computed_from_authoritative_events ... ok
test log_analysis::suppression_lens::tests::stale_renderer_cannot_keep_hiding_a_disabled_rule ... ok
test log_analysis::suppression::tests::restart_persists_uuidv7_rule_and_preserves_raw_evidence ... ok
test log_analysis::suppression_lens::tests::renderer_cannot_hide_a_template_the_policy_never_authorized ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

Local Vitest · `LogExplorer.test.tsx`

```text
 ✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > applies one suppression lens to rows, counts, facets, timeline, and Find 588ms
Test Files  1 passed (1)
Tests  6 passed | 139 skipped (145)
```

## Issue 672

**search_logs: expose bounded reported-time window parameters**

**Verdict** DONE-ON-MAIN

[Issue #672](https://github.com/chriscase/ContextDesk/issues/672) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `2b9f9c5d`).

- Schema/guidance define paired optional integer seconds and explain inclusive/exclusive reported-time search (`crates/cd-core/src/log_analysis/tools.rs:75–104,240–254`). Core validation checks integer decoding, paired presence, increasing bounds, checked subtraction and a seven-day maximum with exact maximum accepted (`crates/cd-core/src/tool_host.rs:1576–1609,8107–8170`).
- The validated range reaches the normal search query alongside the existing controls. Core eligibility enforces inclusive start and exclusive end. Production ToolHost assertions exercise boundary events, keyword/level/service/trace plus semantic controls and deterministic ordering (`crates/cd-core/src/log_analysis/search.rs:370–379`, `crates/cd-core/src/tool_host.rs:5605–5637,12834–12909`).

### Draft close comment

For #672, linked search accepts paired optional Unix-second criteria and checks the seven-day inclusive-start/exclusive-end window before querying. A reported-time keyword search uses the same service, level, trace and semantic controls, with stable boundary behavior.

Merged implementation on main

- [`2b9f9c5d368c1d54c7422a3d233293f94023f6b5`](https://github.com/chriscase/ContextDesk/commit/2b9f9c5d368c1d54c7422a3d233293f94023f6b5)

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::tools::tests::search_logs_schema_teaches_bounded_reported_time_semantics ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test tool_host::tests::search_logs_time_bounds_accept_absent_and_exact_maximum_ranges ... ok
test tool_host::tests::search_logs_time_bounds_reject_untrusted_invalid_ranges ... ok
test tool_host::tests::log_tools_use_active_corpus_without_arg ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

Handbook impact: none — this proof records behavior already on main.

Adversarial: CONFIRMED — Exercised omitted and one-sided bounds, non-integers, signed overflow, zero/reversed spans, exact and over-limit spans, and the end-boundary exclusion through ToolHost.

Agent: codex

Model: unknown

Attribution labels for the owner when closing are `agent:codex` and `model:unknown` (`docs/CLOSE_PROOF.md:47–58`).

## Issue 673

**Log Explorer: preserve and reveal authoritative original event representation**

**Verdict** PARTIAL

[Issue #673](https://github.com/chriscase/ContextDesk/issues/673) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `92a68e2f`, `769f85b1`).

- Original is a separately retrieved field with byte and truncation metadata, guarded raw-view IPC and an inspector switch/copy path; legacy rows give an unavailable state. See `crates/cd-core/src/log_analysis/query.rs:622,3622,3712`, `desktop/src-tauri/src/lib.rs:12964–13017`, `desktop/src/components/logExplorer/LogExplorer.tsx:5511,8072–8081,8228–8300`, and `crates/cd-core/src/log_analysis/package.rs:258,1805`.
- Stable event identity remains the sequence lookup; the original is off ordinary page/tool payloads (`crates/cd-core/src/log_analysis/query.rs:622,3622`). HTML has an explicit withholding exception where transformed/redacted markup cannot be kept safely (`docs/help/log-analysis/log-analysis-pipeline.md:338`). Complete native proof at supported widths/themes, unbroken access from every standard/compact metadata/payload rendering, and the full cross-format/multiline/copy matrix are **Unverified**. Current component coverage starts at `desktop/src/components/logExplorer/LogExplorer.test.tsx:3316,3543`; optional exact unredacted source access was conditional in the issue.

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::query::tests::original_representation_exposes_oversized_record_truncation ... ok
test log_analysis::query::tests::original_representation_preserves_formats_but_stays_out_of_event_pages ... ok
test log_analysis::package::tests::frozen_v1_full_imports_and_searches_without_current_exporter ... ok
test log_analysis::package::tests::export_import_round_trip ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

Local Vitest · `LogExplorer.test.tsx`

```text
 ✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > lazily reveals and copies the authoritative redacted original with fidelity notices 388ms
 ✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > shows honest unavailable and retryable error states without inventing original text 409ms
Test Files  1 passed (1)
Tests  6 passed | 139 skipped (145)
```

## Issue 676

**Log ingest: preserve bounded Original (redacted) event records**

**Verdict** DONE-ON-MAIN

[Issue #676](https://github.com/chriscase/ContextDesk/issues/676) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `92a68e2f`).

- The new-ingest redaction path normalizes source text before templating/persistence. Separate nullable original storage carries bounds, truncation, source byte and character counts, and encoding/redaction markers. Legacy returns unavailable; ordinary event DTO and pages stay slim. See `crates/cd-core/src/log_analysis/ingest.rs:2176–2185,2334–2375`, `crates/cd-core/src/log_analysis/store.rs:479–504,1945–1964`, and `crates/cd-core/src/log_analysis/query.rs:622,3622–3712`.
- The additive advisory package bit and round-trip assertions are at `crates/cd-core/src/log_analysis/package.rs:258,1805`. The frozen legacy package path is in `crates/cd-core/src/log_analysis/package.rs:1143`. Focused tests cover formats, source fields, redaction and truncation. The issue separately requires the full core suite, fmt, clippy and diff gates.

### Draft close comment

For #676, new corpora retain a separate, bounded Original (redacted) record with source-byte, character, encoding and truncation metadata. Ordinary Explorer pages and model/tool results keep the compact event shape. Export/import preserves the original and historical packages can still open.

Merged implementation on main

- [`92a68e2fc42dc64adcefb31f45afe7254fb9ef54`](https://github.com/chriscase/ContextDesk/commit/92a68e2fc42dc64adcefb31f45afe7254fb9ef54)

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::query::tests::original_representation_exposes_oversized_record_truncation ... ok
test log_analysis::query::tests::original_representation_preserves_formats_but_stays_out_of_event_pages ... ok
test log_analysis::package::tests::frozen_v1_full_imports_and_searches_without_current_exporter ... ok
test log_analysis::package::tests::frozen_v1_minimal_imports_without_current_exporter ... ok
test log_analysis::package::tests::export_import_round_trip ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

[Hosted workspace format and clippy](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141075690881) and [Ubuntu workspace test shard aggregate](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141096484162).

```text
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
ubuntu workspace test shards gate passed: all 8 shards reported, full plan covered
```

`git diff --check 92a68e2f^ 92a68e2f` exited 0 (no output).

Handbook impact: none — this proof records behavior already on main.

Adversarial: CONFIRMED — Tested non-structured and structured source records, invalid UTF-8 and secrets, oversize truncation, package import and the missing-original legacy path.

Agent: codex

Model: unknown

Attribution labels for the owner when closing are `agent:codex` and `model:unknown` (`docs/CLOSE_PROOF.md:47–58`).

## Issue 690

**Log analysis: versioned cross-corpus application baselines**

**Verdict** NOT-STARTED

[Issue #690](https://github.com/chriscase/ContextDesk/issues/690) and its 0 comments reviewed.
`git log main --grep='#690\b' --oneline` returned no match. The symbol search found the adjacent same-corpus comparison cited below.

- The existing incident/baseline comparison takes two timestamp ranges against the same `LogCorpus` and counts by corpus-local template ID (`crates/cd-core/src/log_analysis/why.rs:165–236`). The live demo handbook still assigns named versioned cross-corpus baselines to this issue (`docs/design/proven-methods/DEMO_EVALUATION_LAB.md:890`).
- The requested named/selectable profile, immutable/reversible revisions, explicit reviewed promotion, portable redaction/provenance, parser-version-aware fingerprints and collision handling, new/disappeared/changed/rate normalization, and comparability/stale warnings are **Unverified** beyond the narrower same-corpus comparison. An Explorer/chat revision-aware comparison, safe suppression proposal handoff, bounded 25k/100k/larger scale proof, cross-corpus poisoning/rollback/drift/restart tests and baseline Help remain **Unverified** against that same API and handbook reference.

### Verification

Adjacent same-corpus test only.
[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::why::tests::anomalies_flag_new_in_incident ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

## Issue 712

**Log ingest: safely recurse bounded nested archive bundles**

**Verdict** DONE-ON-MAIN

[Issue #712](https://github.com/chriscase/ContextDesk/issues/712) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/712#issuecomment-5112558260).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `e058f3fa`, `fc9f3bde`, `0978cb2d`).

- Recursive directory/archive intake uses private staging and stable member identities, bounded depth/entries/member/aggregate/ratio limits, and canonical paths. ZIP preflight rejects malformed Zip64, encrypted and multi-disk metadata. Non-regular or symlink-like entries are excluded explicitly when their metadata allows a safe omission. See `crates/cd-core/src/log_analysis/ingest.rs:1400,1713,2517–2621,6227–6329,6484,6582`.
- Tests cover direct and nested layouts, same basename and exact duplicate identities, invalid paths, metadata, malformed/binary-only archives, hidden parity, cancellation, atomic staging cleanup and outcome/progress counts with basename-only examples (`crates/cd-core/src/log_analysis/ingest.rs:4992–5135,5613–5762,6029,6204–6291,7127–7190,8330`). The prior issue comment predates the recursive work. Help and handbook describe limits, identities and redacted diagnostics (`docs/help/log-analysis/log-analysis-pipeline.md:209`; `docs/design/proven-methods/LOG_EVIDENCE_PIPELINE.md:608,778`).

### Draft close comment

For #712, raw intake now reaches ZIPs in selected folders and ZIP members inside other ZIPs. It preserves virtual member identities, reports omitted or failed members with bounded safe examples, and denies publication on a malformed or cancelled import while cleaning the private staging directory.

Merged implementation on main

- [`e058f3fa01690d343d9eb27e07e00ead43bd38ed`](https://github.com/chriscase/ContextDesk/commit/e058f3fa01690d343d9eb27e07e00ead43bd38ed)
- [`fc9f3bde56221c58064d4dc1d5b3daa6c92af782`](https://github.com/chriscase/ContextDesk/commit/fc9f3bde56221c58064d4dc1d5b3daa6c92af782)
- [`0978cb2d0e8aec02ceaf03b6280c284a5f130a70`](https://github.com/chriscase/ContextDesk/commit/0978cb2d0e8aec02ceaf03b6280c284a5f130a70)

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::ingest::tests::nested_zip_success_from_directory_and_archive_preserves_virtual_identities ... ok
test log_analysis::ingest::tests::nested_zip_cancellation_during_private_staging_is_atomic_and_cleans_up ... ok
test log_analysis::ingest::tests::nested_zip_duplicate_normalized_identity_fails_atomically ... ok
test log_analysis::ingest::tests::nested_zip_depth_entry_member_aggregate_and_ratio_limits_fail_atomically ... ok
test log_analysis::ingest::tests::nested_zip_traversal_backslash_nul_and_symlink_metadata_are_rejected_or_excluded ... ok
test log_analysis::ingest::tests::nested_zip_summary_and_progress_use_bounded_basename_only_reasons ... ok
test log_analysis::ingest::tests::nested_zip_malformed_container_fails_atomically_and_cleans_staging ... ok
test log_analysis::ingest::tests::nested_zip_same_basenames_in_distinct_archives_keep_distinct_identities ... ok
test log_analysis::ingest::tests::hidden_directory_and_archive_subtrees_have_policy_parity ... ok
test log_analysis::ingest::tests::direct_and_nested_zip_intake_share_typed_evidence_and_safe_leaf_names ... ok
test log_analysis::ingest::tests::nested_zip_encrypted_malformed_zip64_and_multi_disk_metadata_fail_atomically ... ok
test log_analysis::ingest::tests::nested_zip_binary_only_input_fails_atomically_and_cleans_staging ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

Handbook impact: none — this proof records behavior already on main.

Adversarial: CONFIRMED — Exercised nested success and malformed inputs, duplicate basenames and identities, traversal/backslash/NUL/symlink metadata, depth/entry/expanded-size/compression budgets, and cancellation during private staging.

Agent: codex

Model: unknown

Attribution labels for the owner when closing are `agent:codex` and `model:unknown` (`docs/CLOSE_PROOF.md:47–58`).

## Issue 725

**Multi-model pipeline: explicit role bindings and governed orchestration**

**Verdict** PARTIAL

[Issue #725](https://github.com/chriscase/ContextDesk/issues/725) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/725#issuecomment-5260930398).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `26966936`, `a7528699`, `50c703c0`).

- Triage orchestration uses explicit exact bindings and a bounded contribution plan, with safe single-model fallback and missing-qualification behavior. The settings/qualification display binds identities and surfaces stale/missing/incomplete state (`crates/cd-workflow/src/multi_model.rs:103,215–286,343`; `desktop/src/components/settings/InvestigationTeamReadinessPanel.tsx:503,602–658,940,1142`). The live retrieval and reranking paths have production-oriented fixture entrypoints (`crates/cd-workflow/tests/retrieval_production_embed_rerank.rs:1`).
- **Unverified** as one end-to-end configured pipeline: exact investigator/generator, retrieval embed, rerank and optional fast-helper bindings and qualification across the same chooser; per-role egress/tool/size/timeout/cancellation controls and non-inheritance; a pre-send pipeline editor and contributor disclosure; visible fallback on stale/disabled roles without implicit substitution; and exact-citation retry/isolation across ordinary/linked chat, switching and reopen. The contribution plan and single-model fallback do not prove those integrated criteria (`crates/cd-workflow/src/multi_model.rs:215–286`; `crates/cd-core/src/agent.rs:13003–13050`). Required all-in-one/split, profile-disablement and packaged single/split fixture proof and Help across the full data path remain **Unverified**.

### Verification

[Hosted job 141086834980](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834980)

```text
test multi_model::tests::missing_qualification_degrades_before_backend_construction ... ok
test result: ok. 203 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 5.58s
```

[Hosted job 141086834980](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834980)

```text
test separately_admitted_turns_do_not_share_provider_credentials ... ok
test result: ok. 12 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.09s
```

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test fixed_corpus_ablation_modes_preserve_pinned_evidence ... ok
test appconfig_retrieval_roles_default_to_openai_compatible_wire ... ok
test result: ok. 5 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.53s
```

Local Vitest · `InvestigationTeamReadinessPanel.test.tsx`

```text
 ✓ src/components/settings/InvestigationTeamReadinessPanel.test.tsx > InvestigationTeamReadinessPanel > shows measured role failures instead of hiding a partial result 36ms
Test Files  1 passed (1)
Tests  35 passed (35)
```

## Issue 726

**Model qualification lab: score role bindings on deterministic investigations**

**Verdict** PARTIAL

[Issue #726](https://github.com/chriscase/ContextDesk/issues/726) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `c848e77d`, `61d5af5e`, `cf8efb6e`).

- In-app role matrix, user-triggered frozen known-answer runs, exact suite/model/provider/policy fingerprints, staleness and history, failure/partial display and redacted exports have a shipped path. See `desktop/src/components/settings/InvestigationTeamReadinessPanel.tsx:172,216–224,374–422,602–658,1094,1142,1292–1321`; instructions and limits are in `docs/help/providers/investigation-team-qualification.md:36–65,75–120`.
- The shipped measured provider check runs one request per role and explicitly does not evaluate a composed team (`docs/help/providers/investigation-team-qualification.md:40–45`). Comparison of coupled single-model versus split-role pipelines, recommendation of defaults from those comparable measurements, the full objective tool/citation/coverage/unsupported-claim/latency/timeout/cancel matrix on a composed pipeline, and both requested redacted export formats for it remain **Unverified**. Existing UI and host tests cover narrower per-role evidence (`crates/cd-workflow/tests/investigation_team_qualification_host.rs:1`).

### Verification

[Hosted job 141086834856](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834856)

```text
test host_execution_returns_typed_report_and_honest_status ... ok
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test investigation_team_qualification::tests::policy_identity_is_order_independent_of_call_site ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

[Hosted job 141086834980](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834980)

```text
test investigation_team_qualification::tests::execute_round_trips_redacted_json_and_preserves_fingerprint ... ok
test result: ok. 203 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 5.58s
```

Local Vitest · `InvestigationTeamReadinessPanel.test.tsx`

```text
 ✓ src/components/settings/InvestigationTeamReadinessPanel.test.tsx > InvestigationTeamReadinessPanel > keeps settings visible but blocks team checks until aggregate history reloads 22ms
 ✓ src/components/settings/InvestigationTeamReadinessPanel.test.tsx > InvestigationTeamReadinessPanel > labels stale host evidence as unusable for a new run 22ms
Test Files  1 passed (1)
Tests  35 passed (35)
```

## Issue 729

**Timeline: never plot order-only sequence values on a wall-clock axis**

**Verdict** PARTIAL

[Issue #729](https://github.com/chriscase/ContextDesk/issues/729) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/729#issuecomment-5113491243).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `99d86257`, `5aca1fde`, `2192b192`).

- Explorer foregrounds wall events and provides a counted order-only affordance on the tested mixed route (`desktop/src/components/logExplorer/LogExplorer.test.tsx:6702,8430`). The Navigator keeps resident, preview/commit and keyboard details; the visible viewport sync repair is `5aca1fde`. See `desktop/src/components/logExplorer/TimelineNavigator.tsx:576–598,1027–1031,1137,1209` and `docs/help/log-analysis/log-explorer.md:255–275`.
- The Navigator calls the host shared summary with its effective filter (`desktop/src/components/logExplorer/TimelineNavigator.tsx:456–474`). The core shared summary still takes one `MIN(ts), MAX(ts)` over the incoming filter and can bucket mixed-basis lanes by a single numeric `ts` expression (`crates/cd-core/src/log_analysis/query.rs:1199–1223,1439–1447,4221–4244`). A mixed quality label alone does not prove basis-separated payloads for all consumers. Distinct relative axes, compatible-only scrub/seek and fail-closed behavior for every summary route, visual legend coverage, and the exact 471-wall + 3-order filtered first/last forward/backward packaged proof are **Unverified** against those production paths and current Help. The small mixed summary test does not reproduce the 100k case.

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::query::tests::shared_timeline_preserves_mixed_and_order_only_time_honesty ... ok
test log_analysis::query::tests::timeline_summary_is_fixed_size_sparse_and_filter_aware ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

Local Vitest · `TimelineNavigator.test.tsx`

```text
 ✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > labels order-only summaries as order rather than calendar time 8ms
 ✓ src/components/logExplorer/TimelineNavigator.test.tsx > TimelineNavigator > shows bounded per-lane coverage without upgrading an order-only lane 17ms
Test Files  1 passed (1)
Tests  37 passed (37)
```

Local Vitest · `LogExplorer.test.tsx`

```text
 ✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > foregrounds wall-time evidence in a mixed corpus and explicitly toggles counted order-only rows 248ms
Test Files  1 passed (1)
Tests  6 passed | 139 skipped (145)
```

## Issue 750

**Log import: safely detect and extract diagnostic records from HTML reports**

**Verdict** DONE-ON-MAIN

[Issue #750](https://github.com/chriscase/ContextDesk/issues/750) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/750#issuecomment-5121568976).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `b77422bf`, `8878ca35`).

- Bounded signature checks, conservative visible pre/table recognition, safe supporting-document fallback, native source spans and timestamp parser reuse are covered by `crates/cd-core/src/log_analysis/html_diagnostic.rs:512–598` and `crates/cd-core/tests/html_diagnostic_import.rs:8,34,54,70,97,129,166,182`. Unsupported, ambiguous, stylesheet-dependent and document-only inputs stay visibly qualified. Extraction does not mutate the original, and privacy-safe Original withholding is documented (`docs/help/log-analysis/log-analysis-pipeline.md:319–338`).
- The archive uses the same detection with member provenance. Import review marks the HTML dialect and routes unproven boundaries to supporting evidence. The ingest result records HTML-derived format counts and source digest (`crates/cd-core/src/log_analysis/ingest.rs:2047–2095,2387–2388`). Plain/supporting report inspection and classified evidence roles remain available through the import plan and explicit inspect action (`crates/cd-core/src/log_analysis/import_preview.rs:2445,3246`; `desktop/src/components/importFlow/ImportFlow.tsx:466,510–525,580`). Handbook scope and limits are at `docs/design/proven-methods/LOG_EVIDENCE_PIPELINE.md:1012–1031`.

### Draft close comment

For #750, the import path recognizes HTML content, extracts conservative preformatted and table records with source spans, and makes ambiguous or unsupported HTML available as passive supporting evidence. The shared time parser still treats unresolved local times as unresolved.

Merged implementation on main

- [`b77422bf37d76cc841bb61b9c9251d64ea7065fb`](https://github.com/chriscase/ContextDesk/commit/b77422bf37d76cc841bb61b9c9251d64ea7065fb)
- [`8878ca35cbf19ccb3f03a0469a8ff7507e4a9072`](https://github.com/chriscase/ContextDesk/commit/8878ca35cbf19ccb3f03a0469a8ff7507e4a9072)

[Hosted job 141086834980](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834980)

```text
test html_pre_records_keep_raw_source_digest_and_shared_time_semantics ... ok
test ambiguous_html_stays_supporting_with_passive_readable_excerpt ... ok
test html_table_original_is_exact_raw_row_not_flattened_parser_text ... ok
test misleading_extension_does_not_select_html_parser ... ok
test html_offsetless_and_absent_times_are_not_promoted_to_wall_clock ... ok
test html_zip_member_uses_same_bounded_parser_and_member_provenance ... ok
test stylesheet_visibility_is_unverified_not_an_empty_complete_document ... ok
test html_original_does_not_restore_private_data_removed_by_decoding_or_projection ... ok
test result: ok. 8 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 1.60s
```

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::html_diagnostic::tests::table_binds_headers_by_role_and_ignores_repeated_headers ... ok
test log_analysis::html_diagnostic::tests::ambiguous_malformed_limit_and_misleading_file_inputs_fail_closed ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

Local Vitest · `ImportFlow.test.tsx`

```text
 ✓ src/components/importFlow/ImportFlow.test.tsx > ImportFlow privacy-safe diagnostic > exports the exact preview then actual published run by opaque handle only 294ms
 ✓ src/components/importFlow/ImportFlow.test.tsx > ImportFlow privacy-safe diagnostic > retains the failed attempt handle without falling back to preview 41ms
Test Files  1 passed (1)
Tests  25 passed (25)
```

Handbook impact: none — this proof records behavior already on main.

Adversarial: CONFIRMED — Tested misleading extensions, inactive script/style, repeated headers, malformed and limited content, non-diagnostic tables, missing offsets, ZIP provenance and privacy-safe Original withholding.

Agent: codex

Model: unknown

Attribution labels for the owner when closing are `agent:codex` and `model:unknown` (`docs/CLOSE_PROOF.md:47–58`).

## Issue 751

**Log import: reusable declarative format profiles with preview and safe fallback**

**Verdict** PARTIAL

[Issue #751](https://github.com/chriscase/ContextDesk/issues/751) and its 9 comments reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/751#issuecomment-5147775557).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `fdd29809`, `57d5feff`, `80185352`).

- The guided import has a bounded, role-classified inventory, exact plan/token binding and safe selection, inspection, review, cancel and diagnostic states (`crates/cd-core/src/log_analysis/import_preview.rs:1890,1964–1995,2087,2146,2755,2882`; `desktop/src/components/importFlow/ImportFlow.tsx:455–466,487–525`). Structural classification and bounded Rust reviewed format grammar/assembly/preview/conflict/fallback are present (`crates/cd-core/src/log_analysis/format_profile.rs:262,448–513`; `crates/cd-core/src/log_analysis/reviewed_format.rs:268–325,396,615,709,799,882`).
- The main workflow explicitly leaves `reviewed_formats_applied` empty (`crates/cd-workflow/src/import.rs:13–21,276–281`). End-to-end save/name/edit/disable/import/export with scoped activation, profile/version binding and rollback/reanalysis, activation test console, portable profile schema/examples and Tauri/HTTP/Mock parity are **Unverified**. Comment refinements for accepted/reclassified group mapping, drift, inert AI proposals, malformed profiles, encoding and field-collision proof remain wider than the bounded inventory and grammar tests (`crates/cd-core/src/log_analysis/reviewed_format.rs:1175,1310,1486–1513`).

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::import_preview::tests::plan_token_binds_inventory_and_fails_closed_on_drift ... ok
test log_analysis::import_preview::tests::verify_import_plan_rejects_role_confusion_unknowns_empty_and_duplicates ... ok
test log_analysis::reviewed_format::tests::preview_redacts_and_bounds_its_samples ... ok
test log_analysis::reviewed_format::tests::an_invalid_format_never_previews_or_selects ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

Local Vitest · `ImportFlow.test.tsx`

```text
 ✓ src/components/importFlow/ImportFlow.test.tsx > ImportFlow failure, cancel, and retry > failure leaves the library unchanged and offers retry back to review 96ms
 ✓ src/components/importFlow/ImportFlow.test.tsx > ImportFlow failure, cancel, and retry > cancellation reports honestly and never claims publication 42ms
Test Files  1 passed (1)
Tests  25 passed (25)
```

## Issue 753

**Log corpus cache: make discard lifecycle atomic and corpus opens single-flight**

**Verdict** DONE-EXCEPT-OWNER-PROOF

[Issue #753](https://github.com/chriscase/ContextDesk/issues/753) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `c1d3bea1`, `5f07563e`, `9eb5c68d`).

- Lifecycle admission/fencing, drain, atomic unpublish and tombstone are at `crates/cd-core/src/log_analysis/corpus_lifecycle.rs:601,669–742`. The desktop per-corpus flight opens without a global open lock, rejoins same-ID callers, supports retry after failure/panic, preserves the four-entry LRU and invalidates after reanalysis (`desktop/src-tauri/src/log_corpus_cache.rs:208,456,493,563,594,732,782`). Turn-local handle fences and pre-release answer protection are captured in `c1d3bea1`; the final deterministic post-lock regression is `5f07563e`.
- Real packaged lifecycle remains **Unverified**. On an exact-main package, open the same synthetic corpus in two windows and a linked chat, and a second corpus in a third view. Exercise linked search/cluster/timeline, begin a query, discard the first corpus from another window and establish visible stale/discarded failure with no evidence or reinsertion after success. Confirm the second corpus opens independently, cancellation/reanalysis invalidation work, and relaunch with the discarded corpus absent. Retest on Windows, where the documented open-file rename/timeout caveat matters (`docs/testing/LOG_CORPUS_CACHE_LIFECYCLE_753.md:200–231`).

### Verification

The desktop single-flight and panic/retry output in `docs/testing/LOG_CORPUS_CACHE_LIFECYCLE_753.md:91–135` is a standalone harness that uses a fake store. Hosted production-backed core output follows.

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::store::tests::concurrent_open_and_discard_never_publishes_a_surviving_handle ... ok
test log_analysis::store::tests::direct_scan_waiting_for_the_connection_during_a_discard_fails_as_discarded ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test tool_host::tests::discarded_turn_corpus_stops_returning_evidence_and_fails_visibly ... ok
test agent::tests::linked_answer_is_withheld_when_corpus_is_discarded_during_final_synthesis ... ok
test tool_host::tests::sequential_log_tools_reuse_one_turn_scoped_corpus_handle ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

## Issue 759

**Investigation runtime: unify truthful progress, deterministic triage, and reviewable findings**

**Verdict** PARTIAL

[Issue #759](https://github.com/chriscase/ContextDesk/issues/759) and its 2 comments reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/759#issuecomment-5260930481).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `50c703c0`, `316ea0a7`, `831b3a13`).

- The public triage event type, production runner, exact checkpoint retry, host-owned broad triage, and reviewable findings have implementation anchors (`crates/cd-triage-sdk/src/triage_sdk.rs:535`; `crates/cd-workflow/src/triage_production_runner.rs:577–596`; `crates/cd-core/src/agent.rs:12679,12811,13003–13050`; `316ea0a7`). Linked chat exposes deterministic preparation/completion, retry and suppression context (`desktop/src/components/logExplorer/LinkedChatRail.test.tsx:3278`; `desktop/src/components/logExplorer/LinkedChatRail.tsx:2390`). Import has its own typed progress (`crates/cd-core/src/log_analysis/ingest.rs:757`).
- **Unverified** as one run: shared run identity and compact status/persistence across Logs/main/linked views, import-to-review stage replay/version/error semantics across all transports, live tool-start before blocking work, exact cancellation through query/scan/cluster and safe stage-level retry, full stratified and zero-model degradation matrix, and interoperable cap/diagnostic/redaction contracts. The cited runner and UI test do not prove cross-surface restoration or the required 25k/100k/250k packaged cancellation/retry/reopen/tools-disabled/slow-provider and accessible-layout coverage. Exact suppression-count and capped/no-model disclosure combinations in the issue comment need end-to-end proof.

### Verification

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test agent::tests::broad_host_brief_mid_build_cancel_interrupts_and_joins_worker ... ok
test agent::tests::broad_host_brief_mid_build_deadline_interrupts_and_joins_worker ... ok
test agent::tests::linked_retrieval_survives_synthesis_timeout_and_retries_without_tools ... ok
test agent::tests::first_call_linked_provider_failure_preserves_turn_without_grounding_or_retry ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

Local Vitest · `LinkedChatRail.test.tsx`

```text
 ✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > shows host phase with elapsed time and keeps SR free of tick spam 41ms
 ✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > shows deterministic broad-triage preparation and bounded completion 33ms
Test Files  1 passed (1)
Tests  50 passed (50)
```

Local Vitest · `TurnProgressTimeline.test.tsx`

```text
 ✓ src/components/TurnProgressTimeline.test.tsx > TurnProgressTimeline > shows concise elapsed activity and keeps opaque diagnostics expandable 36ms
 ✓ src/components/TurnProgressTimeline.test.tsx > TurnProgressTimeline > collapses by default after the turn settles 2ms
Test Files  1 passed (1)
Tests  2 passed (2)
```

## Issue 763

**Incident Evidence Bundle: versioned low-friction export contract for logs, metrics, and provenance**

**Verdict** PARTIAL

[Issue #763](https://github.com/chriscase/ContextDesk/issues/763) and its 4 comments reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/763#issuecomment-5147775559).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `01996d9d`, `38c95849`, `fdd29809`, `4a2c4dd4`).

- Normative v1 manifest/schema, frozen fixtures, validator, deterministic ZIP and separate normalized-log enrollment are in the cited commits and `docs/specs/INCIDENT_EVIDENCE_BUNDLE_V1.md:1`. Inventory distinguishes validated manifest roles and refuses forged/invalid roles. The guided plan binds inventory and supplies source/selection/review affordances (`crates/cd-core/src/log_analysis/import_preview.rs:1964–1995,2526–2569`; `desktop/src/components/importFlow/ImportFlow.tsx:466,580–595`). The handbook documents logical layout, privacy/validation/time limits and separation from analysis packages (`docs/design/proven-methods/INCIDENT_EVIDENCE_BUNDLE.md:55–98,129–145,173–181`).
- **Unverified** end to end: one directory/archive guided action publishing independently addressable logs, metrics and attachments linked only by manifest; bounded stream/parity and fail-closed cancellation/hash/time provenance through that whole workflow; conformance round trip into all expected product identities; all language exporters + advanced/performance examples; README/Help/handbook discoverability, four-diagram and freshness matrix, offline packaged navigation, and versioned server/client importer parity. The handbook records product attachment residuals at `docs/design/proven-methods/INCIDENT_EVIDENCE_BUNDLE.md:1–5,227–231`, and shipment notes distinguish live routing at `docs/design/proven-methods/LOG_EVIDENCE_PIPELINE.md:52`.

### Verification

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test incident_evidence_archive::tests::nested_zip_attachment_is_opaque_not_recursively_opened ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::import_preview::tests::validated_manifest_routes_metrics_away_from_logs ... ok
test log_analysis::import_preview::tests::validated_manifest_role_cannot_bypass_the_xml_parser_boundary ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

Local Vitest · `ImportFlow.test.tsx`

```text
 ✓ src/components/importFlow/ImportFlow.test.tsx > ImportFlow ordinary path > is two deliberate actions: choose input, then Import 223ms
 ✓ src/components/importFlow/ImportFlow.test.tsx > ImportFlow ordinary path > keeps the selector out of the ordinary path but one action away 66ms
Test Files  1 passed (1)
Tests  25 passed (25)
```

## Issue 787

**Log model: separate event time, observed time, and ingest order with subsecond precision**

**Verdict** PARTIAL

[Issue #787](https://github.com/chriscase/ContextDesk/issues/787) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/787#issuecomment-5128745612).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `7fb4df28`, `90e9976f`, `933ec7fe`).

- The public normalized interchange contract defines time bases and typed timestamp roles, keeps observed time distinct from import time, and validates provenance (`crates/cd-core/src/normalized_log_events.rs:198–255,845–1023`; `7fb4df28`). Existing ingestion retains source-local text, wall/order provenance and legacy unknown status (`crates/cd-core/src/log_analysis/parse.rs:83–138`).
- The production event still has scalar `ts` plus sequence and local-provenance columns; explicit timestamps still return integer seconds. Order-only rows continue to use a synthetic value in the scalar slot (`crates/cd-core/src/log_analysis/store.rs:479–504,1945–1964`; `crates/cd-core/src/log_analysis/parse.rs:123–138,836`). Therefore distinct event/observed/ingested times, nanos plus declared precision, typed secondary timestamps, boot/session monotonic axis and explicit anchor, epoch-unit provenance and storage/query/keyset/timeline/bookmark/metric/package migration are unfinished in production. Native order-axis separation and integrated tests for mixed/nanos/overflow, role-specific time and legacy/package compatibility are **Unverified**.

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::parse::tests::timestamp_provenance_billion_scale_ingest_position_remains_order_only ... ok
test log_analysis::parse::tests::timestamp_provenance_retains_local_but_not_missing_or_malformed_values ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test normalized_log_events::tests::a_conforming_file_validates ... ok
test normalized_log_events::tests::a_cr_at_the_truncation_offset_cannot_defeat_the_length_bound ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

## Issue 788

**Log ingest: bounded logical-record framing with physical provenance**

**Verdict** PARTIAL

[Issue #788](https://github.com/chriscase/ContextDesk/issues/788) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/788#issuecomment-5128745795).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `c4533c35`, `d5f2fc29`, `0d5566f8`).

- The per-source streaming framer runs before grammar fingerprinting. It handles line/stack, bounded CSV quote state, CRI partials, and pretty JSON with byte/line/depth bounds and explicit overflow. See `crates/cd-core/src/log_analysis/ingest.rs:2100–2185` and `crates/cd-core/src/log_analysis/frame.rs:21–50,117–205,782–952`. The conformance lab includes fixtures with explicit gaps, so a passing baseline test cannot be read as full support (`crates/cd-core/tests/log_conformance.rs:380,727`).
- Missing or **Unverified** at the framing interface: persisted physical byte and line start/end, assembly rule/version and incomplete cause for every event; journal JSON sequence, audit serial and GELF NUL framing; UTF-16/control/invalid-byte decoder provenance as required by the comment; independent fragment time/count and stream identity. The CRI branch appends unrelated lines while a partial is open and uses a terminal `F` branch without a retained stream key (`crates/cd-core/src/log_analysis/frame.rs:99–115,144–154`). That leaves mixed-stream isolation unproven even though each ingest source gets a new framer. Weak continuation is a heuristic, with no per-row explicit reason in `FramedRecord` (`frame.rs:33–50,165–177`).
- The negative/resource matrix must cover each missing adapter and record, and deterministic before/after throughput and memory are **Unverified**. Current test/benchmark entrypoints test framing and post-change product performance separately (`crates/cd-core/src/log_analysis/frame.rs:840–952`; `crates/cd-core/tests/log_lab.rs:1035–1104`).

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::frame::tests::cri_partial_joins ... ok
test log_analysis::frame::tests::a_single_oversized_record_is_capped_by_bytes ... ok
test log_analysis::frame::tests::framing_bleed_mutation_does_not_steal_next_header ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

[Hosted job 141086834980](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834980)

```text
test rotated_folder_ingest_preserves_source_identities_and_messages ... ok
test result: ok. 11 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.58s
```

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test every_gap_still_shows_the_behavior_it_recorded ... ok
test result: ok. 14 passed; 0 failed; 4 ignored; 0 measured; 0 filtered out; finished in 4.94s
```

## Issue 789

**Log model: preserve structured body, attributes, resources, and typed correlation IDs**

**Verdict** PARTIAL

[Issue #789](https://github.com/chriscase/ContextDesk/issues/789) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/789#issuecomment-5128745959).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `7fb4df28`, `c4533c35`, `b41a67c3`).

- The normalized v1 interchange type and validator support bounded attributes, typed correlations, time, resources and redacted samples (`crates/cd-core/src/normalized_log_events.rs:307–385,437–481,1023–1147`; `7fb4df28`, `b41a67c3`). A production parser fix stops span/request alias promotion into traces and has a specific regression (`crates/cd-core/src/log_analysis/parse.rs:500–501,1042–1045,3896–3904`).
- The production corpus events are still rendered-message plus flat fields (`crates/cd-core/src/log_analysis/parse.rs:123–149`; `crates/cd-core/src/log_analysis/store.rs:479–504`). Unknown/private-safe original text is preserved separately, but that does not provide queryable attributes or named correlation axes. Structured body/resources, event/logger/process/thread identities/parse warnings, the complete OTel/ECS/GELF/Pino/Mongo/GCP/Docker mapping order, and full query/filter/inspector/triage/package/redaction wiring are **Unverified** on the production model. Depth and typed correlation validation in a producer schema do not establish durable field-collision, duplicate-key, arrays/binary, dotted-vs-nested and malformed/oversize behavior in that model.

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::parse::tests::span_id_and_request_id_are_not_trace_ids ... ok
test log_analysis::normalize_export::tests::normalized_export_preserves_typed_evidence_not_conflicting_original ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test normalized_log_events::tests::a_conforming_file_validates ... ok
test normalized_log_events::tests::a_cr_at_the_truncation_offset_cannot_defeat_the_length_bound ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

## Issue 790

**Log model: loss-minimizing severity normalization with original source semantics**

**Verdict** PARTIAL

[Issue #790](https://github.com/chriscase/ContextDesk/issues/790) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `6a3c3a39`, `9ca1047e`, `91724b65`).

- The landed production severity four-tuple, confidence states and persisted legacy path are real. Nginx and guarded message inference have parser tests; schema-first Windows/Pino/Postgres/Mongo/OTel, CEF, and inverse syslog PRI are covered. Query filters and source facets use levels, and the typed severity has an ingest/package/import/reopen regression. See `crates/cd-core/src/log_analysis/severity.rs:8–26`, `severity_json.rs:43–192` and `severity_wire.rs:18–64,100–128` in that directory, `crates/cd-core/src/log_analysis/parse.rs:2127,2491–2558`, `crates/cd-core/src/log_analysis/query.rs:5134`, and `crates/cd-core/tests/severity_package_roundtrip.rs:55`.
- Loss remains on conflict paths: OTel band disagreement, mismatched generic aliases and specialized+generic ambiguity can return `missing("ambiguous")`, whose representation drops exact declared values (`crates/cd-core/src/log_analysis/severity_json.rs:43–79,133–160`; `crates/cd-core/src/log_analysis/severity.rs:20–31`). PRI maps `pri % 8`; facility is not separately represented on the stored `LogEvent`. Outcome/status/facility/stream/audit/category do not become severity, but durable separate structured fields and retention in details, exports and tools are **Unverified** beyond the flat event/original surface (`crates/cd-core/src/log_analysis/severity_wire.rs:35–50`; `crates/cd-core/src/log_analysis/store.rs:479–504`). The source severity tests and package regression prove narrower compatibility, not those loss cases.

### Verification

[Hosted job 141086834883](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834883)

```text
test typed_severity_survives_ingest_package_import_reopen_and_level_filters ... ok
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.82s
```

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::severity_json::tests::numeric_scales_require_structural_evidence_and_preserve_scalar ... ok
test log_analysis::parse::tests::source_severity_is_separate_from_inference_and_protocol_fields ... ok
test log_analysis::severity_wire::tests::pri_has_inverse_scale_and_excludes_facility ... ok
test log_analysis::store::severity_persistence_tests::severity_evidence_survives_reopen_and_legacy_null_is_not_invented ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

## Issue 791

**Log parsing: bounded recursive envelope and payload interpretation**

**Verdict** PARTIAL

[Issue #791](https://github.com/chriscase/ContextDesk/issues/791) and its 1 comment reviewed.
[Latest comment](https://github.com/chriscase/ContextDesk/issues/791#issuecomment-5128746157).
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `1d09415b`, `c4533c35`, `80185352`, `6a3c3a39`).

- Known envelopes can use a bounded inner severity extraction path that leaves an already-established envelope timestamp and severity authoritative. It checks 64 KiB, equality, JSON/logfmt/CEF recognition, and falls back (`crates/cd-core/src/log_analysis/parse.rs:578–612,3977–3986`).
- The implementation explicitly reads only one layer and returns severity, with no persisted layer stack, per-layer field/grammar/version/confidence/warning DTO or structured RFC5424 data/PRI facility preservation (`crates/cd-core/src/log_analysis/parse.rs:582–612`; `crates/cd-core/src/log_analysis/store.rs:479–504`). The full Docker/CRI/journald/syslog combinations including LEEF/HAProxy/Spring and scoped field retention are **Unverified**. Multi-layer count/depth/cycle and field bounds, stock-profile participation, inspector diagnostics, malformed/conflicting nested cases and layered throughput proof remain beyond the one-level helper; see documented landed envelope scope in `80185352`.

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::parse::tests::envelope_timestamp_survives_inner_payload_interpretation ... ok
test log_analysis::parse::tests::envelope_severity_never_overwrites_an_envelope_that_stated_one ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

[Hosted job 141086834980](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834980)

```text
test rotated_folder_ingest_preserves_source_identities_and_messages ... ok
test result: ok. 11 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.58s
```

## Issue 796

**Log ingest: bounded source adapters and encoding-aware decoding**

**Verdict** PARTIAL

[Issue #796](https://github.com/chriscase/ContextDesk/issues/796) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `34064dd4`, `d9c7db1e`, `d5f2fc29`).

- Raw files, directories and archives have bounded source intake; current logical framing starts from physical bytes converted via UTF-8 lossy decode with limits and cancellation. Preview sniffs NUL and binary versus UTF-8 and has chunk-boundary tests (`crates/cd-core/src/log_analysis/ingest.rs:808–843,2100–2185`; `crates/cd-core/src/log_analysis/import_preview.rs:791–826,2776–2817,3215`).
- A public native decoder/adapter interface exposing transport provenance before framing is **Unverified**. UTF-16 BOM decoding and deterministic journal/EVTX/macOS/OTLP/GELF source transport acquisition/export, record separators (JSON sequence and NUL), and ANSI/control handling are not proven by the UTF-8/line reader. Adapter-specific byte/time/fragment/decompression limits, structured provenance through #788/#791/#789, cross-source/encoding-confusion/round-trip tests and contributor guide remain **Unverified** at `crates/cd-core/src/log_analysis/ingest.rs:2100–2185` and `frame.rs:21–50`. Existing nested ZIP safety tests prove a narrower container boundary.

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::import_preview::tests::binary_sniffing_accepts_utf8_and_rejects_nul ... ok
test log_analysis::import_preview::tests::streaming_signature_handles_fragmented_bom_comment_without_retaining_plain_files ... ok
test log_analysis::ingest::tests::reviewed_directory_and_zip_agree_at_utf8_boundaries_and_binary_policy ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

## Issue 814

**Log time: preserve parseable offsetless timestamps on an honest local-clock axis**

**Verdict** PARTIAL

[Issue #814](https://github.com/chriscase/ContextDesk/issues/814) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `b0c29766`, `57d5feff`, `355aff81`).

- Offsetless parser input is retained as validated local text. IANA review has atomic scoped apply, explicit bounds, DST fold/gap handling, and persisted UTC revision/clear behavior (`crates/cd-core/src/log_analysis/parse.rs:123–138`; `crates/cd-core/src/log_analysis/timezone_application.rs:480–499,595,906`; `crates/cd-core/src/log_analysis/timezone_resolution.rs:634`). Wall-clock metric gating is present in `20647b1d`.
- The authoritative enum has only explicit-wall, resolved-local, order-only and legacy-unknown (`crates/cd-core/src/log_analysis/parse.rs:81–110`). Unresolved local retention is text beside order position, so the distinct persisted local axis, automatic same-clock ordering/intervals/duplicates, group/split/order-only controls, explicit alignment refusal/mapping to unrelated clocks and exact axis label remain missing. The existing test explicitly expects undo to return to order-only (`desktop/src/components/importFlow/TimeReviewCard.test.tsx`, “applies atomically, shows the scope chip, and undo returns to order-only”). Query/paging/Find/lanes/timeline/bookmark/evidence/package/chat parity, migration/re-import behavior for the new basis and native JBoss/Elasticsearch/different-clock/DST/metric-refusal proof remain **Unverified**.

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::parse::tests::timestamp_provenance_retains_local_but_not_missing_or_malformed_values ... ok
test log_analysis::timezone_application::tests::preview_apply_reopen_and_clear_are_revision_bound_and_reversible ... ok
test log_analysis::timezone_resolution::tests::dst_fold_gap_and_historic_rule_change_fail_closed ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

Local Vitest · `TimeReviewCard.test.tsx`

```text
 ✓ src/components/importFlow/TimeReviewCard.test.tsx > TimeReviewCard > applies atomically, shows the scope chip, and undo returns to order-only 202ms
Test Files  2 passed (2)
Tests  23 passed (23)
```

## Issue 819

**Noise suppression: stale rules and findings fail visibly after corpus revisions**

**Verdict** PARTIAL

[Issue #819](https://github.com/chriscase/ContextDesk/issues/819) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `0cd1bb4a`, `1fd4b7f0`, `25197985`, `24537aab`).

- Target fingerprint and revision checks leave stale rules listed with zero matches; invalid or cross-corpus lens data cannot authorize exclusions. Durable findings/saved views bind a policy and surface changed-policy review/recompute. The payload-free diagnostic snapshot, restart, stale concurrency and package tests are at `crates/cd-core/src/log_analysis/suppression.rs:618,2350–2504,2853–2915`, `crates/cd-core/src/log_analysis/suppression_lens.rs:368–435,576–619,660–694`, `crates/cd-core/src/log_analysis/package.rs:1955` and `crates/cd-core/src/investigations/mod.rs:3364–3528,3822`. Help documents stale/no-match and historical view semantics (`docs/help/log-analysis/log-explorer.md:180–206`).
- The shipped trusted Rust/Explorer lens and stale UI coverage (`desktop/src/components/logExplorer/LogExplorer.tsx:4674–4737`; `LogExplorer.test.tsx:6089`) do not establish versioned EngineClient HTTP/Mock parity. **Unverified** for the full apply/undo timezone → reanalysis → package/restart → reopen/recompute path under concurrent stale results, including consistent safe status/diagnostic exports across adapters. The existing 25k/100k enforcement test measures hot lens work separately from database query/revision rebuild (`crates/cd-core/src/log_analysis/suppression_lens.rs:717–771`).

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::suppression::tests::enabled_rule_with_reused_numeric_id_is_stale_and_matches_nothing ... ok
test log_analysis::package::tests::stale_suppression_target_round_trip_remains_durable_and_fail_closed ... ok
test log_analysis::suppression::tests::diagnostic_snapshot_is_payload_free ... ok
test log_analysis::suppression::tests::concurrent_stale_snapshot_cannot_contribute_exclusions ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test investigations::tests::investigation_policy_change_marks_finding_and_saved_view_different_policy ... ok
test investigations::tests::investigation_policy_binding_and_saved_view_survive_restart_without_payloads ... ok
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

Local Vitest · `LogExplorer.test.tsx`

```text
 ✓ src/components/logExplorer/LogExplorer.test.tsx > LogExplorer shell > reloads investigation with suspended lens and blocks Apply under different noise policy (#819) 660ms
Test Files  1 passed (1)
Tests  6 passed | 139 skipped (145)
```

## Issue 824

**Log ingest: bound 250k time-to-first-use and keep the desktop responsive**

**Verdict** PARTIAL

[Issue #824](https://github.com/chriscase/ContextDesk/issues/824) and its 0 comments reviewed.
Main history checked with `git merge-base --is-ancestor <sha> main` (exit 0 for `3777f2ad`, `274e9c65`, `cf5e9577`).

- The product has timed phases and typed progress, background import execution, cancellation and retry, validated atomic publication, bounded archive/record intake, and deferred optional embeddings at the size boundary. See `crates/cd-core/src/log_analysis/ingest.rs:193–223,757,808–843,1041,7302,7686,7796,7872,8022`; `desktop/src-tauri/src/lib.rs:11073,12884`; `docs/design/LOG_ANALYSIS.md:177`; `docs/help/log-analysis/log-explorer.md:580–604`. Core heartbeat and Explorer component regressions cannot establish native responsiveness or repaint.
- The benchmark target is deterministic: 250,000 events across 12 files, 63,883,809 source bytes and 648 expected parser templates (`docs/design/proven-methods/DEMO_EVALUATION_LAB.md:138`). It applies the production policy with the offline ConceptEmbedBackend. The benchmark asserts embedding was deferred and took zero milliseconds, so it cannot measure ONNX runtime. It times discover/read, parse/frame, persist/index, template analysis, validation and publication with core operation timers, plus a first-page query (`crates/cd-core/tests/log_lab.rs:1054–1093,1546`). The opt-in test checks a 280,000 ms local debug import budget and prints the actual phase values (`crates/cd-core/tests/log_lab.rs:1035–1120,1546`), with separate 25k and opt-in 100k paths at `:1593,1701`. The issue's historical 548 s is neither the new run nor a budget.
- **Unverified** without native/profiling evidence: concurrent window interaction, first paint preceding optional work, memory/RSS/open-file/temp-disk/statement and worst-case cancellation latency under hostile input, cancellation and retry through publication and relaunch, and SDK Tauri/HTTP/Mock ordering/error/cancellation equivalence. The phase/counter schema and source limits cited above give narrower bounds. The same-machine regression specification is separate from measured results below.

### Verification

[Hosted job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847)

```text
test log_analysis::ingest::tests::ingest_defers_embedding_and_discloses_in_progress_and_timings ... ok
test log_analysis::ingest::tests::cancellation_after_validation_before_publish_is_typed_and_atomic ... ok
test log_analysis::ingest::tests::spawn_blocking_ingest_allows_async_heartbeat_and_cancel ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
```

[Hosted job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855)

```text
test log_lab_product_scale_seven_day_25k_with_production_embed ... ok
test log_lab_ui_medium_100k_product_path_is_bounded_and_bidirectional ... ignored, explicit 100k Log Lab product-path proof
test log_lab_triage_stress_250k_product_path_is_bounded_and_truthful ... ignored, explicit 250k triage-stress product-path proof
test result: ok. 8 passed; 0 failed; 3 ignored; 0 measured; 0 filtered out; finished in 66.49s
```

Local Vitest · `ImportFlow.test.tsx`

```text
 ✓ src/components/importFlow/ImportFlow.test.tsx > ImportFlow failure, cancel, and retry > failure leaves the library unchanged and offers retry back to review 96ms
 ✓ src/components/importFlow/ImportFlow.test.tsx > ImportFlow failure, cancel, and retry > cancellation reports honestly and never claims publication 42ms
Test Files  1 passed (1)
Tests  25 passed (25)
```

**Current 250k phase timings, peak memory and packaged first paint are Unverified.** The hosted job skipped the two explicit scale tests shown above. The 25k test and heartbeat/cancellation results do not measure 250k elapsed time. The first-use test definition and budget are at `crates/cd-core/tests/log_lab.rs:1035–1120,1546`.
