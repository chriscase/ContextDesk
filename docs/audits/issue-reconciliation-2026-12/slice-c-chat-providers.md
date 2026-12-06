# Issue reconciliation 2026-12 · Slice C

Audited `origin/main` commit `9eb5c68d999f87de94a9e5afd04c432d962e3f5c`, tree `296b169e636c216a8c9018827f3da1c46b49dd2d`. Line references are relative to that tree. The issue bodies and all comment pages were read, including owner addenda. The source check was `41 issue bodies; 64 comments; endpoint counts match for every issue`. Issue-number and symbol histories were searched after `git fetch --depth=100000 origin main`.

Current production and focused tests decide each verdict. The living War Room backlog supplies delivery context (`docs/design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md:1–19`). The native steps below follow `docs/CLOSE_PROOF.md:78–120`. Historical owner runs are identified where used. Each close comment below is a draft.

**5 DONE-ON-MAIN** · **9 DONE-EXCEPT-OWNER-PROOF** · **23 PARTIAL** · **4 NOT-STARTED** · **0 SUPERSEDED**

| Issue | Title | Verdict | Evidence | What is left |
| --- | --- | --- | --- | --- |
| [#76](#issue-76) | Epic: Durable chat sessions + searchable archive | **PARTIAL** | 86aa5cde; sessions.rs:752, 1136, 1268 | Full-text/semantic archive and shipped-path epic proof. |
| [#79](#issue-79) | P2: Semantic / hybrid scored chat archive search | **NOT-STARTED** | sessions.rs:1265–1345; 86aa5cde | Turn/chunk embeddings and scored fusion with keyword-only fallback. |
| [#117](#issue-117) | Remove the 5,000-file cap; index 50k+ files with bounded memory | **PARTIAL** | 6e3efdcb; dd32ff0d; c1392560; index.rs:1211 | Expose or prove the active-indexing signal and drive a concurrent 50k workspace turn. |
| [#328](#issue-328) | feat: agent-assisted feature requests + GitHub SoftWrite for issues | **PARTIAL** | errorReport.ts:231; App.tsx:501 | Allowlisted GitHub issue creation with Accept and a feature-template fallback. |
| [#385](#issue-385) | Memory Phase 2: bulk import (idempotent) + GDPR purge tombstone (#275) | **PARTIAL** | 57fc9744; 73eeb220; f967207b; memory/import.rs:70 | Product bulk import with bookmark semantics and idempotent replay. |
| [#409](#issue-409) | Memory Phase 3: subject_key, contradictions, AsOf, Postgres backend | **NOT-STARTED** | memory/types.rs:172; memory/mod.rs:98; MEMORY.md:228 | Canonical subject/value, contradiction detection, point-in-time recall, and Postgres store. |
| [#410](#issue-410) | Memory Phase 4: server-authoritative sync (RemoteMemoryStore) | **PARTIAL** | memory/facade.rs:445 and 503; MEMORY.md:229 | Server-authoritative apply/reconcile, upgraded server contract and sync design proof. |
| [#420](#issue-420) | S3 Phase B: optional read-only index source connector (#292) | **NOT-STARTED** | 2aa5e715; BackupSection.tsx:145, 283 | Read-only S3 source enrollment, indexing and hermetic refresh/provenance proof. |
| [#539](#issue-539) | Overhaul the empty first-chat experience as a responsive product home | **PARTIAL** | 3d89f25f; d4c3a03b; ChatPane.tsx:716; ChatPane interaction tests | Complete state/width/theme coverage and confirm the exact packaged first impression. |
| [#540](#issue-540) | Keep bundled Help aligned with production and add SVG visual-quality gates | **PARTIAL** | ea62bdff; 71ac9dff; HELP_TRUTH_AUDIT.md:1; corpus gate | Refresh the truth ledger and complete rendered SVG/zoom and owner matrix. |
| [#541](#issue-541) | Create an intuitive, rich contextual-help popover system | **PARTIAL** | 3d89f25f; HelpTip.tsx:22, 296; HELP_TRUTH_AND_DELIVERY.md:59 | Finish coverage, canonical content and interaction matrix, and the owner-linked chat addenda. |
| [#638](#issue-638) | Upgrade the compact Theme selector into a preview popover gallery | **DONE-EXCEPT-OWNER-PROOF** | 48b2fc36; 5ca593e0; ThemePicker.test.tsx | Packaged Settings and titlebar at three widths, all registered themes and cross-window updates. |
| [#653](#issue-653) | Docs screenshots must not expose configured provider/model inventory | **DONE-ON-MAIN** | d2682528; public-assets.json; public-media validation and reviewed captures | None. |
| [#677](#issue-677) | Refresh README product story and packaged-app gallery after Log Explorer readiness work | **PARTIAL** | 1c96a662; d2682528; README.md:360; media README:9 | Exact promoted package recapture and rendered README check. |
| [#678](#issue-678) | Let users curate visible provider/model choices without deleting configuration | **DONE-EXCEPT-OWNER-PROOF** | 7757bba5 / PR #833; ModelVisibilityPanel.test.tsx | Native profile-scoped hide/restore, default replacement and restart. |
| [#682](#issue-682) | Publish a reusable proven-methods design handbook | **DONE-ON-MAIN** | 9169ce3f; PROVEN_METHODS.md; structural tests and gate | None for publication of the handbook. |
| [#683](#issue-683) | Open the bundled engineering handbook in a separate read-only app window | **DONE-EXCEPT-OWNER-PROOF** | 4a1c82cf; 0e024328; handbook.rs; component navigation tests | Native separate-window focus, close and reopen with main and Explorer still intact. |
| [#685](#issue-685) | Handbook: add theme-aware explanatory diagrams with accessible equivalents | **DONE-EXCEPT-OWNER-PROOF** | c202e58e; 31e12a1f; 093c883b; HandbookMarkdown.test.tsx | Native theme, width, scrolling and accessible diagram review. |
| [#686](#issue-686) | Handbook: export one chapter or the complete reference as portable HTML | **PARTIAL** | 7b900381; HandbookExport.test.tsx; handbook.rs:110–149 | Bind exported HTML to trusted bundled content, then prove both native exports. |
| [#687](#issue-687) | Keep the proven-methods handbook synchronized with production behavior | **PARTIAL** | 5d61d820; handbook gate; PROVEN_METHODS.md vs living backlog | Bring production-status rows current and prove the same-batch maintenance contract. |
| [#691](#issue-691) | Chat: recover honestly from malformed save_memory tool arguments | **PARTIAL** | 13a8a843; 75f25f89; tool_host.rs:8936; agent.rs:11527 | Establish focused exhausted-recovery UI/terminal and approval/audit evidence. |
| [#692](#issue-692) | Main chat: remove redundant sidebar and tab navigation | **DONE-EXCEPT-OWNER-PROOF** | 689e118b; ed5949c7; SessionSidebar and ChatPane tests | Packaged window resize and keyboard, switching, archive and restore. |
| [#694](#issue-694) | Main chat: unified governed context selector | **PARTIAL** | SessionContextBar.tsx:42, 401, 466; deterministic context handbook | Complete governed source groups, contract, egress/budgets, and mixed-source matrix. |
| [#696](#issue-696) | Main chat: distinguish transcript position from genuinely unread responses | **DONE-ON-MAIN** | 0a5d5f45; useChatScroll and Composer interaction tests | None. |
| [#697](#issue-697) | Chat citations: avoid duplicate title and source labels | **DONE-ON-MAIN** | e22ec1fb; SourceCitations.tsx:141; exact log routing tests | None. |
| [#699](#issue-699) | Main chat: align context shelf with composer input surface | **DONE-EXCEPT-OWNER-PROOF** | d7f2444a; 702d6650; chatMeasure.test.ts | Native measured equal edges at supported narrow, normal and wide sizes. |
| [#723](#issue-723) | Provider setup: classify discovered model roles and explain recommendations | **PARTIAL** | b99ec478; 4e9b94f7; modelRoleHints.ts:206–228 | Remove specialty-only chat-default preselection and verify all live evidence-basis paths. |
| [#724](#issue-724) | Provider preflight: qualify exact model capabilities with synthetic probes | **DONE-EXCEPT-OWNER-PROOF** | fb30c996 / PR #774; capability_qualification.rs; panel tests | Exact tools-disabled packaged qualification plus current-build comparison. |
| [#727](#issue-727) | Adaptive model routing: transparent policies over qualified role bindings | **NOT-STARTED** | TRIAGE_POLICY_V2.md:124, 170; production adapter boundary | Explicit qualified routing policies, preview/audit, fallback and native proof. |
| [#734](#issue-734) | README: restore a privacy-safe product gallery and document enterprise AI provider paths | **PARTIAL** | 680b0652; d2682528; README.md:559; public-assets.json | Replace the mixed-build desktop set with one exact packaged build. |
| [#735](#issue-735) | Offline concept embedder: isolate residual dimensions from semantic concepts | **DONE-ON-MAIN** | 31124644; embed.rs:1116, 1550; exact-main Rust shard logs | None. |
| [#740](#issue-740) | Settings: closing an untouched panel falsely reports unsaved changes | **DONE-EXCEPT-OWNER-PROOF** | 94a966ce; b4b33dbd; SettingsModal interaction tests | Verify untouched Close and genuine Save/Discard on the exact package. |
| [#746](#issue-746) | Home: truthful system-readiness landing page and guided next actions | **PARTIAL** | d14c81f6; ChatPane.tsx:716–907; App.tsx:203 | A desktop readiness/resume landing page and bounded cross-product activity index. |
| [#799](#issue-799) | UI polish: dismiss dropdowns and popovers on outside click | **DONE-EXCEPT-OWNER-PROOF** | c75d9e1a / PR #809; useDismissibleLayer and consumer tests | Native toolbar/main representative interaction matrix. |
| [#863](#issue-863) | Live target-model certification: fix typed-answer correction and prove reviewer execution matrix | **PARTIAL** | agent.rs:15870; Vercel release evidence; MULTI_MODEL_RELEASE_AUDIT_V1.md:86 | Exact owner-corpus GPT-OSS correction or defect and validated distinct reviewer matrix. |
| [#864](#issue-864) | Add gateway-scoped model references and per-mode defaults | **PARTIAL** | cb74e334; sdk/model_ref.rs:12; provider.rs:261–282 | Per-mode configuration migration and shared GUI/CLI default resolution. |
| [#865](#issue-865) | Unify auth resolution and one-read-per-operation credential caching, including Grok | **PARTIAL** | 2348de04; provider.rs:30; Grok auth call sites | One operation-scoped resolver for Grok, discovery/verify/connect and retry accounting. |
| [#866](#issue-866) | Add shared product protocol adapters for embeddings and reranking | **PARTIAL** | ee6d297a; 69a14730; workflow/retrieval.rs:274, 371 | Prove equivalent product-builder envelope coverage and keep specialty defaults fenced. |
| [#867](#issue-867) | Build a hermetic model and retrieval quality-evaluation harness | **PARTIAL** | 250260db; exact-main quality_eval_lab result; eval_cli.rs:120 | Byte-compare two independently executed normalized results. |
| [#869](#issue-869) | Budget slow multi-stage models before final synthesis and expose inner-stage progress | **PARTIAL** | a9b09b56; 0deac280; multi_stage_budget.rs; agent.rs:16221 | Typed candidate progress surface parity, provider output ceilings and budget-quality comparison. |
| [#872](#issue-872) | Triage Policy V2: host-grounded multi-model orchestration and SDK contract | **PARTIAL** | c798338b; 21802baa; 0bc625d2; triage SDK and desktop mode tests | Complete configured GUI policy use, full execution proof and scoped live validation. |

## Issue 76

[Epic: Durable chat sessions + searchable archive](https://github.com/chriscase/ContextDesk/issues/76) · 3 comments reviewed.

- Auto-title uses the first user prompt, durable session records support save/reopen, and the desktop exposes rename, archive, Trash, restore, and pin shortcuts. `crates/cd-core/src/sessions.rs:752, 960, 1136`; `desktop/src/components/shell/SessionSidebar.tsx:100`; commits `86aa5cde`, `213446cd`.
- The current store loads session records and scans title/message text. Keyword lookup exists, but the P1 literal FTS path and the P2 embedding/hybrid path are absent from this search entry point. The historical epic thread identifies #79 as outstanding, and #79's current-main analysis below confirms the gap. `crates/cd-core/src/sessions.rs:1265, 1276, 1322`.
- Residual. Keep the epic open for its unmet search criteria and a shipped desktop restart/auto-title/CRUD/search run. The archive race test checks stale responses in the renderer. It cannot observe persistence across native process restart. `desktop/src/components/panes/ChatArchivePane.race.test.tsx`; `docs/CLOSE_PROOF.md:78`.

```text
✓ src/components/panes/ChatArchivePane.race.test.tsx > archive search sequencing > keeps the newest results when an older response lands last 73ms
✓ src/components/panes/ChatArchivePane.race.test.tsx > archive search sequencing > refreshes the current scope after a delayed mutation from an old scope 39ms
```

## Issue 79

[P2: Semantic / hybrid scored chat archive search](https://github.com/chriscase/ContextDesk/issues/79) · 2 comments reviewed.

- Archive search tokenizes, scans titles and message bodies, scores keyword matches, and breaks ties by update time. Keyword-only browse/search is available regardless of embedding configuration. `crates/cd-core/src/sessions.rs:1265, 1297, 1315`; archive introduction `86aa5cde`.
- Residual. There is no optional embedding input or embedding-backed turn/chunk lookup in this entry point, no semantic-plus-keyword-plus-recency fusion, and consequently no tested fallback from that hybrid route when embeddings are unavailable. The adjacent workspace and Help embedder do not feed this session search. `crates/cd-core/src/sessions.rs:1268, 1276, 1322`; `crates/cd-core/src/help.rs:1554`.

```text
✓ src/components/panes/ChatArchivePane.race.test.tsx > archive search sequencing > keeps the newest results when an older response lands last 73ms
```

## Issue 117

[Remove the 5,000-file cap; index 50k+ files with bounded memory](https://github.com/chriscase/ContextDesk/issues/117) · 10 comments reviewed.

- Config exposes the 100,000-file soft cap and a resident byte budget. The walk checks file size and depth, flushes persisted files incrementally, and reports truncation. The status DTO includes cap/truncation state. The documented ignored 50k test asserts search results and a 1 MiB resident ceiling. `crates/cd-core/src/config.rs:173`; `crates/cd-core/src/index.rs:14, 281, 315, 353, 1004, 1211`; `docs/DEV.md:96`; commits `19107341`, `6e3efdcb`.
- The old host-mutex objection is addressed by building a separate snapshot before the short install lock. The Tauri regression checks the lock is available during the build, and the renderer exposes an index-status IPC wrapper. `desktop/src-tauri/src/lib.rs:1157, 1352, 21021`; `desktop/src/lib/host.ts:2249`; commits `dd32ff0d`, `c1392560`.
- Residual. The worker publishes the old/cold snapshot until installation. Current-main evidence for a live message using partial results with an indexing signal during a 50k walk is Unverified. The mutex regression is smaller and the 50k benchmark searches after the build. The UI wrapper has no application consumer in the checked production tree. Exact-main default CI reports the ignored 50k test as skipped; the historical thread records an earlier 50k pass that did not drive a concurrent turn. Drive the documented large-repo native scenario while the index is active and capture a prompt completing, the visible phase/count, final hits and measured memory. `desktop/src-tauri/src/lib.rs:1372, 21021`; `crates/cd-core/src/index.rs:1211`; `desktop/src/lib/host.ts:2260`.

```text
test index::tests::open_shell_does_not_walk_cold_store ... ok
test index::tests::max_files_soft_cap_signals_truncation ... ok
test index::tests::index_50k_soft_cap_allows_large_tree ... ignored, slow synthetic 50k-file tree; run with --ignored
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 328

[feat: agent-assisted feature requests + GitHub SoftWrite for issues](https://github.com/chriscase/ContextDesk/issues/328) · 0 comments reviewed.

- A shell action starts a draft/feedback flow and the error-report helper builds redacted clipboard/browser material. The request-feature composer seed explicitly asks for a redacted title and body. `desktop/src/App.tsx:501`; `desktop/src/lib/errorReport.ts:33, 145, 231`.
- Residual. The draft helper explicitly excludes SoftWrite Create. There is no proven PAT-backed allowlisted issue submission and preview/Accept path, no product binding of the agent draft to the feature request template, and no demonstrated same-flow fallback on missing PAT. The template and generic draft fallback are adjacent evidence. `desktop/src/lib/errorReport.ts:231`; `.github/ISSUE_TEMPLATE/feature_request.yml:1`; commit `1f7dc29e`; `crates/cd-core/src/tool_host.rs:4470`.

```text
✓ src/lib/errorReport.test.ts > buildFeedbackReport > builds feature request URL without requiring an error 2ms
✓ src/lib/errorReport.test.ts > buildFeedbackReport > redacts secrets and private destinations from every feedback surface 2ms
```

## Issue 385

[Memory Phase 2: bulk import (idempotent) + GDPR purge tombstone (#275)](https://github.com/chriscase/ContextDesk/issues/385) · 6 comments reviewed.

- The core Markdown batch computes stable fingerprints, skips already imported rows, and stores `ProjectNote`. The named idempotency test covers a second import. The Memory pane supports typed `PURGE` through the host, which verifies the literal confirmation, hard-deletes content and keeps the redacted tombstone. `crates/cd-core/src/memory/import.rs:67, 88, 280`; `desktop/src/components/panes/MemoryPane.tsx:768`; `desktop/src-tauri/src/lib.rs:15419`; `crates/cd-core/src/memory/sqlite_store.rs:239, 1443`; commits `57fc9744`, `73eeb220`, `f967207b`.
- Residual. The production memory pane lacks this bulk Markdown import entry, and the imported `ProjectNote` records do not demonstrate bookmark import or preservation of bookmark semantics. Test one mixed import through the shipped path and confirm the second run inserts zero. `crates/cd-core/src/memory/import.rs:70, 88`; `desktop/src/components/panes/MemoryPane.tsx:700`.

```text
test memory::import::tests::bulk_import_is_idempotent ... ok
test memory::sqlite_store::tests::purge_gdpr_removes_content_keeps_tombstone ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 409

[Memory Phase 3: subject_key, contradictions, AsOf, Postgres backend](https://github.com/chriscase/ContextDesk/issues/409) · 0 comments reviewed.

- The row schema has validity and supersession fields. That foundation does not itself surface automatic contradictions or provide AsOf recall. The active interface/backend is SQLite-based, with no Phase 3 Postgres implementation found in the memory store entry points. `crates/cd-core/src/memory/types.rs:172`; `crates/cd-core/src/memory/mod.rs:98`; `crates/cd-core/src/memory/sqlite_store.rs:19`.
- Residual. Introduce canonical subject/value identity, a defined contradiction decision, observable AsOf recall, and a `PgMemoryStore` that preserves the memory semantics. The design places each in Phase 3. `docs/design/MEMORY.md:154, 228`.

```text
test memory::sqlite_store::tests::changes_since_cursor ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 410

[Memory Phase 4: server-authoritative sync (RemoteMemoryStore)](https://github.com/chriscase/ContextDesk/issues/410) · 0 comments reviewed.

- The store has a local `changes_since` seam, and the desktop facade exposes only workspace changes via that seam. The unit test `personal_write_never_in_changes_since` proves the local privacy boundary. `crates/cd-core/src/memory/mod.rs:98, 122`; `crates/cd-core/src/memory/facade.rs:445, 503`.
- Residual. No remote adapter, `apply_remote`, last-writer-wins/supersession-preserving reconciliation, upgraded server `MemoryNote` product path, or end-to-end private-never-leaves proof was found for this contract. Sync design readiness is Unverified. `crates/cd-core/src/memory/mod.rs:98–126`; `docs/design/MEMORY.md:229`.

```text
test memory::facade::tests::personal_write_never_in_changes_since ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 420

[S3 Phase B: optional read-only index source connector (#292)](https://github.com/chriscase/ContextDesk/issues/420) · 0 comments reviewed.

- Phase A supplies shared `ObjectStore`, fake transport, secured configuration, and a confirmed backup path. The desktop labels that surface backup/export and explicitly excludes S3 as an index source. The shipped War Room object store handles investigation evidence, which is a different ingestion and authorization path. `crates/cd-core/src/object_store.rs:463, 570`; `crates/cd-core/src/workspace_backup.rs:372, 536`; `desktop/src/components/settings/BackupSection.tsx:145, 280`; `docs/design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md:38, 89`; commit `2aa5e715`.
- Residual. There is no product path here for explicit indexed bucket/prefix enrollment or enabled/status IPC, zero-write source operation, bounded and incremental LIST/GET with removal handling, type/size and malicious-key policy, or bucket/prefix/key citations without leakage. The index walker reads local workspace files. Prefix isolation, changed/removed, bounded paging/download, cancellation, hostile-key and no-write tests against the index-source entry are Unverified. `crates/cd-core/src/index.rs:287–346`; `desktop/src/components/settings/BackupSection.tsx:280`.

```text
test object_store::tests::cancellation_interrupts_blocked_upload_without_commit ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 539

[Overhaul the empty first-chat experience as a responsive product home](https://github.com/chriscase/ContextDesk/issues/539) · 5 comments reviewed.

- Current first chat uses bounded responsive grids and a shared action-card system. Starters fill the composer, guided cards launch explicitly, and blocked/unverified states have separate recovery messages. Workspace-aware prompts require a proven reachable root. The context shelf is session-scoped and the first message swaps into the transcript. `desktop/src/components/shell/ChatPane.tsx:716–907, 1002`; `desktop/src/components/SessionContextBar.tsx:261`; commits `3d89f25f`, `d14c81f6`, `d4c3a03b`.
- The focused DOM run covers semantic action labels, blocked setup, workspace access, pending context, keyboard order, and first-message transition. Browser fixtures cover viewport containment and selected ready/blocked Dark and Light baselines. The visuals are fewer than the issue's full theme and state matrix. `desktop/src/components/shell/ChatPane.empty.test.tsx`; `desktop/visual/shell-settings.test.tsx:209, 276, 307, 342`.
- Residual. Current-main resize/ultrawide and all theme/settings/blocked/attached/pinned/busy permutations, no-loss first-send focus/context across those states, rendered privacy review, and exact-package owner sign-off are Unverified. Review that matrix at narrow, normal and full-ultrawide, and exercise the live first send, preflight repair, and cancellation paths with synthetic content. `desktop/src/components/shell/ChatPane.tsx:765–907, 1002`; `desktop/visual/shell-settings.test.tsx:307`.

```text
✓ src/components/shell/ChatPane.empty.test.tsx > ChatPane first-chat home > renders a context-safe home and starters fill composer without sending 73ms
✓ src/components/shell/ChatPane.empty.test.tsx > ChatPane first-chat home > preflight-blocked state shows one recovery path without action galleries 34ms
✓ src/components/shell/ChatPane.empty.test.tsx > ChatPane first-chat home > replaces the home with the transcript once the first message exists 52ms
✓ src/components/shell/ChatPane.empty.test.tsx > ChatPane first-chat home > adopts workspace starters when a refreshed host report proves the roots 34ms
```

## Issue 540

[Keep bundled Help aligned with production and add SVG visual-quality gates](https://github.com/chriscase/ContextDesk/issues/540) · 5 comments reviewed.

- Corpus/link validation fails closed for missing/unsafe links and unledgered media. Geometry tests detect deliberately colliding and clipped labels and check contrast; author guidance includes a contact-sheet command and human review for geometry it cannot establish. Agent Help has a focused production corpus/query regression covering Explorer terminology. `scripts/check_help_corpus.test.mjs`; `docs/help/assets/README.md:42`; `crates/cd-core/src/help.rs:1496, 1518`; commits `ea62bdff`, `71ac9dff`, `ea955804`.
- The truth ledger has page and issue impact tables but pins an earlier SHA. Its issue table omits explicit rows for lane composition (#486) and the conditional evidence/report item (#532), and its page list predates the current War Room Help set. Help impact is documented in the method chapter. The close-proof guide does not make that field an explicit required line. `docs/HELP_TRUTH_AUDIT.md:6, 13–53`; `docs/help/war-room/`; `docs/design/proven-methods/HELP_TRUTH_AND_DELIVERY.md:69`; `docs/CLOSE_PROOF.md:6–66`.
- Residual. Reconcile every current page and named issue against the audited SHA, exercise the actual Help search/read answers, require explicit Help impact in close-proof guidance, and perform the full width/200%-zoom/theme/arrow-font review. The structural fixtures and earlier 12-asset contact sheet do not establish the current visual matrix. Exact-package owner acceptance in HelpPane remains Unverified. `docs/HELP_TRUTH_AUDIT.md:6–11, 57`; `desktop/visual/help.test.tsx:135, 240`.

```text
✔ SVG geometry validator rejects text collisions (0.309226ms)
✔ SVG geometry validator rejects clipping and box-border overlap (0.326955ms)
✔ a help link to a missing heading fails closed (1.236363ms)
check_help_corpus: OK (30 pages, 22 referenced SVGs, 24 validated assets, 11 UI locators, 7 settings routes, packaged resource ok)
test help::tests::checked_in_help_search_and_read_cover_current_log_explorer_workflows ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 541

[Create an intuitive, rich contextual-help popover system](https://github.com/chriscase/ContextDesk/issues/541) · 9 comments reviewed.

- The documented redesign/tooltip/popover/full-Help rule and typed Help registry are present. Real popovers use a measured portal, canonical deep links, a narrow modal sheet, scroll bounds, Escape/outside/close, and trigger focus restoration. Tests cover single-open, a narrow sheet, deep link handoff, and focus. `desktop/src/components/HelpTip.tsx:22, 238–364`; `desktop/src/lib/helpContent.ts:52, 104, 189`; `docs/design/proven-methods/HELP_TRUTH_AND_DELIVERY.md:59, 69`; commit `3d89f25f`.
- Residual. Locator validation proves a destination resolves, while independently authored summaries can still drift. Product-wide choice/coverage ledger, nested/modal/zoom/keyboard and width/theme visual matrices, and all rich content and persistent warning behaviors are Unverified. The handbook explicitly says coverage is concentrated in Explorer. The exact packaged owner comprehension run remains open. `scripts/check_help_corpus.mjs`; `desktop/src/components/HelpTip.test.tsx`; `docs/design/proven-methods/HELP_TRUTH_AND_DELIVERY.md:59, 321`.
- The owner addenda ask for broad/focused walkthroughs, actionable steering and turn immutability, followed by an eligible/used/sent before/after inspector with redacted serialization, round ledger, retention, export and human-Save provenance. Existing linked-context guidance, typed Help and Activity Inspector are foundations. The complete before-Send identical request preview plus append-only paired protocol view and their coverage are Unverified. `desktop/src/lib/helpContent.ts:173–205`; `docs/design/proven-methods/DETERMINISTIC_CONTEXT_ASSEMBLY.md:632`; `docs/design/ACTIVITY_INSPECTOR.md`; thread comments 5153757844, 5153760928, 5153780076 and 5153783945.

```text
✓ src/components/HelpTip.test.tsx > HelpTip > opens in a portal dialog and closes on Escape with focus restore 134ms
✓ src/components/HelpTip.test.tsx > HelpTip > uses a modal narrow sheet with trapped focus and restores the trigger 28ms
✓ src/components/HelpTip.test.tsx > HelpTip > hands full Help to the main window when opened from a standalone surface 27ms
✔ shipped UI help locators and settings routes resolve in the corpus (158.022728ms)
```

## Issue 638

[Upgrade the compact Theme selector into a preview popover gallery](https://github.com/chriscase/ContextDesk/issues/638) · 1 comment reviewed.

- Settings and the compact titlebar use the shared picker. It shows current label and palette, provides an internally scrollable bounded list with selected semantics and descriptions, and uses the existing persisted theme change and broadcast. Opening Appearance enumerates skins and reads no model inventory. Keyboard movement, topmost/peer dismissal and pointer/keyboard focus outcomes have real tests. `desktop/src/components/ThemePicker.tsx:49, 91, 118–183`; `desktop/src/components/settings/AppearanceSection.tsx:19`; `desktop/src/styles/components/theme-picker.css:108, 147`; `desktop/src/hooks/useShellState.ts:314`; `desktop/src/lib/themeBridge.ts:4`; commits `48b2fc36`, `5ca593e0`.
- Owner proof. From the packaged build of the audited main, use both triggers at narrow, normal and wide Settings sizes. Keyboard-select every registered skin, including any added since the earlier five-skin screenshot, dismiss by Escape and outside pointer, and verify focus, toolbar drag regions, narrow scroll, and repaint of an already-open Explorer/Handbook. Relaunch with the selected skin and confirm pre-paint theme and UI scale. `desktop/src/lib/skins.ts`; `desktop/visual/shell-settings.test.tsx:628`; `docs/CLOSE_PROOF.md:78`.

```text
✓ src/components/ThemePicker.test.tsx > ThemePicker (#638) > shows every registered theme with descriptions and selected semantics 136ms
✓ src/components/ThemePicker.test.tsx > ThemePicker (#638) > supports arrow navigation, Escape, outside dismissal, and honest focus 46ms
✓ src/components/ThemePicker.test.tsx > ThemePicker (#638) > uses the same bounded gallery from the compact titlebar trigger 21ms
✓ src/lib/themeBridge.test.ts > cross-window theme bridge > broadcasts the canonical payload 18ms
```

## Issue 653

[Docs screenshots must not expose configured provider/model inventory](https://github.com/chriscase/ContextDesk/issues/653) · 1 comment reviewed.

- The privacy gate distinguishes private acceptance from publication, enumerates canaries and restricts capture to synthetic data and neutral/collapsed provider presentation. The native desktop frames identify exact source SHAs. The other ledgered images are explicitly synthetic loopback web captures. `docs/media/README.md:9–46, 47–71, 74–108, 140–161`; `docs/media/public-assets.json:1`; commits `abb897f1`, `868367da`, `d2682528`.
- The three native images and six synthetic web images were visually inspected. The desktop captures show Logs, Explorer, and the public Appearance picker, with no open provider/model inventory or owner-profile label observed. Synthetic comparison labels in War Room are fixture content. Exact-byte tests prove reviewed blob identity and reject tampering, missing review, and inventory-visible metadata. `docs/media/gallery/{logs-library-demo,log-explorer-investigation,help-appearance}.png`; `docs/media/README.md:49–62`; `scripts/check_public_media.test.mjs`.

### Draft close comment

For #653 the old owner-specific desktop media was replaced with byte-reviewed synthetic packaged captures. The current gallery uses neutral or collapsed provider presentation, and the capture checklist separates private acceptance from publication.

Merged: `d26825287a85be29d452d6267813c210a4d8061f`

```text
$ git merge-base --is-ancestor d26825287a85be29d452d6267813c210a4d8061f 9eb5c68d999f87de94a9e5afd04c432d962e3f5c && printf "%s\n" "ancestor check: exit 0"
ancestor check: exit 0
✔ modified image bytes fail exact Git blob identity (365.374774ms)
public media manifest valid: 9 assets, 4 published references, 5 recorded capture build(s)
```

Agent: codex

Model: unknown

Attribution labels for the closing action: `agent:codex`, `model:unknown`.

Adversarial: CONFIRMED — checked the actual gallery for an opened model picker and challenged the manifest with modified image bytes and a missing provenance record.

Handbook impact: none — this reconciliation adds evidence only.

## Issue 677

[Refresh README product story and packaged-app gallery after Log Explorer readiness work](https://github.com/chriscase/ContextDesk/issues/677) · 0 comments reviewed.

- README now describes authorized import, timelines/lanes, governed linked chat, durable investigations, and offline Help with bounded language. A genuine synthetic Explorer frame shows timeline, parallel evidence lanes and source context. The gallery has descriptive alt text and exact privacy/capture provenance. `README.md:260–264, 359–386, 409–480`; `docs/media/README.md:9–45, 74–108`; commits `1c96a662`, `1e357a74`, `d2682528`.
- Residual. The three native frames come from two earlier SHAs. The README does not offer an exact coherent set from the promoted package, and the current Explorer image has the chat rail collapsed with no open investigation detail. The new exact capture, clean consistent crops, and GitHub-size rendered/readability promotion check are Unverified. The claims and media gates verify their applicable structural criteria. `docs/media/README.md:9–45, 110–140`; `docs/media/gallery/log-explorer-investigation.png`; `README.md:260–264, 465–477`.

```text
public media manifest valid: 9 assets, 4 published references, 5 recorded capture build(s)
✔ the checked-in host manifest matches the checked-in fixture exactly (89.181319ms)
```

## Issue 678

[Let users curate visible provider/model choices without deleting configuration](https://github.com/chriscase/ContextDesk/issues/678) · 1 comment reviewed.

- The Settings manager deliberately loads hidden entries on demand. Host-backed curation handles scoped pin/hide/restore and active/default replacement, uses profile and endpoint identity, bounds render/search, and preserves provider/health semantics. Focus, stale discovery, failed writes and persistence have focused coverage. `desktop/src/components/settings/ModelVisibilityPanel.tsx`; `desktop/src/components/settings/ModelVisibilityPanel.test.tsx`; `docs/HELP_TRUTH_AUDIT.md:34`; merged `7757bba5`, persistence test `241d5d04`. The issue's promotion checkpoint records built macOS artifacts and historical host/core gates without claiming native acceptance.
- Owner proof. From the exact packaged app use two genuine configured profiles with an overlapping model, including a large catalog and a disabled/unavailable case. Pin/hide a model, try hiding the active/default choice and require an explained replacement, hide a profile, confirm ordinary pickers omit hidden inventory, restore through Manage, exercise search/keyboard, then quit/relaunch to check scope and persistence without losing credential references or changing health/tool-capability state. `desktop/src/components/settings/ModelVisibilityPanel.test.tsx`; thread comment 5142819688.

```text
✓ src/components/settings/ModelVisibilityPanel.test.tsx > progressive disclosure > never lists or discovers models until the user asks to manage 49ms
✓ src/components/settings/ModelVisibilityPanel.test.tsx > large inventories stay operable > moves focus through rows with the arrow keys 14ms
✓ src/components/settings/ModelVisibilityPanel.test.tsx > honest failures > keeps tool-capability truth visible on a curated row 12ms
```

## Issue 682

[Publish a reusable proven-methods design handbook](https://github.com/chriscase/ContextDesk/issues/682) · 0 comments reviewed.

- The design index and chapter template identify reusable methods, implementation anchors, trust invariants, failure modes, data contracts, costs, verification and explicit status. The deterministic context, log evidence and investigation chapters cover the requested work, and checked-in Mermaid remains reviewable. `docs/design/PROVEN_METHODS.md:6–108`; `docs/design/proven-methods/METHOD_TEMPLATE.md`; `docs/design/proven-methods/{DETERMINISTIC_CONTEXT_ASSEMBLY,LOG_EVIDENCE_PIPELINE,INVESTIGATION_LOOP}.md`; commit `9169ce3f`.
- Reproducible HTML export is derived from the bundled source by the reader. The gate rejects broken links, invalid/unsupported planning claims, missing required sections and missing maintenance rules. Periodic production synchronization is evaluated separately by the listed maintenance issue. `desktop/src/components/handbook/HandbookExport.tsx`; `scripts/check_design_handbook.mjs:137–212`; commit `7b900381`; see #687.

### Draft close comment

For #682 the proven-methods index and canonical method chapters now give an independent implementation path, trust/failure/bound contracts and verification recipes. The offline viewer and HTML export reuse the Markdown source.

Merged: `9169ce3f101d78f35584fab07b37e9ccc6a3b084`

```text
$ git merge-base --is-ancestor 9169ce3f101d78f35584fab07b37e9ccc6a3b084 9eb5c68d999f87de94a9e5afd04c432d962e3f5c && printf "%s\n" "ancestor check: exit 0"
ancestor check: exit 0
✔ rejects acceptance-branch wording from permanent handbook prose (0.71647ms)
check_design_handbook: OK (9 files, 7 chapters, 10 diagrams)
✓ src/components/handbook/EngineeringHandbook.test.tsx > EngineeringHandbook > exports current Markdown and complete self-contained HTML 68ms
```

Agent: codex

Model: unknown

Attribution labels for the closing action: `agent:codex`, `model:unknown`.

Adversarial: CONFIRMED — ran the structural gate and its negative fixtures for wording that expires on merge; chapter and diagram validation passed.

Handbook impact: none — this reconciliation adds evidence only.

## Issue 683

[Open the bundled engineering handbook in a separate read-only app window](https://github.com/chriscase/ContextDesk/issues/683) · 0 comments reviewed.

- Help has a developer-labeled handbook entry and the Tauri opener focuses its existing labeled window. Bundle resources and the handbook reader are distinct from the curated Help index. The Tauri resolver limits bundled links to allowlisted doc paths and external links are explicit actions. Component and host tests cover actual chapter loading, keyboard navigation, link sandboxing and the packaging/lifecycle contract. `desktop/src/components/panes/HelpPane.tsx:343`; `desktop/src-tauri/src/lib.rs:14933, 15545, 17861`; `desktop/src-tauri/tauri.conf.json:41–50`; `desktop/src-tauri/src/handbook.rs:201, 349, 368`; commits `4a1c82cf`, `0e024328`.
- Owner proof. Launch the packaged desktop with a synthetic corpus open in Explorer, open the handbook via Help twice and verify only one focused window. Navigate chapters and bundled/external links by keyboard, change theme, close/reopen twice, and verify the original main/Explorer and curated Help search/chat stay intact and do not return engineering-only pages. `desktop/src/components/handbook/EngineeringHandbook.test.tsx:72, 112, 228, 240`; `docs/CLOSE_PROOF.md:78`.

```text
✓ src/components/handbook/EngineeringHandbook.test.tsx > EngineeringHandbook > loads the manifest and first chapter, then navigates with focus restoration 147ms
✓ src/components/handbook/EngineeringHandbook.test.tsx > EngineeringHandbook > resolves bundled relative links in the host before changing chapters 30ms
✓ src/components/handbook/EngineeringHandbook.test.tsx > EngineeringHandbook > supports arrow-key movement through chapter navigation 34ms
```

## Issue 685

[Handbook: add theme-aware explanatory diagrams with accessible equivalents](https://github.com/chriscase/ContextDesk/issues/685) · 0 comments reviewed.

- Canonical chapters contain the explanatory Mermaid. The renderer draws responsive inline SVG with supported theme tokens, uses readable semantic/source fallback, and falls back visibly for unsupported syntax. Tests cover semantic equivalents, adaptive flow, sequence labels, diagram titles and keyboard-operable navigation/source. Public media remains under the byte-ledger and synthetic privacy checklist. `desktop/src/components/handbook/HandbookMarkdown.tsx`; `desktop/src/components/handbook/HandbookMarkdown.test.tsx`; `docs/design/proven-methods/{DETERMINISTIC_CONTEXT_ASSEMBLY,LOG_EVIDENCE_PIPELINE,INVESTIGATION_LOOP}.md`; `docs/media/README.md:74–108`; commits `c202e58e`, `31e12a1f`, `093c883b`.
- Owner proof. In the exact package open context assembly, log pipeline, investigation lifecycle and recovery diagrams, at narrow, normal and wide widths across Dark, Light, Slate, Sand and Forest. Verify label size, contrast, clipping, internal diagram scroll, read-out/source disclosure and keyboard focus. Any publication uses synthetic state and the media gate. `desktop/src/components/handbook/HandbookMarkdown.test.tsx`; `docs/media/README.md:74–108`.

```text
✓ src/components/handbook/HandbookMarkdown.test.tsx > HandbookMarkdown > presents Mermaid as an accessible semantic card and readable source 56ms
✓ src/components/handbook/HandbookMarkdown.test.tsx > HandbookMarkdown > renders a labeled sequence SVG and fails visibly for unsupported syntax 189ms
✓ src/components/handbook/HandbookMarkdown.test.tsx > HandbookMarkdown > adapts an over-wide flow into a readable vertical overview 41ms
```

## Issue 686

[Handbook: export one chapter or the complete reference as portable HTML](https://github.com/chriscase/ContextDesk/issues/686) · 1 comment reviewed.

- The reader offers current/complete Markdown/HTML choices, styled offline HTML with navigation, chapter-specific anchors, semantic diagram text and SVG, and a native Save action that silently cancels when a destination is not chosen. Canonical Markdown current and complete export is implemented. `desktop/src/components/handbook/EngineeringHandbook.tsx`; `desktop/src/components/handbook/HandbookExport.tsx`; `desktop/src/components/handbook/HandbookExport.test.tsx:46, 88`; `desktop/src-tauri/src/handbook.rs:151–198`; commit `7b900381`.
- Residual. The command accepts caller-rendered HTML and an absolute destination path. It validates scope, file extension and a list of prohibited fragments, then writes the supplied document. This proves some format checks but does not establish that every exported byte came solely from bundled handbook text or that the destination was selected in the current trusted operation. The owner's complete Markdown request allows a self-contained complete HTML alternative, which is present. `desktop/src-tauri/src/lib.rs:15628`; `desktop/src-tauri/src/handbook.rs:110–148, 249–273, 433`; thread comment 5108501771.
- After the boundary is verified, run exact packaged current chapter and complete HTML export to separate user-selected locations, cancel once, reopen files offline, exercise intra-book links, light/dark and print, and compare against the bundled Markdown. Unverified on this main. `desktop/src/components/handbook/EngineeringHandbook.test.tsx:303`; `docs/CLOSE_PROOF.md:78`.

```text
✓ src/components/handbook/HandbookExport.test.tsx > handbook HTML export > produces one inert portable document with stable links and inline SVG 92ms
✓ src/components/handbook/EngineeringHandbook.test.tsx > EngineeringHandbook > exports current Markdown and complete self-contained HTML 68ms
```

## Issue 687

[Keep the proven-methods handbook synchronized with production behavior](https://github.com/chriscase/ContextDesk/issues/687) · 0 comments reviewed.

- Contributor instructions and index require an explicit Handbook impact result, and the structural gate enforces the text, chapter sections, links, known status and diagrams. The readonly renderer and export derive from canonical Markdown. `AGENTS.md:98–105`; `docs/AGENT_WORKFLOW.md:86–91`; `docs/design/PROVEN_METHODS.md:13–39`; `scripts/check_design_handbook.mjs:137–212`; commit `5d61d820`.
- Residual. The matrix calls Goal 10 draft and unmerged while the living backlog records merge #1189. The structural test can enforce vocabulary but does not detect that mismatch at this main. Reconcile affected status/chapter rows and record current-main proof of the same-batch behavior/handbook update. `docs/design/PROVEN_METHODS.md:114`; `docs/design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md:132–146`; `scripts/check_design_handbook.mjs:137–212`.

```text
check_design_handbook: OK (9 files, 7 chapters, 10 diagrams)
✔ rejects issue-merge wording that expires immediately after promotion (11.361367ms)
```

## Issue 691

[Chat: recover honestly from malformed save_memory tool arguments](https://github.com/chriscase/ContextDesk/issues/691) · 0 comments reviewed.

- Missing memory content is rejected before approval in the ToolHost validator. The agent treats malformed JSON as a tool failure, preserves subsequent story output, accepts a corrected call at the established permission boundary, and avoids a memory write until valid approval. Valid save and host-owned argument use have focused core fixtures. Pending tool events are neutral in the renderer. `crates/cd-core/src/tool_host.rs:4479, 5063, 8895, 8936`; `crates/cd-core/src/agent.rs:11527, 11588`; commits `13a8a843`, `75f25f89`.
- Residual. The cited agent fixtures exercise a successful continuation and a corrected permission request. A production-path assertion for exhausted malformed recovery, visible in-thread terminal wording instead of global failure, no write and no success, with normal valid preview/approval/audit, is Unverified. `crates/cd-core/src/agent.rs:11527–11655`; `crates/cd-core/src/tool_host.rs:8895–8980`.

```text
test tool_host::tests::malformed_save_memory_is_rejected_before_permission ... ok
test agent::tests::malformed_optional_memory_write_does_not_kill_the_chat_turn ... ok
test agent::tests::malformed_memory_write_can_be_corrected_before_permission ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 692

[Main chat: remove redundant sidebar and tab navigation](https://github.com/chriscase/ContextDesk/issues/692) · 0 comments reviewed.

- The durable conversation navigator is the sidebar; the active header supplies conversation actions without a competing tab strip. Expanded and collapsed rail variants expose new/archive and selected state, with a 720 px native window minimum. Main chat retains session-owned state and persisted selection paths. `desktop/src/App.tsx:221, 805–828`; `desktop/src/components/shell/SessionSidebar.tsx:87–156`; `desktop/src/components/shell/ChatPane.tsx:607–646`; `desktop/src/styles/layout.css:235, 531`; `desktop/src-tauri/tauri.conf.json:19`; commits `689e118b`, `ed5949c7`, `213446cd`.
- Owner proof. Using the exact packaged build and two synthetic chats, see one selected navigation item at narrow/normal/wide, collapse/expand, create, keyboard-switch, archive, and reopen via Archive. Check focus and composer widths, unread/follow isolation, then quit/relaunch and confirm the surviving chat and persisted selection. `desktop/src/components/shell/SessionSidebar.test.tsx:71, 86`; `desktop/src/components/shell/ChatPane.empty.test.tsx`; `desktop/src/hooks/useChatScroll.test.tsx:364`.

```text
✓ src/components/shell/SessionSidebar.test.tsx > SessionSidebar > is the single expanded conversation navigator 63ms
✓ src/components/shell/SessionSidebar.test.tsx > SessionSidebar > collapses to a labeled rail without leaving duplicate chat titles 9ms
✓ src/components/shell/ChatPane.empty.test.tsx > ChatPane first-chat home > uses one chat navigator and a compact active-conversation header 169ms
```

## Issue 694

[Main chat: unified governed context selector](https://github.com/chriscase/ContextDesk/issues/694) · 0 comments reviewed.

- The portaled **Add context** surface, file/folder context, pinned skill display and single per-chat imported corpus are real. It renders pending/stale scope, detachable corpus identity and counts, and visible bounded attached context. The current product also has host-owned citation routing and exact corpus binding. `desktop/src/components/SessionContextBar.tsx:42, 227, 261–466`; `desktop/src/components/SessionContextBar.test.tsx:33–236`; `desktop/src/components/shell/ChatPane.tsx:107`; `docs/design/proven-methods/DETERMINISTIC_CONTEXT_ASSEMBLY.md`; commit `1c9b87bf`.
- Residual. The surface does not yet provide one searchable grouped inventory covering durable memory records/scopes, selectable skill/playbook sources and configured read-only DB/connectors alongside files/folders and corpora. Source-exact host enforcement, redaction, budgets, result caps, and pre-send egress across the missing groups have no full mixed-source proof. Existing per-corpus and file/skill indicators do not close the unavailable/renamed/lost, disabled tools, provenance, restart/chat isolation, keyboard/screen-reader and budget matrix for those groups. `desktop/src/components/SessionContextBar.tsx:401–466`; `desktop/src/components/SessionContextBar.test.tsx:65, 129, 209`; `docs/design/proven-methods/DETERMINISTIC_CONTEXT_ASSEMBLY.md` status matrix.
- The current Help describes bounded context and citations. Extend that and the engineering diagrams as each new picker group ships. `docs/help/chat-context/chat-citations-context.md`; `docs/design/PROVEN_METHODS.md` deterministic context row.

```text
✓ src/components/SessionContextBar.test.tsx > SessionContextBar compact disclosure > attaches one imported corpus from the compact Add context dialog 78ms
✓ src/components/SessionContextBar.test.tsx > SessionContextBar compact disclosure > fails stale corpus context closed and dismisses Add context with Escape 106ms
```

## Issue 696

[Main chat: distinguish transcript position from genuinely unread responses](https://github.com/chriscase/ContextDesk/issues/696) · 0 comments reviewed.

- The hook associates scroll/follow and incoming response state with the session. The neutral control is tied to being detached; unread is raised by a new assistant response, persists across delta updates without a count, and clears on pin/near-bottom. The real ChatPane controls are accessible and the hook preserves follow through a user send and placeholder. `desktop/src/hooks/useChatScroll.ts:22–225`; `desktop/src/App.tsx:221`; `desktop/src/components/shell/ChatPane.tsx:981–995`; commit `0a5d5f45`.
- Interaction tests drive manual scroll, payload/streaming, two sessions, follow restoration and focused activation. The separate composer Enter/Shift+Enter/IME and linked jump-to-latest checks pass in the proof below. `desktop/src/hooks/useChatScroll.test.tsx:244–425`; `desktop/src/components/Composer.test.tsx:6, 21`; `desktop/src/components/logExplorer/LinkedChatRail.test.tsx`.

### Draft close comment

For #696 the detached transcript shows neutral Jump to latest until a new assistant response arrives in that session. Deltas do not inflate unread state, rejoining the tail clears it, and user send follows through the assistant placeholder.

Merged: `0a5d5f45c055dac791dc329496c18cb1db3b9bf4`

```text
$ git merge-base --is-ancestor 0a5d5f45c055dac791dc329496c18cb1db3b9bf4 9eb5c68d999f87de94a9e5afd04c432d962e3f5c && printf "%s\n" "ancestor check: exit 0"
ancestor check: exit 0
✓ src/hooks/useChatScroll.test.tsx > useChatScroll (#696 main chat jump / unread) > shows neutral Jump to latest after manual scroll-up with no new content 57ms
✓ src/hooks/useChatScroll.test.tsx > useChatScroll (#696 main chat jump / unread) > marks New response only when a new assistant message arrives while detached 19ms
✓ src/hooks/useChatScroll.test.tsx > useChatScroll (#696 main chat jump / unread) > does not re-arm or inflate on streaming chunks of the same assistant response 26ms
✓ src/hooks/useChatScroll.test.tsx > useChatScroll (#696 main chat jump / unread) > clears new-response and resumes follow when returning near the bottom 16ms
✓ src/hooks/useChatScroll.test.tsx > useChatScroll (#696 main chat jump / unread) > isolates follow/detach/new-response state across two sessions 25ms
✓ src/hooks/useChatScroll.test.tsx > useChatScroll (#696 main chat jump / unread) > keeps a followed transcript pinned through user send + assistant placeholder 11ms
✓ src/hooks/useChatScroll.test.tsx > useChatScroll (#696 main chat jump / unread) > ChatPane jump button exposes accessible name and is keyboard activatable 560ms
✓ src/components/Composer.test.tsx > Composer keyboard interactions > sends once with Enter and keeps Shift+Enter as a newline 98ms
✓ src/components/Composer.test.tsx > Composer keyboard interactions > does not submit while an input method is composing 15ms
✓ src/components/logExplorer/LinkedChatRail.test.tsx > LinkedChatRail > jump-to-latest restores follow mode after deliberate upward scroll 75ms
```

Agent: codex

Model: unknown

Attribution labels for the closing action: `agent:codex`, `model:unknown`.

Adversarial: CONFIRMED — exercised detached-with-no-message, repeated deltas, two-session switching, keyboard activation, linked scrolling and the Enter/IME contract.

Handbook impact: none — this reconciliation adds evidence only.

## Issue 697

[Chat citations: avoid duplicate title and source labels](https://github.com/chriscase/ContextDesk/issues/697) · 0 comments reviewed.

- Expanded Sources trims title and compares the trimmed label. It renders only one matching string and retains distinct metadata for any citation kind using the shared row. The button, click dispatch and native focus behavior are preserved. Corpus identity remains part of deduplication/routing, so equal log ids in two corpora remain distinct. `desktop/src/components/SourceCitations.tsx:66–95, 138–184`; `desktop/src/components/shell/ChatPane.tsx:107, 944–953`; commit `e22ec1fb`.
- The focused label test asserts the accessible name and rendered text for identical and distinct pairs, then activates an exact log citation. An additional case preserves duplicates across different corpora. Main-chat route tests prove original-corpus navigation after detach/replacement and fail closed for missing/legacy provenance. `desktop/src/components/SourceCitations.test.tsx:6, 44`; `desktop/src/components/shell/ChatPane.logCitations.test.ts`.

### Draft close comment

For #697 equal trimmed title/source text appears once in Sources. Distinct metadata still renders, citation buttons activate, and governed log hits retain the original corpus instead of falling back to the current attachment.

Merged: `e22ec1fb7ff288d8ca92af8c1bd8bd0d28a09eba`

```text
$ git merge-base --is-ancestor e22ec1fb7ff288d8ca92af8c1bd8bd0d28a09eba 9eb5c68d999f87de94a9e5afd04c432d962e3f5c && printf "%s\n" "ancestor check: exit 0"
ancestor check: exit 0
✓ src/components/SourceCitations.test.tsx > SourceCitations labels (#697) > shows identical title and source text once while preserving activation 95ms
✓ src/components/SourceCitations.test.tsx > SourceCitations labels (#697) > keeps equal governed ids from different corpora and activates exact provenance 18ms
✓ src/components/shell/ChatPane.logCitations.test.ts > persisted log citation routing (#698) > opens the citation's original corpus after detach or replacement 6ms
✓ src/components/shell/ChatPane.logCitations.test.ts > persisted log citation routing (#698) > routes event and template through host exact-nav with string ids 2ms
```

Agent: codex

Model: unknown

Attribution labels for the closing action: `agent:codex`, `model:unknown`.

Adversarial: CONFIRMED — checked distinct and identical rows and an old citation after detach/replacement, including an exact event/template navigation.

Handbook impact: none — this reconciliation adds evidence only.

## Issue 699

[Main chat: align context shelf with composer input surface](https://github.com/chriscase/ContextDesk/issues/699) · 0 comments reviewed.

- Shared CSS measure and common input wrapper constrain context, transcript and composer. The context picker portals out of the clipped dock and the disclosure/attach tests cover selection, Escape, detach and scope. The focused width contract checks centering/equal gutters; real-browser geometry has a separate test. `desktop/src/styles/tokens.css:42`; `desktop/src/styles/layout.css:657–679`; `desktop/src/components/shell/ChatPane.tsx:1002–1052`; `desktop/src/styles/chatMeasure.test.ts:78`; `desktop/visual/shell-settings.test.tsx:276`; commits `d7f2444a`, `702d6650`.
- Owner proof. Launch the exact packaged app, shrink to the native minimum, then use normal and wide windows. With an attached synthetic corpus and staged file, compare shelf and composer left/right pixel edges and check internal expanded scrolling without page overflow. Try drag/drop, keyboard disclosure and model selection, then send an offline/mock-backed message and verify context stays bound. `desktop/src/components/SessionContextBar.test.tsx:65–236`; `docs/CLOSE_PROOF.md:78`.

```text
✓ src/styles/chatMeasure.test.ts > chat input-stack alignment (#699, #767) > transcript, context shelf, and composer resolve one shared measure 66ms
✓ src/styles/chatMeasure.test.ts > chat input-stack alignment (#699, #767) > the transcript scrollport and the composer dock use equal inline gutters 26ms
✓ src/styles/chatMeasure.test.ts > chat input-stack alignment (#699, #767) > both surfaces centre themselves rather than hugging a gutter 20ms
```

## Issue 723

[Provider setup: classify discovered model roles and explain recommendations](https://github.com/chriscase/ContextDesk/issues/723) · 0 comments reviewed.

- Role catalog classifies known investigator, embedding, reranking and unknown IDs with version/source/confidence. Wizard and provider Settings display “Suggested for” with accessible metadata; measured qualification and curated models travel through separate paths. Tests cover deceptive names, aliases, role ordering, accessible role treatment and each registered theme. Help documents names as hints, and shareable media/diagnostics omit private inventory. `desktop/src/lib/modelRoleHints.ts:25, 144, 234–271`; `desktop/src/components/settings/AiSetupWizard.tsx:847`; `desktop/src/components/settings/AiSection.tsx:696, 732`; `desktop/src/components/settings/ModelRoleHintLine.test.tsx:35, 88`; `docs/help/providers/provider-setup.md:42–62`; `docs/help/providers/capability-qualification.md:93`; commits `b99ec478`, `43b9a76b`, `4e9b94f7`.
- Residual. `preferredChatDefaultId` excludes specialty IDs, but the wizard's initial picker helper falls back to `ids[0]` for a specialty-only list, and the user can confirm that preselection. This falls short of withholding obvious specialist IDs as ordinary chat defaults. Evidence-basis labels exist for all four sources, but the line on the measured/metadata/override destination consuming each basis is Unverified for the guided paths. `desktop/src/lib/modelRoleHints.ts:206–228, 251–271`; `desktop/src/components/settings/AiSetupWizard.tsx:112, 847`; `desktop/src/components/settings/ModelRoleHintLine.tsx:20–47`.

```text
✓ src/components/settings/ModelRoleHintLine.test.tsx > ModelRoleHintLine > renders unqualified copy for private aliases 4ms
✓ src/components/settings/ModelRoleHintLine.test.tsx > ModelRoleHintLine > renders the semantic role treatment under every shipped theme 18ms
✓ src/lib/modelRoleHints.test.ts > modelRoleHints (#723) > preferredChatDefaultId never returns embed/rerank and nulls specialty-only 0ms
```

## Issue 724

[Provider preflight: qualify exact model capabilities with synthetic probes](https://github.com/chriscase/ContextDesk/issues/724) · 2 comments reviewed.

- The host starts only on explicit action, keys results by profile/endpoint/exact model/schema, uses bounded synthetic inert probes, and exposes per-check outcome, latency and retry/clear/stale state. Profile gates override learned results; sibling model selection is isolated. Measured role readiness, details/redaction, fail-closed wire and cancellation cases are covered by host/core fixtures and the panel tests. `crates/cd-core/src/capability_qualification.rs:515, 592, 611, 701, 3676`; `desktop/src-tauri/src/capability_qualification_host.rs`; `desktop/src/components/settings/CapabilityQualificationPanel.tsx:154–222`; `docs/help/providers/capability-qualification.md:36, 93`; commits `6dbf5961`, `19eb8e86`, `6614f97d`, merge `fb30c996`.
- The historical package tested one tools-enabled local model and reported streaming disabled by profile. Owner proof at this SHA is to select a suitable genuinely tools-disabled exact model in Settings → AI → Qualify, check disabled probes stay untested/ineligible and never become inferred passes, compare with one tools-enabled model, verify Retry/Clear and switchaway/relaunch cache behavior, and inspect share-safe diagnostics. If no suitable disabled profile is available, the issue's conditional proof requires owner confirmation. Thread comment 5127064165; `docs/CLOSE_PROOF.md:78`.

```text
✓ src/components/settings/CapabilityQualificationPanel.test.tsx > CapabilityQualificationPanel (#724) > does not auto-start qualification on mount 26ms
✓ src/components/settings/CapabilityQualificationPanel.test.tsx > CapabilityQualificationPanel (#724) > starts on explicit click and shows per-check status 20ms
✓ src/components/settings/CapabilityQualificationPanel.test.tsx > CapabilityQualificationPanel (#724) > shows stale banner when report is stale 26ms
test capability_qualification::tests::user_cancel_mid_run_fills_remaining_as_untested ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 727

[Adaptive model routing: transparent policies over qualified role bindings](https://github.com/chriscase/ContextDesk/issues/727) · 0 comments reviewed.

- Fixed exact model references and deliberate, qualified role selection are shipping foundations. The V2 design keeps adaptive routing deferred. A saved exact Enhanced policy has explicit bindings, which does not implement choosing among eligible candidates per task. `docs/design/TRIAGE_POLICY_V2.md:124–136, 170–207`; `crates/cd-core/src/multi_model/triage_policy.rs:292, 564`; `c798338b`.
- Residual. No opt-in task-class/privacy/cap/latency-cost routing, pre-send route preview, per-turn reason audit, deterministic candidate ranking/fallback, or pinned bypass for that policy is implemented in the checked compiler/execution scheme. Ambiguous/no eligible/stale/egress/pin/fallback/cancel tests and native fast-vs-tools route proof therefore remain Unverified. `crates/cd-core/src/multi_model/triage_policy.rs:292, 564`; `docs/design/TRIAGE_POLICY_V2.md:124–136, 170–183`.

```text
✓ src/lib/triagePolicyV2.test.ts > Triage Policy V2 desktop selection > fails closed for configured enhanced before provider execution 4ms
```

## Issue 734

[README: restore a privacy-safe product gallery and document enterprise AI provider paths](https://github.com/chriscase/ContextDesk/issues/734) · 1 comment reviewed.

- README documents Ollama, internal/hosted OpenAI-compatible, Anthropic Messages and opt-in Grok Build with Keychain, outbound data/preflight and tools caveats. Byte-bound ledger, synthetic fixtures, scoped alt/claims, and publication review are present and validated. `README.md:559–619, 659–670`; `docs/media/public-assets.json`; `docs/media/README.md:74–108`; commits `680b0652`, `d2682528`, `ea62bdff`.
- Residual. The literal one-package requirement fails. The Logs and Help captures use `4cbdf664a794af3f424cd5bba8a4c621c3df3bae`, and the Explorer frame uses `fb30c99638a7c443c0d6acd23f914f865b9577eb`. The provenance document itself calls for real same-build recapture. Publish and review exact bytes and relative claims once that set exists. Current War Room loopback captures are identified as web media. `docs/media/README.md:9–46, 47–71, 110–140`.

```text
public media manifest valid: 9 assets, 4 published references, 5 recorded capture build(s)
✔ a capture SHA missing from the provenance record fails closed (869.121083ms)
```

## Issue 735

[Offline concept embedder: isolate residual dimensions from semantic concepts](https://github.com/chriscase/ContextDesk/issues/735) · 0 comments reviewed.

- The residual hash starts after the reserved concept basis. The adversarial regression searches for a deterministic old-basis collision, asserts the reserved component stays zero, and checks that the explicit concept outranks unrelated residual noise. The offline Help regression exercises an `econnrefused` query without lexical overlap, and the keyword-only/no-embed path has its own test. `crates/cd-core/src/embed.rs:1116–1128, 1463, 1550–1581`; `crates/cd-core/src/help.rs:1554–1576`; commit `31124644`.
- The exact-main Ubuntu run executes the named regression, keyword fallback and semantic Help tests. Both partitions of the core unit suite completed with zero failures and the workspace aggregate succeeded. See the pasted output and CI job links below.

### Draft close comment

For #735 the offline concept embedder reserves its synonym coordinates for actual concepts. An unrelated residual hash can no longer tie connection-refused evidence, while keyword-only and hybrid fallback remain usable.

Merged: `311246440e3e748f75b09b1f1604edf09f9dd878`

```text
$ git merge-base --is-ancestor 311246440e3e748f75b09b1f1604edf09f9dd878 9eb5c68d999f87de94a9e5afd04c432d962e3f5c && printf "%s\n" "ancestor check: exit 0"
ancestor check: exit 0
test embed::tests::concept_embed_residual_cannot_collide_with_reserved_concept_basis ... ok
test help::tests::help_hybrid_search_uses_exact_vector_index_offline ... ok
test help::tests::help_search_without_embed_is_keyword_only ... ok
test embed::tests::hybrid_keyword_only_when_no_semantic ... ok
test result: ok. 819 passed; 0 failed; 1 ignored; 0 measured; 1510 filtered out; finished in 320.23s
test result: ok. 1506 passed; 0 failed; 4 ignored; 0 measured; 820 filtered out; finished in 73.57s
```

Exact-main CI excerpts from [Ubuntu job 141086834847](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834847), [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

Agent: codex

Model: unknown

Attribution labels for the closing action: `agent:codex`, `model:unknown`.

Adversarial: CONFIRMED — verified the deliberate collision candidate and the no-lexical-overlap Help result in the exact-main test logs, along with both core unit shards.

Handbook impact: none — this reconciliation adds evidence only.

## Issue 740

[Settings: closing an untouched panel falsely reports unsaved changes](https://github.com/chriscase/ContextDesk/issues/740) · 0 comments reviewed.

- Host hydration and automatic connectivity recheck can update the baseline without erasing real edits. Rendered tests cover close untouched, failed/successful recheck, real edit before/after recheck, discard, and saved-clean. Settings still mounts existing appearance, AI/provider, workspace and preflight sections. `desktop/src/components/settings/useSettingsController.ts:266–337`; `desktop/src/components/SettingsModal.tsx:179, 215, 264, 288`; commits `94a966ce`, `b4b33dbd`.
- Owner proof. In the exact packaged app open Settings & preflight on a restored profile, let host hydration settle, then Close untouched. Repeat after connectivity recheck, including unavailable status if reproducible. Then change a real field, observe the warning, choose Discard, reopen and compare the old value; repeat with Save and confirm subsequent close/relaunch keeps the edited value without a warning. `desktop/src/components/SettingsModal.test.tsx`; `desktop/src/components/SettingsModal.recheck.test.tsx`.

```text
✓ src/components/SettingsModal.test.tsx > Settings dirty-state lifecycle (#740) > closes after untouched host hydration without a discard warning 308ms
✓ src/components/SettingsModal.test.tsx > Settings dirty-state lifecycle (#740) > warns for a genuine edit and an explicit discard restores a clean draft 241ms
✓ src/components/SettingsModal.test.tsx > Settings dirty-state lifecycle (#740) > marks a successfully saved edit clean before closing 117ms
✓ src/components/SettingsModal.recheck.test.tsx > connectivity recheck is not an edit (#740) > closes without a discard warning after a successful recheck 225ms
```

## Issue 746

[Home: truthful system-readiness landing page and guided next actions](https://github.com/chriscase/ContextDesk/issues/746) · 2 comments reviewed.

- Desktop first chat uses deterministic preflight cases and directs the user to provider/workspace repair, Help and guided actions. Probe success and merely configured/unverified readiness remain distinct. Existing Docs and Help cover honest local/remote guidance. Separately, War Room ships a read-only cross-investigation activity surface with server-supplied semantics. `desktop/src/App.tsx:200–210`; `desktop/src/components/shell/ChatPane.tsx:716–907`; `desktop/src/components/shell/ChatPane.empty.test.tsx`; `docs/design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md:53–86`; commit `d14c81f6`.
- Residual. A distinct post-init native Home with host/model/capability/workspace/index/corpus/storage/backup status, per-item check times, disabled/stale/failure/retry routes, and fully evidenced responsive/offline and restored-session behavior is absent from this first-chat surface. There is no bounded, structured readiness interpretation flow here to verify for egress/failure/no mutation. The current readiness checks do not constitute the all-component privacy/keyboard/loading/theme and no-layout-shift matrix. `desktop/src/App.tsx:200–210, 805–942`; `desktop/src/components/shell/ChatPane.tsx:716–907`; `desktop/visual/shell-settings.test.tsx:209, 307`.
- Both owner addenda remain open. The desktop needs a versioned activity index with bounded local metadata, grouping, retention, pinned/dismissed/stale items, failed-work status and exact resume targets across chats/attachments, corpora/Explorer, views/findings, skills/indexing/setup/Help. Restart, multi-scope resume and privacy tests are Unverified. The War Room read-only feed does not replace this desktop-wide brief. `desktop/src/components/shell/SessionSidebar.tsx:87–156`; `docs/design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md:53–86`; thread comments 5120857772 and 5120871966.

```text
✓ src/components/shell/ChatPane.empty.test.tsx > ChatPane first-chat home > does not present the home as ready when the provider was never probed 20ms
✓ src/components/shell/ChatPane.empty.test.tsx > ChatPane first-chat home > reports blocked setup ahead of an unverified provider 24ms
```

## Issue 799

[UI polish: dismiss dropdowns and popovers on outside click](https://github.com/chriscase/ContextDesk/issues/799) · 5 comments reviewed.

- The shared capture-phase layer uses composed paths, portal branches, topmost Escape, focus-aware pointer dismissal, and peer exclusivity. Consumers include toolbar, chat context, Appearance, Add context and linked-corpus/popover controls; tests exercise real consumers and prevent unsafe click-through. Narrow sheets remain modal. `desktop/src/hooks/useDismissibleLayer.tsx:51–145`; `desktop/src/components/logExplorer/LogExplorer.tsx:349, 1529`; `desktop/src/components/shell/ChatContextMenu.tsx:116`; `desktop/src/hooks/useDismissibleLayer.test.tsx`; commits `d8becb06`, `9c920c2a`, `5ca593e0`, `dae9a1f9`, merge `c75d9e1a`.
- Owner proof. On the exact packaged app use real OS pointer/keyboard against Time, lane count, Rows, Density, Columns and another toolbar peer in a synthetic Explorer corpus. Verify outside and Escape, nested Help/inside stays open, peer replacement, focus to destination or trigger, and no destructive click-through. Repeat on the native main window's Chat context/Appearance/Add context and confirm narrow sheets still require their own dismissal. Thread comments 5129233473, 5133131694; `docs/CLOSE_PROOF.md:78`.

```text
✓ src/components/shell/ChatContextMenu.test.tsx > ChatContextMenu > dismisses in capture phase even when the outside destination stops propagation 16ms
✓ src/components/SessionContextBar.test.tsx > SessionContextBar compact disclosure > keeps Escape scoped to the topmost Add context peer 86ms
✓ src/hooks/useDismissibleLayer.test.tsx > useDismissibleLayer > dismisses an already-open peer when another peer opens programmatically 52ms
```

## Issue 863

[Live target-model certification: fix typed-answer correction and prove reviewer execution matrix](https://github.com/chriscase/ContextDesk/issues/863) · 0 comments reviewed.

- The core test `multi_stage_final_comparison_preserves_ordered_validation_categories` checks content-free categories; phase operation caps and whole-turn expiry have separate fixtures. A later bounded Vercel diagnostic records GPT-OSS product/compatibility success and an explicit typed symptom-separation usefulness failure. The same demo matrix has both passing and failing alternative models; those runs are scoped exact-build fixture observations, not the requested owner corpus/reviewer handoff. `crates/cd-core/src/agent.rs:15614, 15870, 16513`; `docs/testing/WAR_ROOM_RELEASE_QUALIFICATION_HANDOFF_V1.md:300–330`; `docs/testing/MULTI_MODEL_RELEASE_AUDIT_V1.md:86–98`; commits `142184a7`, `10435d11`.
- Residual. Demonstrate a validated GPT-OSS single-model answer on the real owner corpus or link the narrowly reproduced defect for that exact setup. Then run a real distinct reviewer only after validated findings, record Review/typed ReviewDegraded and exact role/model/corpus/revision/citation provenance and timings, and repeat with a fast and slower model in that matrix after the focused proof. The synthetic Vercel evidence does not establish those facts. `docs/testing/MULTI_MODEL_RELEASE_AUDIT_V1.md:86–106`; `docs/benchmarks/VERCEL_GATEWAY_DIAGNOSTIC_GPT_OSS_WAR_ROOM_20260821.md`.

```text
test agent::tests::multi_stage_final_comparison_preserves_ordered_validation_categories ... ok
test agent::tests::multi_stage_role_coverage_is_repaired_by_the_bounded_correction ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 864

[Add gateway-scoped model references and per-mode defaults](https://github.com/chriscase/ContextDesk/issues/864) · 1 comment reviewed.

- V2 uses exact keyed `ModelRef`, compiler identity and legacy resolved-policy conversion. Provider qualification keys include profile, endpoint and exact model. Explicit missing profile fails visibly. Desktop Standard selection also resolves exact provider identity. `crates/cd-triage-sdk/src/model_ref.rs:12`; `crates/cd-core/src/multi_model/triage_policy.rs:1038`; `crates/cd-core/src/capability_qualification.rs:515`; `crates/cd-workflow/src/provider.rs:81`; `desktop/src/lib/triagePolicyV2.test.ts`; commit `cb74e334`.
- Residual. Ordinary turns still accept a bare legacy global default or per-profile `chat_model`; the additive, persisted ordinary/triage/attachment mode defaults and shared setting/resolution UI/CLI are absent from that path. Mode-level device/store migration, deletion precedence and rejection of specialty as chat default are Unverified. The shared V2 policy compiler covers a different selection seam. `crates/cd-core/src/config.rs:160`; `crates/cd-workflow/src/provider.rs:242–282`; `crates/cd-cli/src/config.rs:102, 238`; `desktop/src/App.tsx:255–298`; `docs/testing/TRIAGE_POLICY_CLI_V2.md`.

```text
test model_ref::tests::exact_catalog_ids_preserve_provider_namespaces_and_labels ... ok
✓ src/lib/triagePolicyV2.test.ts > Triage Policy V2 desktop selection > resolves a selected model by exact provider identity, never a bare model fallback 1ms
```

## Issue 865

[Unify auth resolution and one-read-per-operation credential caching, including Grok](https://github.com/chriscase/ContextDesk/issues/865) · 0 comments reviewed.

- The shared cache holds Keychain/protected-file API key lookups under a mutex, including failed/missing values for the same reference. Counter-based tests in the multi-model workflow prove reuse in shared turn resolution, and a panic-on-access fixture protects missing-key-reference resolution. Core Grok has pinned host checks and header shaping. `crates/cd-workflow/src/provider.rs:30–75, 315–353`; `crates/cd-workflow/src/multi_model.rs:357–410`; `crates/cd-core/src/grok_auth.rs:70, 315`; commit `2348de04`.
- Residual. The cache contains key strings, no Grok session material. Desktop discovery/connectivity and CLI gateway/models still contain separate session loads. A shared mock-filesystem load/refresh cache per admitted operation, concurrency and cancel/retry semantics, and zero secret/session reads across cached status, clear, dry-run and isolation for every adapter remain Unverified. `crates/cd-workflow/src/provider.rs:30, 245`; `desktop/src-tauri/src/lib.rs:8267, 8456, 8857, 9264`; `crates/cd-cli/src/commands/gateway.rs:772`; `crates/cd-cli/src/commands/models.rs:266`.

```text
test grok_auth::tests::blocks_arbitrary_base_for_session ... ok
test grok_auth::tests::load_from_fixture_file ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 866

[Add shared product protocol adapters for embeddings and reranking](https://github.com/chriscase/ContextDesk/issues/866) · 0 comments reviewed.

- The workflow has exact protocol-driven builders for Ollama, OpenAI-compatible, Vercel v4 embeddings, TEI rerank and Vercel v4 rerank. Unsupported dialect/host pairs and unauthorized remote roles fail before execution. Core validators reject duplicate/out-of-range rows, wrong cardinality/nesting and non-finites. The test fixtures check real wire adapters, bounds, baseline without optional retrieval, and status egress disclosure. `crates/cd-workflow/src/retrieval.rs:168–189, 274–338, 371–415, 801–875, 1161`; `crates/cd-core/src/embed.rs:364, 519, 700, 1375`; `crates/cd-core/src/rerank.rs:115, 247, 856, 896`; commits `ee6d297a`, `69a14730`.
- Residual. The Vercel v4 nested envelope fixtures instantiate the wire backends directly; the product builder refuses non-Vercel hosts, and complete hermetic product-builder-to-wire envelope evidence is Unverified. The separate chat wizard can preselect a specialty from a specialty-only catalog list, so blanket exclusion from chat defaults also needs proof. Capture explicit bounded cancel/deadline/429 and baseline-fallback evidence at the shared builder entry rather than extrapolating from one adapter. `crates/cd-workflow/src/retrieval.rs:311, 378, 1102–1154`; `crates/cd-core/src/embed.rs:1375`; `crates/cd-core/src/rerank.rs:856`; `desktop/src/lib/modelRoleHints.ts:224–228`.

```text
test embed::tests::vercel_v4_backend_uses_specialty_envelope_and_headers ... ok
test rerank::tests::vercel_v4_rerank_rejects_incomplete_or_duplicate_permutations ... ok
test embed::tests::hybrid_keyword_only_when_no_semantic ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 867

[Build a hermetic model and retrieval quality-evaluation harness](https://github.com/chriscase/ContextDesk/issues/867) · 2 comments reviewed.

- The versioned hermetic lab has fixed/oracle/product evidence lanes, ranked synthetic fixtures and separate answer/retrieval/orchestration and compatibility measurements. Quality units scope exact same-name models by gateway. Deterministic metrics use truth IDs, and mutation tests cover citation fabrication/omission, symptoms, decoys, wrong incident merges, unsupported certainty and leaks. CLI `eval run` defaults to offline fixtures with machine artifacts and separately scoped live extensions. `crates/cd-core/src/quality_eval/{types,metrics,matrix,export}.rs`; `crates/cd-core/tests/quality_eval_lab.rs:42, 157, 197, 282, 373, 403, 478, 574, 585, 626`; `crates/cd-cli/src/commands/eval.rs:302`; `docs/benchmarks/QUALITY_EVAL_HARNESS.md:7–83, 136–226, 234–271`; commit `250260db`.
- Residual. The exact-main quality lab passes. The stability unit normalizes the same in-memory record twice, while the CLI test compares the digest and status across two executions. An exact-byte comparison of the full normalized outputs from two independently executed fixture runs is Unverified. Optional live judging and cost evidence remain outside the hermetic milestone. `crates/cd-core/src/quality_eval/export.rs:182`; `crates/cd-cli/tests/eval_cli.rs:120–169`; `docs/benchmarks/QUALITY_EVAL_HARNESS.md:180–226`.

```text
test hermetic_run_executes_and_enforces_good_versus_mutation_contract ... ok
test same_model_id_two_gateways_do_not_share_quality_unit ... ok
test export_rejects_absolute_paths_and_credential_shapes ... ok
test result: ok. 31 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.28s
```

Exact-main CI excerpts from [Ubuntu job 141086834923](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834923).

## Issue 869

[Budget slow multi-stage models before final synthesis and expose inner-stage progress](https://github.com/chriscase/ContextDesk/issues/869) · 1 comment reviewed.

- The monotonic turn clock and admission reserve protect final comparison time and round headroom. Candidate work can stop early, keep accepted ledgers, and preserve a retry/checkpoint if the final path fails. Scripted tests cover time/round reserve, oversize, timeout, cancellation and an admitted final comparison. Content-free progress carries phase/status and elapsed time with candidate metadata in a serialized detail field. `crates/cd-core/src/multi_stage_budget.rs:94–170`; `crates/cd-core/src/agent.rs:1940–2010, 2122, 12587, 16221–16897`; `crates/cd-core/src/events.rs:116, 190, 366`; commits `a9b09b56`, `0deac280`.
- Residual. Prove a bounded provider-side completion token contract as well as host content bounds, a consistent candidate index/count projection across ordinary and linked desktop chat/CLI text/JSONL/activity, and one same-workload comparison of latency, cost, completion volume and grounded final success through quality evaluation. Current progress puts index/count in parsed detail and CLI text and JSONL take different projection paths. The Vercel refinement record distinguishes compatibility from orchestration, with unknown usage where the provider omitted fields. `crates/cd-core/src/agent.rs:1164, 1436, 1960–2002`; `crates/cd-cli/src/commands/chat.rs:1226`; `crates/cd-cli/src/render.rs:797`; `desktop/src/components/logExplorer/LinkedChatRail.tsx:1403`; `docs/development/VERCEL_REFINEMENT_LAB_NOTES.md`; `docs/benchmarks/QUALITY_EVAL_HARNESS.md:7–20`.

```text
test agent::tests::multi_stage_time_reserve_stops_further_candidates_and_keeps_drafts ... ok
test agent::tests::multi_stage_cancel_stops_before_next_candidate ... ok
test agent::tests::multi_stage_progress_projects_candidate_and_comparison_labels ... ok
```

Exact-main CI excerpts from [Ubuntu job 141086834855](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141086834855).

## Issue 872

[Triage Policy V2: host-grounded multi-model orchestration and SDK contract](https://github.com/chriscase/ContextDesk/issues/872) · 6 comments reviewed.

- Main contains more than the early integration thread. Exact-model policy compiler and legacy migration, typed authorized role admission, independent budget families and non-independent same-model roles are implemented. The public SDK validates ordered attempts/replay/typed failures and scans share-safe records; Rust goldens and mock/TS fixtures exercise privacy, terminal order, cancellation, partial and role-slot records. `crates/cd-core/src/multi_model/triage_policy.rs:292, 564, 1038, 1722`; `crates/cd-triage-sdk/src/triage_sdk.rs:204, 285, 338, 535, 654`; `crates/cd-triage-sdk/src/privacy.rs:1`; commits `cb74e334`, `c798338b`, `21802baa`.
- The production runner uses one immutable host packet with sequential roles, explicit finalizer and conditional reviewer, bounded provider calls, deterministic reconciliation and exact host-owned qualification. CLI can compile/inspect offline and run through the trusted resolver; Tauri executes a supported subset. Live diagnostic normalization and owner/share-safe separation are documented, and compatibility remains separate from usefulness. `crates/cd-workflow/src/triage_production_runner.rs:207, 232, 1869`; `docs/design/TRIAGE_POLICY_V2.md:185–216`; `docs/testing/TRIAGE_POLICY_V2_PRODUCTION_ADAPTER_V1.md:11–46, 96–123`; commit `0bc625d2`.
- Residual. Current desktop mode tests show Standard available and configured Enhanced/Advanced fail closed before a provider call. That is not complete progressive GUI policy management/execution with the CLI's shared compiler. Exact supported production branches still have stated scope ceilings, and full end-to-end dropout/reconciliation/budget/terminal coverage across all product consumers, plus exact normalized live work through the intended gateway, is Unverified. The docs index starts with “not yet shipped” while its adapter section describes the shipped subset. Reconcile that top-level status against qualified production support and its limitations. `desktop/src/lib/triagePolicyV2.test.ts`; `desktop/src/components/shell/ChatPane.tsx:260, 1018`; `docs/design/TRIAGE_POLICY_V2.md:3, 185–216`; `docs/testing/TRIAGE_POLICY_V2_PRODUCTION_ADAPTER_V1.md:96–120`.

```text
test pre_packet_failure_cancel_and_deadline_replays_validate ... ok
test golden_bad_order_is_rejected ... ok
✓ src/lib/triagePolicyV2.test.ts > Triage Policy V2 desktop selection > represents Standard, Enhanced, and Advanced with only Standard available 3ms
✓ src/lib/triagePolicyV2.test.ts > Triage Policy V2 desktop selection > fails closed for configured advanced before provider execution 1ms
```

## Verification commands and limits

The desktop proof uses the checked-in Vitest configuration and local mock hosts. Each block above is an excerpt. The two completed commands were run separately, so their summaries remain separate.

```text
$ node_modules/.bin/vitest run --maxWorkers=2 --reporter=verbose <25 focused files in desktop/src>
Test Files  25 passed (25)
Tests  368 passed (368)
$ node_modules/.bin/vitest run --maxWorkers=1 --reporter=verbose <Composer, SessionSidebar, theme bridge, desktop triage, and feedback>
Test Files  5 passed (5)
Tests  24 passed (24)
```

```text
$ node --test scripts/check_help_corpus.test.mjs scripts/check_design_handbook.test.mjs scripts/check_public_media.test.mjs scripts/check_packaged_demo_manifest.test.mjs
ℹ tests 71
ℹ pass 71
ℹ fail 0
$ node scripts/check_help_corpus.mjs
check_help_corpus: OK (30 pages, 22 referenced SVGs, 24 validated assets, 11 UI locators, 7 settings routes, packaged resource ok)
$ node scripts/check_design_handbook.mjs
check_design_handbook: OK (9 files, 7 chapters, 10 diagrams)
$ node scripts/check_public_media.mjs
public media manifest valid: 9 assets, 4 published references, 5 recorded capture build(s)
$ sh scripts/check_close_proof.sh --offline
check_close_proof: fail=0 dupes_flagged=0
check_close_proof: OK
```

```text
$ cargo test --offline -p cd-triage-sdk
test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.20s
test result: ok. 7 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s
```

The unrestricted Vitest run exited 137 (`Killed`). The focused runs above completed.

The visual browser lane failed to launch Chromium (`exec: /usr/lib/chromium/chromium: not found`). Native packaged UI or owner-provider runs were not performed. Owner-only verdicts point to the current implementation, focused renderer tests and any recorded historical host evidence. They do not infer OS interaction from DOM tests.

The local core rerun did not reach test execution during this audit. The first Cargo attempt stopped before tests at `pkg_config failed` for `dbus-1`, the shared-cache retry reported `No space left on device (os error 28)`, and a scratch-target retry with local D-Bus runtime linking reached `Compiling libduckdb-sys v1.10505.0` without a completed test result when this audit was generated. Exact-main Ubuntu results are quoted from [CI run 46176283874](https://github.com/chriscase/ContextDesk/actions/runs/46176283874) and its [passing aggregate](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141096484162). The local typecheck retry was blocked by automatic review for registry access; [the same main SHA passed hosted typecheck, lint, tests, and build](https://github.com/chriscase/ContextDesk/actions/runs/46176283874/job/141075625225).
