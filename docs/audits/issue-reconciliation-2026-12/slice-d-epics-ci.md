# Issue reconciliation 2026-12 · Slice D (epics, CI, and release meta)

Audited `main` at [`9eb5c68d999f87de94a9e5afd04c432d962e3f5c`](https://github.com/chriscase/ContextDesk/commit/9eb5c68d999f87de94a9e5afd04c432d962e3f5c), tree
`296b169e636c216a8c9018827f3da1c46b49dd2d`. GitHub returned 23 assigned issue bodies and 88 comments.
The comment counts matched the issue API. Child scope comes from the bodies, linked child lists in the
comments, and the GitHub sub-issues endpoint. Open/closed state comes from GitHub at the audit snapshot.

Child verdicts come from the pinned draft files in [Slice A (#1206)](https://github.com/chriscase/ContextDesk/pull/1206),
[Slice B (#1207)](https://github.com/chriscase/ContextDesk/pull/1207), and [Slice C (#1208)](https://github.com/chriscase/ContextDesk/pull/1208). Their
verdicts remain provisional. “Outside A–C” means those slices did not assign a verdict. For
those children this audit reports tracker state and preserves any documented limits.
A duplicate-closure state transfers the remaining acceptance to the receiving issue.
This is a disposition proposal using the [living backlog][backlog] and the
[close-proof standard](https://github.com/chriscase/ContextDesk/blob/9eb5c68d999f87de94a9e5afd04c432d962e3f5c/docs/CLOSE_PROOF.md).

## Summary

**14 KEEP-OPEN · 2 READY-TO-CLOSE · 7 SPLIT/REWRITE**

| Issue | Title | Kind | Verdict | Evidence | What is left |
| --- | --- | --- | --- | --- | --- |
| [#91](#issue-91) | Epic: Retrieval that scales to real workspaces | Epic | KEEP-OPEN | [Slice C #117][c117] | Concurrent 50k-file indexing/turn proof |
| [#99](#issue-99) | Epic: Release engineering & open-source adoption | Epic | KEEP-OPEN | [v0.1.3 release][release], [#173 follow-up][173-proof] | Signed upgrade, working reporting channel and clean-profile quickstart proof |
| [#275](#issue-275) | Phase 2+: capture quality, relationships, Postgres, sync (trackers) | Tracker | KEEP-OPEN | [Slice C #385][c385] | Product bulk import. Later phases have separate children. |
| [#290](#issue-290) | Epic: Watchers / triggers engine on cd-server | Epic | KEEP-OPEN | [#407 merge receipt][290-last] | Desktop listing and authoring |
| [#292](#issue-292) | Epic: S3-compatible object storage (backup then index source) | Epic | KEEP-OPEN | [Slice C #420][c420] | Optional read-only S3 indexing |
| [#353](#issue-353) | Epic: Log & large-corpus analysis | Epic | KEEP-OPEN | [Slice B #359][b359] | Cloud consent and an explicit later-phase disposition |
| [#363](#issue-363) | Phase 2-4: the 'why' engine, sources, streaming (trackers) | Tracker | SPLIT/REWRITE | [Phase 2 receipt][363-last], [Slice B #359][b359] | Separate sources and live analysis from shipped tools |
| [#467](#issue-467) | Epic: Rich log corpus UX + versioned portable handoff packages | Epic | KEEP-OPEN | [Slice A #472][a472] | Relative time, restart, package round-trip and visual proof |
| [#480](#issue-480) | Epic: Log Investigation Workspace (multi-window explorer + corpus chat + time-linked lanes) | Epic | KEEP-OPEN | [Slice A #486][a486], [#525](#issue-525) | Lane behavior and owner acceptance |
| [#496](#issue-496) | Epic: Log capabilities — scale, reliability, finish (post-#480) | Epic | KEEP-OPEN | [Hardening receipt][496-audit], [#525](#issue-525) | Owner dev/package proof and shared lane recheck |
| [#511](#issue-511) | Log Explorer later: timeline strip, FTS, bookmarks in package, live tail | Tracker | SPLIT/REWRITE | [Deferred-work comment][511-last] | Isolate the remaining non-blocking proposals |
| [#525](#issue-525) | OWNER ACTION REQUIRED — Chris: complete the real Log Explorer GUI acceptance run | Owner action | KEEP-OPEN | [Native progress / owner handoff][525-last] | Chris’s exact-current-main acceptance |
| [#722](#issue-722) | Epic: transparent multi-model investigation pipeline | Epic | KEEP-OPEN | [Child plan][722-plan], [Slice C #724][c724] | Role bindings, evaluation, packaged matrix |
| [#731](#issue-731) | Build acceleration: reuse safe local and hosted compiler caches without relaxing gates | CI / build | KEEP-OPEN | [Owner cache criteria][731-owner], [main cache evidence][main-aggregate] | Controlled timing and clean-clone proof |
| [#826](#issue-826) | Epic: reusable ContextDesk engine and SDK boundaries for Rust, React, Node, and Python | Epic | KEEP-OPEN | [Slice C #872][c872] | Configured GUI policy, transport conformance and external consumer |
| [#845](#issue-845) | Investigate Docker Desktop Linux VM kernel panic in Linux GUI acceptance harness | Reliability | KEEP-OPEN | [Issue body][845-body], [hosted GUI][main-gui] | Root cause and safe vendor or reproduction evidence |
| [#861](#issue-861) | CI: add working-branch Windows portability preflight and preserve full-matrix failure evidence | CI | SPLIT/REWRITE | [CI concurrency][ci], [tracker follow-up][861-last] | Windows preflight, interrupted-run receipts and sweeper |
| [#862](#issue-862) | Post-RC integration: reconcile forensic trace V1 and repository health metrics | Release meta | SPLIT/REWRITE | [Two unreconciled lanes][862-body] | Independent trace and metrics recovery/qualification |
| [#876](#issue-876) | Epic: source-neutral incident-triage evaluation and comparison bench | Epic | SPLIT/REWRITE | [Closed children and scope caveat][876-last] | Separate shipped bench from broader visibility/quality |
| [#883](#issue-883) | Epic: internal web collaboration and case-memory layer (separately deployable, working name cd-collab) | Epic | SPLIT/REWRITE | [Closed children and boundary caveat][883-last], [living backlog][backlog] | Update baseline to shipped War Room boundaries |
| [#895](#issue-895) | Branch cleanup inventory (2026-08-15) | Release meta | READY-TO-CLOSE | [August receipt][895-receipt], [38-ref comparison](#issue-895) | Close the completed August record after review. December policy snapshot unverified. |
| [#899](#issue-899) | CI: path-filter PR rust shards and run nightly gui-accept | CI | SPLIT/REWRITE | [Classifier][classifier], [nightly run][main-gui] | Align bench-only requirement and CI documentation with real dependency gate |
| [#900](#issue-900) | Import: fail-closed outcome contract and no member-path leak | Release / import | READY-TO-CLOSE | [Receiving PR][945], [main Rust][main-aggregate], [main GUI][main-gui] | Review the draft close proof |

## Issue 91

[GitHub issue #91](https://github.com/chriscase/ContextDesk/issues/91) · **KEEP-OPEN**

The last [child audit][91-audit] identifies #117 as the only remaining epic blocker. The draft Slice C verdict still calls for an active-indexing signal and a concurrent 50k-file turn. Preserve the persistent/incremental, budget and retrieval work already recorded in the child audit.

| Child | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #115 persistent index | Closed | Outside A–C |
| #116 filesystem watcher | Closed | Outside A–C |
| #117 bounded 50k-file indexing | Open, P1 | [C · PARTIAL][c117] |
| #118 configurable live router budgets | Closed | Outside A–C |
| #119 hybrid embedding search | Closed | Outside A–C |
| #120 golden retrieval evaluation | Closed | Outside A–C |

The comment also references closed #110 as related host lifecycle work. The epic places that work outside its scope.

## Issue 99

[GitHub issue #99](https://github.com/chriscase/ContextDesk/issues/99) · **KEEP-OPEN**

The [last epic comment][99-last] identified missing multi-OS installers. That gap is resolved by the [successful tag-driven release][release-ci] at `f703fa3a212cd359179ed65589d936f93621c16d` and the published [v0.1.3 assets][release], which include macOS DMG, Windows MSI/NSIS, and Linux AppImage/deb/RPM. The [README screenshot close proof][176-proof] resolved the old screenshot gap and uses the repository’s media directory. The current README documents the Ollama-only path at lines 565–581.

| Child | GitHub state | Slice A–C verdict and tracker evidence |
| --- | --- | --- |
| #172 tagged Tauri release | Closed | Outside A–C. [Tag and installer close proof][172-proof] |
| #173 signed opt-in updater | Closed | Outside A–C. [Close comment leaves signed install round-trip unverified][173-proof] |
| #174 branding-derived app identity | Closed | Outside A–C. [Branding generator and rename test][174-proof] |
| #175 community scaffolding | Closed | Outside A–C. [Templates, conduct and operator settings][175-proof] |
| #176 README and Ollama | Closed | Outside A–C. [Captured desktop screenshot][176-proof] |
| #177 security reporting | Closed | Outside A–C. [Reporting routes with owner enablement residual][177-proof] |
| #178 cross-platform core verification | Closed | Outside A–C. [Offline keychain/path coverage][178-proof] |

The early comment also lists closed #171, a related cd-server LAN hardening issue outside the body’s release checklist. The release assets establish signing inputs and distribution. The signed install prompt and end-to-end upgrade remain unverified by the cited evidence. `SECURITY.md:7–13` documents channel enablement and a private fallback. A working reporting channel and a clean-profile Ollama-only cited answer are unverified here. Retain the epic for those literal adoption checks and preserve the completed installer proof.

## Issue 275

[GitHub issue #275](https://github.com/chriscase/ContextDesk/issues/275) · **KEEP-OPEN**

The [privacy follow-up][275-last] records the landing of tag redaction and fail-loud cleanup via #422 and leaves the umbrella open. Slice C independently marks bulk import as partial. The memory design describes Phase 3 and Phase 4 as separate contracts. [Memory design][memory-design]

| Child | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #381 cue extraction / proposals | Closed | Outside A–C |
| #382 review inbox approval | Closed | Outside A–C |
| #383 salience and dedup | Closed | Outside A–C |
| #384 edges, expansion and decay | Closed | Outside A–C |
| #385 bulk import and purge | Open, P1 | [C · PARTIAL][c385] |
| #409 subject identity, contradiction, AsOf and Postgres | Open, P2 | [C · NOT-STARTED][c409] |
| #410 authoritative memory sync | Open, P2 | [C · PARTIAL][c410] |

The Phase 2 blocker is an operator product path for idempotent bulk import with the promised bookmark behavior. Keep the later phases owner-gated under their existing children.

## Issue 290

[GitHub issue #290](https://github.com/chriscase/ContextDesk/issues/290) · **KEEP-OPEN**

The body names four work items and links the closed discovery spike #279. The GitHub sub-issues endpoint returns an empty list. No numbered implementation child or A–C verdict was found for the four checklist items.

| Checklist child | State and proof |
| --- | --- |
| Server watch-definition CRUD | Merged in [#407][407] at `edd2f84367852ee51855f02156c024a2b1b7b0e9`. The [merge receipt][290-last] covers workspace-scoped admin CRUD. |
| Scheduler and jitter | Same merge and receipt cover wait floor, deterministic jitter and persistence. |
| Chat-bridge notification | Same merge and receipt cover Telegram NOTIFY and event deduplication. |
| Desktop authoring UI | Open residual per the merge receipt and the desktop ownership in [ADR 0004][watcher-adr]. Listing and authoring remain unverified. |

Keep this open for the explicit desktop requirement. Any future UI acceptance should exercise list/create/edit/disable through the existing authorized server path.

## Issue 292

[GitHub issue #292](https://github.com/chriscase/ContextDesk/issues/292) · **KEEP-OPEN**

The body marks backup/export Phase A complete, with hosted receipts for the offline store fake, endpoint hardening and confirmed product export. The index-source Phase B still has a separate acceptance contract under [ADR 0006][s3-adr].

| Child | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #417 object store + deterministic fake | Closed | Outside A–C |
| #418 S3-compatible backup backend | Closed | Outside A–C |
| #419 human-confirmed backup/export | Closed | Outside A–C |
| #420 optional read-only S3 index source | Open, P3 | [C · NOT-STARTED][c420] |

Closed #281 is the discovery spike. The living War Room backlog records shipped S3-compatible evidence storage and keeps additional storage operations in the successor queue. Workspace indexing remains its own optional surface and needs enrollment, indexing, refresh and provenance proof before the parent meets its written close rule. [Living backlog][backlog]

## Issue 353

[GitHub issue #353](https://github.com/chriscase/ContextDesk/issues/353) · **KEEP-OPEN**

The historical [Phase 1 status comment][353-last] predates the reopening of #359. Slice B records the desktop-local default and the unresolved per-corpus cloud confirmation. The Phase 1 definition of done still applies, including the large-corpus local path in `docs/design/LOG_ANALYSIS.md:7–11,128–132`.

| Child | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #354 vector index | Closed | Outside A–C |
| #355 ingest | Closed | Outside A–C |
| #356 templating | Closed | Outside A–C |
| #357 ingest redaction | Closed | Outside A–C |
| #358 columnar event store | Closed | Outside A–C |
| #359 template embedding and cloud opt-in | Open, P1 | [B · PARTIAL][b359] |
| #360 hybrid search | Closed | Outside A–C |
| #361 clustering and timeline | Closed | Outside A–C |
| #362 corpus lifecycle and desktop surface | Closed | Outside A–C |
| #363 Phase 2–4 tracker | Open, P2 | Outside A–C. [Slice D recommendation](#issue-363) |

The body cites #346 as shared memory/vector context. Keep #353 open for #359 and resolve the later-phase tracker’s scope explicitly before an epic close. The current open P1 state of #359 supersedes the historical Phase 1 close claim.

## Issue 363

[GitHub issue #363](https://github.com/chriscase/ContextDesk/issues/363) · **SPLIT/REWRITE**

The [tracker’s comment][363-last] attributes the Phase 2 analysis tools to #375 at `19594775d05cd759ae501f2f2b19611599d93eb1`. The body still tracks cloud consent, sources and live streaming.

| Child or dependency | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #376 correlate, #377 anomalies, #378 trace | Each closed | Outside A–C |
| #359 cloud embedding consent | Open, P1 | [B · PARTIAL][b359] |
| #292 S3 source dependency | Open, P3 | Outside A–C. See [#292](#issue-292) and its [Slice C · NOT-STARTED child #420][c420]. |
| #290 watchers dependency | Open, P2 | Outside A–C. See [#290](#issue-290). |
| Unnumbered source adapters, conditional sharding and live tail | Unverified | No A–C verdict |

Proposed issue wording

> Deferred log sources and live analysis. Record the shipped Phase 2 tools, link the outstanding cloud-consent contract to #359, and track source enrollment and live tail as independently accepted proposals. Require a measured pressure case before scheduling sharding.

The current War Room backlog already has S3 evidence storage and governed storage successors. Keep desktop corpus-source enrollment distinct from those shipped storage capabilities. [Living backlog][backlog]

## Issue 467

[GitHub issue #467](https://github.com/chriscase/ContextDesk/issues/467) · **KEEP-OPEN**

The [final epic audit][467-last] identifies the remaining list/detail proof and records the resolved compatibility wording: exact v1 dispatch, independent frozen v1 fixtures, too-new refusal, and N/N−1 beginning with the first real v2.

| Child | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #468 persisted rich ingest stats | Closed | Outside A–C |
| #469 portable package | Closed | Outside A–C |
| #470 package compatibility | Closed | Outside A–C |
| #471 wizard stats | Closed | Outside A–C |
| #472 Logs list/detail and toolbar | Open, P1 | [A · PARTIAL][a472] |
| #473 docs/Help/CLAIMS | Closed | Outside A–C |
| #476 bounded package import | Closed | Outside A–C |

#464 is a closed related bug. #466 is a superseded PR, with receiving paths named in the epic comment. Complete #472’s relative-time, restart, confirmed package round-trip and visual proof. The separate War Room archive/label-history contract does not supply desktop package proof. [Living backlog][backlog]

## Issue 480

[GitHub issue #480](https://github.com/chriscase/ContextDesk/issues/480) · **KEEP-OPEN**

The [child list and post-promotion audit][480-audit] cover the Explorer shell through lane/navigation behavior. The later [consolidation][480-last] transferred native acceptance to #525. GitHub also shows #486 reopened. Slice A calls out a composed time-scale and persistence residual.

| Child | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #481 design, #482 DuckDB queries | Each closed | Outside A–C |
| #483 shell and single lane | Closed as duplicate of #525 | Outside A–C |
| #484 linked chat, #485 bookmarks | Each closed | Outside A–C |
| #486 lanes, linked time, and gaps | Open, P1 | [A · PARTIAL][a486] |
| #487 responsive UX/a11y | Closed as duplicate of #525 | Outside A–C |
| #516 scoped view context, #517 lane time quality | Each closed | Outside A–C |
| #519 capability parity, #520 real lifecycle | Each closed as duplicate of #525 | Outside A–C |
| #525 owner acceptance | Open, P1 | Outside A–C. [Owner tracker](#issue-525) |

Related #503 (P0) and #510 (P1) are closed as duplicates of #525. Closed #521/#522/#523 are separate timeline and search work, and open #511 remains non-blocking. Complete #525 and independently resolve #486’s current proof gap before recommending closure.

## Issue 496

[GitHub issue #496](https://github.com/chriscase/ContextDesk/issues/496) · **KEEP-OPEN**

[#524’s post-promotion evidence][496-audit] covers atomic publication, truthful reporting, context, aggregation and local embedding. The [consolidation comment][496-last] moves overlapping lifecycle proof to #525. Its earlier hardening audit also maps #486 to the lane behavior that this epic promises.

| Child | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #497 window/ingest, #498 cancel, #499 ZIP streaming, #500 line streaming, #501 progress | Each closed | Outside A–C |
| #502 ingest guards/defer | Closed | Outside A–C |
| #503 real window lifecycle | Closed as duplicate of #525 | Outside A–C |
| #504 keyset, #505 lane paging, #506 linked chat, #507 navigation, #508 Help, #509 claims | Each closed | Outside A–C |
| #510 dual-layout proof | Closed as duplicate of #525 | Outside A–C |
| #511 deferred follow-ups | Open, P3, non-blocking | Outside A–C. [Tracker](#issue-511) |
| #514 publication, #515 counts, #516 viewport scope, #517 time quality, #518 local embedding | Each closed | Outside A–C |
| #519 capability parity, #520 real workflow | Each closed as duplicate of #525 | Outside A–C |
| #525 owner acceptance | Open, P1 | Outside A–C. [Owner tracker](#issue-525) |

Mapped historical #483 and #487 are closed as duplicates of #525. The mapped #486 is open P1 and [A · PARTIAL][a486]. Recheck the shared lane requirement before closure. Open P1 #359 is [B · PARTIAL][b359], explicitly excluded from this epic’s owner-acceptance scope. #484, #521, #522 and #523 are closed related work. #495 is the historical precursor PR. The remaining owner proof covers large ZIP import/cancel, lifecycle, responsive UX and practical multi-lane behavior.

## Issue 511

[GitHub issue #511](https://github.com/chriscase/ContextDesk/issues/511) · **SPLIT/REWRITE**

The [latest tracker comment][511-last] expressly preserves unfinished FTS, portable bookmark, live-tail and further timeline scope. It records the bounded Navigator shipped by #628 as one completed item.

| Child or dependency | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #521 remove eager overview timeline, #522 bounded time navigator, #523 bounded contextual search | Each closed | Outside A–C |
| #290 watcher engine | Open, P2 | Outside A–C. [Watcher tracker](#issue-290) |

Proposed issue wording

> Deferred desktop Log Explorer follow-ups. Preserve #521–#523 as completed predecessors. Track full-text indexing, portable bookmark round-trip, live tail, and any distinct timeline-strip outcome as separate proposals with owner priority and measurable acceptance.

Preserve the explicit non-blocking relationship to #480 and #496. War Room label-browse and portable-history work have their own shipped and deferred contracts. [Living backlog][backlog]

## Issue 525

[GitHub issue #525](https://github.com/chriscase/ContextDesk/issues/525) · **KEEP-OPEN**

The issue is open P1, labeled `owner-action` and assigned to Chris. The [latest owner-proof handoff][525-last] records native development and packaged progress on `cb312628a3fccdeae2aeb46f07d4760de34994e1`, including synthetic 25k/100k corpora, repeated lifecycle checks and linked-chat exercises. Its remaining evidence is the owner’s readiness verdict, representative privacy-approved qualification and optional provider-specific follow-up. Exact-current-main owner acceptance is unverified in this audit.

| Consolidated proof or fixture | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #483, #487, #503, #510, #519, #520 | Each closed as duplicate of #525 | Outside A–C |
| #526 synthetic acceptance corpus | Closed | Outside A–C |

Earlier owner comments report defects from older builds. Use the latest comment and issue checklist for the remaining proof and keep the owner decision with Chris. Automation and historical artifacts do not close either parent epic.

## Issue 722

[GitHub issue #722](https://github.com/chriscase/ContextDesk/issues/722) · **KEEP-OPEN**

Use the [dependency-ordered implementation plan][722-plan] and the draft child verdicts. #724 is P1 and needs owner proof. The explicit role bindings and evaluation coverage also remain incomplete.

| Child | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #723 role hints and recommendations | Open, P2 | [C · PARTIAL][c723] |
| #724 exact capability qualification | Open, P1 | [C · DONE-EXCEPT-OWNER-PROOF][c724] |
| #725 governed orchestration and fallbacks | Open, P2 | [B · PARTIAL][b725] |
| #726 deterministic evaluation | Open, P2 | [B · PARTIAL][b726] |
| #727 optional adaptive routing | Open, P2 | [C · NOT-STARTED][c727] |

The plan names prerequisites #649 (open, [B · DONE-EXCEPT-OWNER-PROOF][b649]), #650 (open, [B · DONE-EXCEPT-OWNER-PROOF][b650]), #678 (open P2, [C · DONE-EXCEPT-OWNER-PROOF][c678]), #719 (closed P1, outside A–C), and #359 (open P1, [B · PARTIAL][b359]). The packaged role/failure matrix and explicit role/egress/fallback behavior remain necessary. The War Room’s recorded benchmark and human-review handoffs supply neither provider qualification nor measured review quality. [Living backlog][backlog]

## Issue 731

[GitHub issue #731](https://github.com/chriscase/ContextDesk/issues/731) · **KEEP-OPEN**

The [owner requirement][731-owner] makes the accelerator optional for a clean public clone. `AGENTS.md` documents shared cache activation. The [Ubuntu aggregate log][main-aggregate] records warm-cache results for all eight shards, and `.github/workflows/ci.yml:502–519` records a restored-cache fingerprint and compiled-artifact check. The tracker’s [release cache note][731-cache] records supporting Windows/macOS results at a historical PR.

The controlled cold/warm/cache-miss/changed-lockfile table, clean public source-build proof across the supported targets, and restore/upload/eviction measurement are unverified. Preserve ordinary source builds and full test inventory. Coordinate exact-head failure evidence with [#861](#issue-861). #893 is historical PR evidence and #898 is an open related issue, outside A–C.

## Issue 826

[GitHub issue #826](https://github.com/chriscase/ContextDesk/issues/826) · **KEEP-OPEN**

The [epic’s scope comment][826-child] designates #872 as the implementation slice. Its open P1 [Slice C · PARTIAL][c872] verdict leaves the configured desktop policy path, complete execution evidence and scoped live validation outstanding. The epic separately requires Rust, React, Node and Python conformance and validation by an external application before stable v1. The [living backlog][backlog] and #883’s deployed War Room boundary do not supply that external SDK proof.

| Related product work named in the body | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #532, #646, #656 | Each open | [B · #532 PARTIAL][b532], [B · #646 PARTIAL][b646], [B · #656 PARTIAL][b656] |
| #678 | Open | [C · DONE-EXCEPT-OWNER-PROOF][c678] |
| #722 | Open | Outside A–C. [Slice D recommendation](#issue-722) |
| #751, #759, #763 | Each open | [B · #751 PARTIAL][b751], [B · #759 PARTIAL][b759], [B · #763 PARTIAL][b763] |
| #819, #824 | Each open | [B · #819 PARTIAL][b819], [B · #824 PARTIAL][b824] |

These related products have independent issue scopes. Keep the SDK epic open on #872 and the epic-level HTTP/streaming parity, language samples, packaging and external-consumer proof.

## Issue 845

[GitHub issue #845](https://github.com/chriscase/ContextDesk/issues/845) · **KEEP-OPEN**

The body records a local Docker Desktop/Linux VM incident with an unknown workload trigger and private diagnostics. It has zero comments and no linked implementation children. The [hosted Linux GUI run][main-gui] uses GitHub’s Ubuntu runner and supplies a successful alternative validation path for the current project. Root-cause assessment, safe reproduction or a vendor-reportable bundle are unverified. Keep this scoped to an owner-controlled local reliability investigation. No private diagnostics were needed for this audit.

## Issue 861

[GitHub issue #861](https://github.com/chriscase/ContextDesk/issues/861) · **SPLIT/REWRITE**

The [follow-up comment][861-last] splits #898 and #899 from the broader matrix plan. #898 is open, with related draft #1205. #899 is open and has the [Slice D disposition](#issue-899). Both sit outside A–C. The body excludes closed #178 from rework. #731 remains the related [cache tracker](#issue-731).

`.github/workflows/ci.yml:43–47` still cancels obsolete PR runs. Lines 522–566 set a shard deadline and attempt a result upload with `if: always()`. The [main aggregate log][main-aggregate] proves complete accounting on a success run. It does not establish that an interrupted job always leaves evidence. The literal Windows working-branch mutation suite, cross-run failure preservation, and exact-head catch-up sweeper are unverified. The Ubuntu lane now uses a manifest and separate shard units. This differs from the original single `cargo test --workspace --no-fail-fast` deployment proposal. [Shard inventory design][required-check]

Proposed issue wording

> Preserve full-matrix evidence and add fast Windows portability feedback. Specify exact-SHA job behavior across superseding pushes, test failure and runner interruption. Keep #898 on Ubuntu receipt publication and #899 on path routing/nightly GUI. Track a working-branch preflight and any catch-up sweeper independently with mutation, deduplication and inventory proofs.

## Issue 862

[GitHub issue #862](https://github.com/chriscase/ContextDesk/issues/862) · **SPLIT/REWRITE**

The issue names two independent post-RC lanes and no numbered children. Track A’s named source commit `ba428326387bead6b687be5f5c5b4e879af08da1` is unavailable in the fetched Git refs, and GitHub advertises no `feature/forensic-trace-v1` head. Track B’s `feature/repository-health-metrics-v1` still points to `701c01eaae2da64bec0a7e2c0ad2ff68d3bcc9a5`. Its `git merge-base --is-ancestor <sha> origin/main` exited 1. The requested repository-health script and test names are absent from the audited main tree. Equivalent implementations and reconciled proof remain unverified.

Proposed issue wording

> Post-RC follow-ups. Recover the forensic-trace source and qualify the opt-in, bounded desktop/CLI export with privacy and no-clobber proof. Recover the metrics source, regenerate against the receiving Git index, and prove deterministic, fresh output with the stated Python requirement.

Keep the two review decisions independent.

## Issue 876

[GitHub issue #876](https://github.com/chriscase/ContextDesk/issues/876) · **SPLIT/REWRITE**

The [epic comment][876-last] confirms all five children closed and identifies the main-tree caveat. `crates/cd-triage-bench/README.md:8–20` records the supported offline comparison and explicitly holds broader provider, visibility and readiness claims. Goal 09 adds a separately authorized, owner-only handoff of accepted human decisions to the existing offline bench. The living backlog defers measured review quality. [Goal 09 and backlog][backlog]

| Child | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #877 versioned domain and store | Closed | Outside A–C |
| #878 manual imports / provenance | Closed | Outside A–C |
| #879 public SDK adapter | Closed | Outside A–C |
| #880 expert adjudication | Closed | Outside A–C |
| #881 reproducible backtest/reporting | Closed | Outside A–C |

Linked #727 (open, [C · NOT-STARTED][c727]), #867 (open, [C · PARTIAL][c867]), #872 (open, [C · PARTIAL][c872]), and open #826 and #722 are dependencies or invariants outside the epic’s five-child close set. Proposed issue wording

> Qualify the shipped offline comparison bench and Goal 09 handoff. Record v1 fixture-backed comparisons as shipped. Track broader visibility shapes, release qualification and measured provider/review quality under separately accepted contracts. Preserve evidence-class and routing-state boundaries.

The parent’s broader readiness remains unverified.

## Issue 883

[GitHub issue #883](https://github.com/chriscase/ContextDesk/issues/883) · **SPLIT/REWRITE**

The [epic comment][883-last] credits all five close proofs and names boundary text that has aged. The [Collab CI job][collab-proof] is green at `3274096dea4233a9577f2f150c3ddc0406223af7`. The living backlog identifies the current separate collaboration service, shared handoffs, append-only human assessments and an explicitly authorized offline benchmark export. These capabilities exceed the original envelope. [Living backlog][backlog]

| Child | GitHub state | Slice A–C verdict |
| --- | --- | --- |
| #884 service and persistence | Closed | Outside A–C |
| #885 LDAP, roles and audit | Closed | Outside A–C |
| #886 cases and evidence | Closed | Outside A–C |
| #887 source catalog and manual import | Closed | Outside A–C |
| #888 share-safe export | Closed | Outside A–C |

Related #872 (open, [C · PARTIAL][c872]), #867 (open, [C · PARTIAL][c867]), #727 (open, [C · NOT-STARTED][c727]), #532 (open, [B · PARTIAL][b532]), closed #167 and open #876 are boundary references. Reconcile the original restrictions on presence and adjudication with the delivered product before closing the epic.

Proposed issue wording

> War Room service baseline and boundaries. Preserve #884–#888 as the v1 deployment, identity, provenance, import and share-safe export receipt. Record collaboration presence and attributed human assessment as shipped. Keep deterministic scoring in the separate bench, with an explicit authorized export/import boundary, and track future integration through the public SDK.

The old blanket boundary and the equivalent present-day cross-service acceptance remain unverified.

## Issue 895

[GitHub issue #895](https://github.com/chriscase/ContextDesk/issues/895) · **READY-TO-CLOSE**

This is the completed August communications record. The [August delete receipt][895-receipt] lists 38 deletions, zero failures and 64 refs at that snapshot. All 38 named refs are absent from the live branch list. For December, the [public repository event feed](https://api.github.com/repos/chriscase/ContextDesk/events) returned 22 named branch deletions on December 5 UTC, all absent from the audit’s remote ref list. The handoff’s full batch of 46 deletions and 47 branches retained under written policy remains unverified. The live read listed 55 refs before this draft and describes a later snapshot. The living backlog records several historical branches and evidence as retained. [Living backlog][backlog]

There are no child issues. The historical August inventory has its own completion proof, independent of the later cleanup. The close draft describes the completed August pass only.

### Draft close comment

> #895 documented the August 15 branch inventory and carried its executed receipt. The August record lists 38 safe deletions with zero failures and preserves the retained categories for that snapshot. I compared all 38 names with the current read-only remote refs.
>
> Inventory baseline on main: `01be776bce666f2fc0ce63535d6b0a9d3f14bb2e` ([#891](https://github.com/chriscase/ContextDesk/pull/891)). [August deletion receipt](https://github.com/chriscase/ContextDesk/issues/895#issuecomment-5303431256).
>
> ```text
> $ git merge-base --is-ancestor 01be776bce666f2fc0ce63535d6b0a9d3f14bb2e origin/main
> $ printf 'exit=%s\n' "$?"
> exit=0
> August deletion list: 38 named, 38 absent, 0 present today
> ```
>
> Adversarial: CONFIRMED — checked every named August deletion against the live refs and used the dated receipt for the August totals.
>
> Agent: codex
>
> Model: gpt-6
>
> Handbook impact: none, because the issue is a historical branch inventory.

## Issue 899

[GitHub issue #899](https://github.com/chriscase/ContextDesk/issues/899) · **SPLIT/REWRITE**

[#908][908] at `d060c8aa4aea9031a24c4034a9872daae1ba7478` initially added PR routing and optional nightly GUI. The current classifier changed in `2945a0778ad68c332cd333691d890f8450b7e87a`. The [classifier][classifier], [test][classifier-test], and `crates/cd-cli/Cargo.toml:17–20` establish the dependency reason. `docs/CI_REQUIRED_CHECKS.md:99–107` still describes the earlier bench-only routing and should be reconciled with the executed workflow.

| Literal checklist | Result at audited main |
| --- | --- |
| Collab-only or bench-only PR skips Ubuntu shards 1–8 | Partial. Synthetic collab-only emits `surface=collab-only`, `run_ubuntu=false`. Bench-only emits `surface=full`, `run_ubuntu=true` because shipped Rust targets depend on the bench. The collab PR job keeps its own path-triggered checks. |
| A Rust crate change requires the Ubuntu aggregate | Confirmed by synthetic `cd-core` input (`surface=full`, `run_ubuntu=true`), `.github/workflows/ci.yml:568–619`, and the live branch rules API requiring `rust tests (ubuntu aggregate)`. |
| Nightly GUI produces a usable log on a no-change night | Confirmed by `.github/workflows/gui-accept.yml:5–10,61–83` and two [successive scheduled runs][prior-gui] at the same main SHA, including the [latest release-host log][main-gui]. |
| No test is skipped to manufacture green routing | The full route accounts for 168/168 test units. The isolated collab route validates its dedicated surface. The synthetic path tests and workflow checks passed. [Main aggregate][main-aggregate] |

```text
$ sh scripts/tests/ci_path_filter_test.sh
path-aware workflow contracts ok
ci_path_filter_test: OK
```

Proposed issue wording

> Keep isolated collab PRs on their dedicated validators. Run the full required Rust aggregate for changes in the bench dependency graph. Run optional Linux release-host GUI acceptance nightly with retained logs. Keep the required-check documentation aligned with the actual routes.

Related #861 and #731 remain separate.

## Issue 900

[GitHub issue #900](https://github.com/chriscase/ContextDesk/issues/900) · **READY-TO-CLOSE**

The [issue update][900-last] identifies #945’s merge `ec4fb0f327a32b5998875c5649dd25a5d01034e4` as the receiving commit. Both required hosted runs now identify main `9eb5c68d999f87de94a9e5afd04c432d962e3f5c` as their head. There are no child issues or A–C verdicts. #853 is separate successful-import diagnostic work.

| Literal checklist | Evidence |
| --- | --- |
| Missing outcome cannot render complete | `desktop/src/components/importFlow/ImportFlow.test.tsx:569–627` pins UNKNOWN and no invented completion. [Exact-main desktop job][main-desktop] |
| Rejected ingest carries a classified Tauri error | `desktop/src-tauri/src/lib.rs:10763–10810,10884–10929` maps a rejected ingest into the typed outcome. [#945][945] records five Tauri projection tests on the port. Current main’s [renderer test][main-desktop] exercises the typed rejection. |
| Desktop and CLI errors seal internal member frames | Current `desktop/src/lib/importOutcome.test.ts` and `crates/cd-cli/tests/import_outcome_cli.rs:294–373` cover the boundary independently. [Exact-main CLI test][main-cli] |
| Hosted Rust aggregate and Linux GUI green with code on main | [Rust aggregate][main-aggregate], [Linux release-host WebDriver][main-gui], and the ancestry below. |

The WebDriver run exercises the production release-host import, cancel/retry and Explorer scenarios. The synthetic rejected archive classification and marker assertion are exercised through the real CLI entry point. Desktop guard cases use renderer/DTO tests and source review alongside the release-host run.

### Draft close comment

> #900’s import port keeps a missing outcome UNKNOWN, carries the classified rejection into the Tauri error, and seals internal member frames at the CLI and desktop presentation boundaries.
>
> Merged: `ec4fb0f327a32b5998875c5649dd25a5d01034e4` ([PR #945](https://github.com/chriscase/ContextDesk/pull/945)). Reviewed main: `9eb5c68d999f87de94a9e5afd04c432d962e3f5c`.
>
> ```text
> $ git merge-base --is-ancestor ec4fb0f327a32b5998875c5649dd25a5d01034e4 origin/main
> $ printf 'exit=%s\n' "$?"
> exit=0
> $ git merge-base --is-ancestor 9eb5c68d999f87de94a9e5afd04c432d962e3f5c origin/main
> $ printf 'exit=%s\n' "$?"
> exit=0
> test rejected_import_names_the_member_and_publishes_nothing ... ok
> [shard 5/8] PASS   (3/21)  cd-cli/test/import_outcome_cli  4 tests, 0 ignored, 2s
> coverage: 168/168 workspace test units accounted for
> GATE: Linux release-host GUI scenarios passed in 1414150ms
> ```
>
> [CLI shard](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855) · [Rust aggregate](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141096484162) · [Desktop renderer](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141075625225) · [Linux GUI](https://github.com/chriscase/ContextDesk/actions/runs/48486973463/job/148948167706)
>
> Adversarial: CONFIRMED — checked the missing-outcome fallback, the typed rejection projection and the real CLI synthetic corrupt-archive path against the exact-main jobs. The GUI run provides release-host integration. The renderer and projection cases supply the missing and rejected outcome assertions.
>
> Agent: codex
>
> Model: gpt-6
>
> Handbook impact: none, because this disposition records existing acceptance evidence.

[backlog]: https://github.com/chriscase/ContextDesk/blob/9eb5c68d999f87de94a9e5afd04c432d962e3f5c/docs/design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md#L38-L187
[required-check]: https://github.com/chriscase/ContextDesk/blob/9eb5c68d999f87de94a9e5afd04c432d962e3f5c/docs/CI_REQUIRED_CHECKS.md#L67-L97
[ci]: https://github.com/chriscase/ContextDesk/blob/9eb5c68d999f87de94a9e5afd04c432d962e3f5c/.github/workflows/ci.yml#L43-L47
[classifier]: https://github.com/chriscase/ContextDesk/blob/9eb5c68d999f87de94a9e5afd04c432d962e3f5c/scripts/ci_classify_paths.sh#L1-L42
[classifier-test]: https://github.com/chriscase/ContextDesk/blob/9eb5c68d999f87de94a9e5afd04c432d962e3f5c/scripts/tests/ci_path_filter_test.sh
[memory-design]: https://github.com/chriscase/ContextDesk/blob/9eb5c68d999f87de94a9e5afd04c432d962e3f5c/docs/design/MEMORY.md#L222-L229
[watcher-adr]: https://github.com/chriscase/ContextDesk/blob/9eb5c68d999f87de94a9e5afd04c432d962e3f5c/docs/adr/0004-watchers-triggers.md#L14
[s3-adr]: https://github.com/chriscase/ContextDesk/blob/9eb5c68d999f87de94a9e5afd04c432d962e3f5c/docs/adr/0006-s3-object-storage.md#L14-L17
[release]: https://github.com/chriscase/ContextDesk/releases/tag/v0.1.3
[release-ci]: https://github.com/chriscase/ContextDesk/actions/runs/32927840691
[main-aggregate]: https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141096484162
[main-desktop]: https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141075625225
[main-cli]: https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855
[main-gui]: https://github.com/chriscase/ContextDesk/actions/runs/48486973463/job/148948167706
[prior-gui]: https://github.com/chriscase/ContextDesk/actions/runs/48243310774
[collab-proof]: https://github.com/chriscase/ContextDesk/actions/runs/44248440204/job/134612963142
[407]: https://github.com/chriscase/ContextDesk/pull/407
[908]: https://github.com/chriscase/ContextDesk/pull/908
[945]: https://github.com/chriscase/ContextDesk/pull/945
[845-body]: https://github.com/chriscase/ContextDesk/issues/845
[862-body]: https://github.com/chriscase/ContextDesk/issues/862
[91-audit]: https://github.com/chriscase/ContextDesk/issues/91#issuecomment-5066954362
[99-last]: https://github.com/chriscase/ContextDesk/issues/99#issuecomment-5066055538
[172-proof]: https://github.com/chriscase/ContextDesk/issues/172#issuecomment-7251396846
[173-proof]: https://github.com/chriscase/ContextDesk/issues/173#issuecomment-5009417949
[174-proof]: https://github.com/chriscase/ContextDesk/issues/174#issuecomment-5008812488
[175-proof]: https://github.com/chriscase/ContextDesk/issues/175#issuecomment-5008758114
[176-proof]: https://github.com/chriscase/ContextDesk/issues/176#issuecomment-5040925407
[177-proof]: https://github.com/chriscase/ContextDesk/issues/177#issuecomment-5008691196
[178-proof]: https://github.com/chriscase/ContextDesk/issues/178#issuecomment-5009192701
[275-last]: https://github.com/chriscase/ContextDesk/issues/275#issuecomment-5067059221
[290-last]: https://github.com/chriscase/ContextDesk/issues/290#issuecomment-5065841547
[353-last]: https://github.com/chriscase/ContextDesk/issues/353#issuecomment-5065861864
[363-last]: https://github.com/chriscase/ContextDesk/issues/363#issuecomment-5053098603
[467-last]: https://github.com/chriscase/ContextDesk/issues/467#issuecomment-5077601843
[480-audit]: https://github.com/chriscase/ContextDesk/issues/480#issuecomment-5080244992
[480-last]: https://github.com/chriscase/ContextDesk/issues/480#issuecomment-5080287030
[496-audit]: https://github.com/chriscase/ContextDesk/issues/496#issuecomment-5080245060
[496-last]: https://github.com/chriscase/ContextDesk/issues/496#issuecomment-5080287090
[511-last]: https://github.com/chriscase/ContextDesk/issues/511#issuecomment-5100133184
[525-last]: https://github.com/chriscase/ContextDesk/issues/525#issuecomment-5100133440
[722-plan]: https://github.com/chriscase/ContextDesk/issues/722#issuecomment-5113503572
[731-owner]: https://github.com/chriscase/ContextDesk/issues/731#issuecomment-5113576989
[731-cache]: https://github.com/chriscase/ContextDesk/issues/731#issuecomment-5293776653
[826-child]: https://github.com/chriscase/ContextDesk/issues/826#issuecomment-5260930557
[861-last]: https://github.com/chriscase/ContextDesk/issues/861#issuecomment-5307155229
[876-last]: https://github.com/chriscase/ContextDesk/issues/876#issuecomment-7251473884
[883-last]: https://github.com/chriscase/ContextDesk/issues/883#issuecomment-7251474541
[895-receipt]: https://github.com/chriscase/ContextDesk/issues/895#issuecomment-5303431256
[900-last]: https://github.com/chriscase/ContextDesk/issues/900#issuecomment-6979115177
[a472]: https://github.com/chriscase/ContextDesk/blob/9954b180d8a3738b0071149e176b6cff913fdceb/docs/audits/issue-reconciliation-2026-12/slice-a-log-ui.md#issue-472
[a486]: https://github.com/chriscase/ContextDesk/blob/9954b180d8a3738b0071149e176b6cff913fdceb/docs/audits/issue-reconciliation-2026-12/slice-a-log-ui.md#issue-486
[b359]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-359
[b532]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-532
[b646]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-646
[b649]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-649
[b650]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-650
[b656]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-656
[b725]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-725
[b726]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-726
[b751]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-751
[b759]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-759
[b763]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-763
[b819]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-819
[b824]: https://github.com/chriscase/ContextDesk/blob/1418a2a75dedf316d18eb68fc10ac859335550c6/docs/audits/issue-reconciliation-2026-12/slice-b-log-core.md#issue-824
[c117]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-117
[c385]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-385
[c409]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-409
[c410]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-410
[c420]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-420
[c678]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-678
[c723]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-723
[c724]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-724
[c727]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-727
[c867]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-867
[c872]: https://github.com/chriscase/ContextDesk/blob/4fa47f836ba4ac580293d95e6eadcd0925166baf/docs/audits/issue-reconciliation-2026-12/slice-c-chat-providers.md#issue-872
