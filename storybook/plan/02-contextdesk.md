# ContextDesk desktop, investigations and War Room

Start with one real question. A user selects an authorized wiki, asks how to get a Copilot seat, checks the passage, excludes the wiki and retries, then edits and approves a memory. Prove that sequence with the desktop host before moving specialist tools into the new shell. Keep the local app usable without an account.

Paths and issues refer to [ContextDesk](https://github.com/chriscase/ContextDesk/tree/9c8ce8250fadd020123da1874cb7e9e46eb8e1be) at `9c8ce82`. Rust command names refer to `desktop/src-tauri/src/lib.rs` unless qualified. Recheck related issues against current code before scheduling. The mockups use invented data and confer no permissions. Epic 3 owns server setup, browser access and Spaces. War Room keeps its separate authorization boundary.

## E2-01 Open a useful local workspace immediately
- **Story** As a returning user, I want to ask a question or resume work immediately so a slow index or unavailable provider does not block me.
- **Screens** #home #welcome #archive #ask
- **Fit** Extend
- **Owner** Desktop shell and Tauri host
- **Depends** E1-01, E1-02, E1-03, E1-05, E1-06
- **Today** `desktop/src/components/shell/Workspace.tsx` renders pane tabs. `useChatSessions.ts` and `useShellState.ts` in `desktop/src/hooks` manage sessions and navigation. Issues #539, #746 and #692 cover first chat, readiness and duplicate navigation.
- **Change** Add Home to the pane registry and map old pane identifiers to one navigation model. Compose a local readiness view from `get_index_status`, cached preflight, session metadata and `list_log_corpora`. Return state, observed time and a recovery destination for each check. Keep per-session drafts. Retain shortcuts and specialist panes including Help, Harvest and investigations.
- **Acceptance** 1. Empty storage offers setup and local import without a sign-in. 2. A stopped model shows a retry action while history opens. 3. Switching panes mid-turn preserves progress, focus and draft. No probe or external lookup runs just for Home.
- **Verify** Extend `mainWindowA11y.test.tsx` and mock a stalled index, removed root and stale recent item.
- **Rollout** Offer the new landing view in Appearance. Keep old pane routes and the previous startup preference readable.

## E2-02 Connect a specific source and see its real scope
- **Story** As a workspace owner, I want to restrict each connection so the assistant reads only approved data.
- **Screens** #sources #connect #welcome
- **Fit** Extend
- **Owner** Desktop settings and cd-core connectors
- **Depends** E2-01
- **Today** `crates/cd-core/src/connectors.rs` defines seven generic kinds. Confluence uses `confluence_ro.rs`, `test_confluence_config` and `list_confluence_spaces`. The GitHub mockup uses an HTTP preset. Logs have a separate catalog.
- **Change** Show source ID, kind, selectors, enabled state, configuration revision and last check. Expose credential presence only. Test drafts before saving. Require first-use MCP approval. Revalidate each call in the executor, including Confluence page reads, GET paths, constrained SQL views and MCP tool names. Derive read counts from retained events with known coverage or hide the chart.
- **Acceptance** 1. An empty selector grants nothing. Saving a tested wiki scope survives restart. 2. Revoked credentials, rate limits and offline checks have distinct recovery paths. 3. Pausing prevents new reads, including through a stale tool selection.
- **Verify** Test two wiki spaces and deny cross-space retrieval. Test invalid SQL targets, redirected HTTP origins, disabled MCP tools and stale draft saves.
- **Rollout** Adapt existing configurations without rewriting credentials. Expose each preset only after its executor enforces the displayed limits.

## E2-03 Verify a model before assigning work
- **Story** As a user choosing between local and remote models, I want to know which tasks each deployment supports and what will leave the device.
- **Screens** #models #welcome #ask
- **Fit** Extend
- **Owner** Provider runtime and desktop AI settings
- **Depends** E2-01
- **Today** `desktop/src/components/settings/AiSetupWizard.tsx`, `CapabilityQualificationPanel.tsx` and `crates/cd-core/src/capability_qualification.rs` provide discovery and explicit probes. Issues #723 and #724 distinguish inferred roles from verified capabilities.
- **Change** Bind the picker to `list_chat_models` and existing qualification commands. Present profile, deployment, endpoint class, last check, capability results and billing method. Invalidate results on deployment or configuration changes. Keep credentials in the host. Treat subscription access as a separately enabled adapter requiring current provider authorization, deployment eligibility, explicit consent and revocation.
- **Acceptance** 1. A listed model with unknown tool support can answer plain chat where supported, with linked triage unavailable until qualified. 2. Cancelled and failed probes keep the prior default. 3. A quota error stops the turn with no paid fallback. Grok Build session reuse requires opt-in.
- **Verify** Exercise the existing synthetic gateway with duplicate deployment IDs, partial tool support, cancellation, expired credentials and quota exhaustion.
- **Rollout** Keep Ollama, compatible gateways and existing provider paths. Hide unapproved account options, even when a matching desktop login exists.

## E2-04 Review writes and exports at the moment of action
- **Story** As a data owner, I want a precise preview and a durable outcome so I can distinguish a local draft from a remote change.
- **Screens** #access #sources #memory
- **Fit** Extend
- **Owner** Desktop security, cd-core permissions and backup maintainers
- **Depends** E2-02
- **Today** `crates/cd-core/src/permissions.rs`, `harvest/sync.rs` and `harvest/publish.rs` govern grants, harvest and publishing. The host already plans and runs S3 workspace backups. `desktop/src/components/PermissionModal.tsx` handles prompts.
- **Change** Show actor, destination, operation, item counts, exclusions, redacted diff and expiry. Bind a pending request ID to the host-computed content digest, target revision and session. Revalidate on confirmation. Keep harvest acceptance, remote publication, backup export and irreversible purge as separate operations. Project redacted audit entries with pending, denied, confirmed, failed or unknown outcome.
- **Acceptance** 1. Cancelling a Confluence preview produces no write. 2. An edited target requires a fresh preview. 3. Duplicate confirmations never repeat an export. A disconnected response remains unknown until reconciled. Session reads cannot authorize publishing.
- **Verify** Extend permission tests and `desktop/src-tauri/src/s3_backup_host_tests.rs` with replay, stale version, cancellation and secret-redaction cases.
- **Rollout** Display audit history first. Move actions individually while keeping existing host prompts and deny defaults intact.

## E2-05 Search only the sources selected for a turn
- **Story** As a researcher, I want a source picker so I can limit searches and follow-ups.
- **Screens** #research #sources #ask #home
- **Fit** Extend
- **Owner** cd-core retrieval, cd-workflow and desktop search
- **Depends** E1-04, E2-02, E2-03
- **Today** `crates/cd-core/src/context_plan.rs` builds a bounded `ContextPlan`. Connector inventory defers actual access. Linked log turns use a separate evidence path. Issues #601 and #694 describe cross-source assembly and the context picker.
- **Change** Version search requests with source IDs, subscopes, revisions, query and cursor. Intersect each request with host policy before lookup. Search returns bounded redacted hits, stable evidence references, source versions, omission counts and per-source status. Freeze effective scope for the turn, including follow-up tools. Disclose connector queries separately from model traffic.
- **Acceptance** 1. Excluding Confluence stops its requests and excludes its cached hits from fresh retrieval. Identify any retained chat history separately. 2. A timed-out database leaves partial results with a retry. 3. Empty scope stays empty. An obsolete cursor cannot expose a prior scope.
- **Verify** Assert connector call counts, budget truncation, cancellation and deterministic order with synthetic data and no model.
- **Rollout** Start with indexed files and Confluence. Enable other readers only when scoped retrieval and revocation tests pass.

## E2-06 Answer with inspectable passages and a search trail
- **Story** As a new hire, I want original passages so I can check setup instructions.
- **Screens** #ask #research #logs
- **Fit** Extend
- **Owner** Desktop chat and Rust turn controller
- **Depends** E2-05
- **Today** `desktop/src/hooks/useTurnController.ts`, `components/SourceCitations.tsx` and `lib/citations.ts` under `desktop/src` handle streaming and citation routing. Issues #698 and #701 cover original corpus identity and safe routing.
- **Change** Persist a bounded host-authored reference list keyed by turn and message. Each reference carries source ID, typed locator, revision, excerpt digest and access state. Bind answer markers only to verified references. On selection recheck authorization and resolve the original revision. Display the search trail, excluded sources, actual context usage and partial results beside the answer or in a narrow drawer.
- **Acceptance** 1. Selecting the second Copilot citation opens the onboarding passage. A missing approval time stays unknown. 2. Excluding the wiki and retrying discloses the gap. 3. Cancellation retains completed evidence. A changed or inaccessible document cannot silently substitute new content.
- **Verify** Extend `ChatPane.logCitations.test.ts` and browser tests for fabricated markers, relinked corpora, revoked sources and keyboard focus at 390 and 1366 pixels.
- **Rollout** Preserve legacy answers. Mark unresolved references unavailable. Keep the existing citation list as a fallback.

## E2-07 Turn a useful answer into reviewed memory
- **Story** As a user, I want to edit and approve facts so I can recall trusted answers.
- **Screens** #ask #memory #personal
- **Fit** Extend
- **Owner** cd-core memory store and desktop Memory pane
- **Depends** E2-04, E2-06
- **Today** `crates/cd-core/src/memory/candidates.rs` has a pending inbox. `sqlite_store.rs` supports revisions and retraction. `desktop/src/components/panes/MemoryPane.tsx` exposes candidate review. Issue #691 covers malformed proposals.
- **Change** Add a proposal operation from a completed turn carrying candidate ID, origin references, edited content, scope and content hash. Verify evidence permissions and destination policy. Guard approval against stale content and make retries return the same accepted record. Update keyword and vector recall only for active records. Keep retraction separate from purge.
- **Acceptance** 1. A draft is absent from recall until accepted. Accepting twice yields one record. 2. Discard persists across restarts. 3. Editing an accepted note preserves its prior revision. Retraction removes it from all active recall paths, including cached suggestions.
- **Verify** Extend candidate and SQLite tests with concurrent review, embedding failure and restart. Replay the edited Copilot answer through chat and inspect its citation.
- **Rollout** Add optional provenance to new records. Existing records retain their known origin and scope. Disable proposal creation independently of reading memory.

## E2-08 Resume a thread with its chosen playbook
- **Story** As a returning investigator, I want to find a prior conversation and see the skill and corpus it used before continuing.
- **Screens** #archive #skills #ask
- **Fit** Extend
- **Owner** Desktop chat history and cd-core sessions
- **Depends** E2-06
- **Today** `crates/cd-core/src/sessions.rs` handles durable history and bounded model context. `skills.rs` applies pinned skills. `desktop/src/components/panes/ChatArchivePane.tsx` and `components/settings/SkillsSection.tsx` expose separate controls. Related issues include #76 and #680.
- **Change** Project session ID, revision, title, lifecycle state, skill ID, skill digest and linked corpus status into paginated history. Keep pinning distinct from enabling or editing a skill. Preserve host linkage and save revision checks. Isolate drafts from archived and trashed chats. Require separate confirmation for permanent deletion.
- **Acceptance** 1. Search, resume, trash and restore retain existing messages and citation provenance. 2. A missing skill or changed digest prompts review before reuse. Pinning grants no additional tools. 3. A second window with a stale revision cannot overwrite a newer turn.
- **Verify** Exercise `useChatSessions.ts` with two windows, a long compacted transcript, unavailable corpus, keyboard navigation and an empty archive.
- **Rollout** Read older sessions with unknown skill revision. Preserve file formats until older clients can safely ignore added fields.

## E2-09 Keep personal questions isolated from work
- **Story** As a traveler, I want an isolated workspace so work sources never enter personal answers.
- **Screens** #personal #home #ask #memory
- **Fit** New
- **Owner** Desktop profile management and cd-core storage
- **Depends** E2-07, E2-08
- **Today** `crates/cd-core/src/memory/types.rs` separates Personal and Workspace storage. `docs/adr/0002-server-authoritative-sync.md` bars personal-scope records from sync. The screen demonstrates a new profile experience.
- **Change** Key roots, indexes, session stores, connector state, model defaults and draft caches by opaque profile ID. On switch, cancel in-flight work, invalidate handles and discard old-generation responses before drawing the next view. Label device-only memory separately from a private server Space. For the travel example, expose document extraction status and require explicit local access.
- **Acceptance** 1. An 08:40 departure minus 25 minutes and an accepted 20-minute buffer yields 07:55 with both sources. Without the preference it yields 08:15. 2. An unreadable ticket prompts for a supported extract. 3. A late work response never populates personal search or history.
- **Verify** Test two profiles with matching filenames and terms. Assert zero work requests, no transfer of device-only memory and no disclosure after restart.
- **Rollout** Keep existing data in its original profile. Offer explicit creation without copying prior notes, credentials or roots.

## E2-10 Import a log bundle and inspect its quality
- **Story** As an operator, I want to review the exact files, timestamp basis and parsing limits before relying on an imported batch.
- **Screens** #import #quality #logs
- **Fit** Extend
- **Owner** cd-workflow import, Tauri host and desktop Logs pane
- **Depends** E2-04
- **Today** The host exposes `log_preview_import`, `log_run_import` and cancellation. `crates/cd-core/src/log_analysis/logging_quality.rs` produces a deterministic assessment consumed by `desktop/src/components/logExplorer/LoggingQualityPanel.tsx`. Issue #763 concerns a separate evidence bundle format.
- **Change** Display the inventory fingerprint, member IDs, classification, size, selected allowlist and exclusions. Require confirmation bound to that preview. Show progress by operation ID through publication, then surface time review, deferred embedding status, quality dimensions, measured facts and limitations from the host report.
- **Acceptance** 1. Two logs import while the supporting README stays excluded. Changed members force another review. 2. Cancellation before publication leaves no corpus. 3. Offsetless records remain order-only pending a reviewed timezone. A missing assessment never becomes a zero score. No model is called.
- **Verify** Extend `crates/cd-cli/tests/import_outcome_cli.rs` and `logging_assessment_cli.rs`. Compare desktop and CLI report fields on mixed-time, empty, truncated and failed fixtures.
- **Rollout** Retain legacy corpus opening and exports. Gate new intake types separately from the existing file, folder and ZIP path.

## E2-11 Follow the same events through chart, lanes and chat
- **Story** As an engineer comparing services, I want to switch between aligned logs and a merged chronology without losing my trace, filters or evidence.
- **Screens** #logs #ask #quality
- **Fit** Extend
- **Owner** Log Explorer and cd-core query maintainers
- **Depends** E2-06, E2-10
- **Today** `desktop/src/components/logExplorer/LogExplorer.tsx`, `LinkedChatRail.tsx` and `desktop/src/lib/logExplorer/alignment.ts` already support lanes and linked investigation. The host supplies `log_shared_timeline_summary` and `set_chat_linked_corpus`. See #797, #709 and #759.
- **Change** Share one view state containing corpus ID, event revision, suppression policy, lane definitions, filters, sort cursor and selected `BookmarkEventRef` identities. Preserve independent, follow and align modes. Seek bounded neighborhoods from the chart. Ask must obtain a durable host link and a validated viewport snapshot before submission.
- **Acceptance** 1. Trace 8fa21d retains both errors and their 377 ms difference after merging. Equal timestamps retain distinct records. 2. Order-only lanes disable exact alignment. A stale search cannot replace newer results. 3. Double submission creates one turn. Missing tools produce a recoverable status before provider contact.
- **Verify** Extend alignment, paging and linked-session race tests. Exercise a synthetic 250k-event batch, keyboard seeking and the narrow single-lane drawer.
- **Rollout** Add merged view as an option. Preserve saved investigation recipes, detached windows and original lane navigation.

## E2-12 Explain relationships between records
- **Story** As a reviewer, I want to distinguish timing from trace matches so I can challenge explanations.
- **Screens** #map #logs #research
- **Fit** New
- **Owner** cd-core investigations, desktop visualization and accessibility
- **Depends** E2-05, E2-11
- **Today** `crates/cd-core/src/log_analysis/why.rs` provides trace and co-occurrence queries. `investigations/mod.rs` holds revisioned payload-free event references. Issues #532 and #656 cover durable evidence. The cross-source graph in `storybook/src/EvidenceMap.tsx` uses fixtures.
- **Change** Return bounded nodes with ID, typed locator, revision, time basis and availability. Each edge records endpoints, match rule, supporting IDs, comparable time interval and uncertainty. Require matching typed trace IDs in the same namespace for solid edges. Use dashed temporal links only with comparable clocks. Provide an equivalent keyboard-accessible relationship list.
- **Acceptance** 1. Shared trace shows two events and excludes the release and aggregate retry count. 2. Removing the ID eliminates the trace claim. Unknown skew suppresses precise deltas. 3. Revoked sources disappear from nodes, counts and details. Clicking a remaining node opens the exact evidence.
- **Verify** Test duplicate IDs across environments, mixed time quality, partial graphs, revoked access and selection fallback. Compare list and diagram results.
- **Rollout** Start read-only with event pairs. Enable extra source families after locator, authorization and timestamp tests.

## E2-13 Reproduce a desktop investigation with the CLI
- **Story** As a developer, I want a copyable, repeatable command for the same corpus so a script and the desktop agree about the evidence.
- **Screens** #console #logs #quality
- **Fit** Extend
- **Owner** cd-cli, cd-workflow and desktop diagnostics
- **Depends** E2-11
- **Today** `crates/cd-cli/src/commands` implements context, explore, exception episodes and corpus listing. `docs/CLI_CLIENT_PROTOCOL.md` specifies capabilities and machine envelopes. The mock console returns fixed examples. Issue #1106 concerns how CLI and War Room triage differ.
- **Change** Define typed read-only request variants with validated corpus, query, result bounds and time basis. Route desktop requests through shared Rust logic. Render equivalent CLI arguments, a redacted text projection and the versioned JSON envelope. Preserve stdout, stderr, exit categories and existing flags in the executable. Keep arbitrary shell execution outside the webview.
- **Acceptance** 1. Equivalent requests return identical ordered evidence IDs in both clients. Selecting a citation reopens its original event. 2. Large decimal IDs remain exact. Unsupported commands, discarded corpora and partial reports show distinct outcomes. 3. Copying a command exposes no credentials.
- **Verify** Extend `crates/cd-cli/tests/cli_workflow_parity.rs` with an isolated data directory, capabilities checks, adversarial argument text and normalized JSON comparisons.
- **Rollout** Ship command previews first. Preserve the existing executable and protocol on rollback.

## E2-14 Share reviewed evidence with a War Room
- **Story** As a contributor, I want a receipt so I can verify which excerpts teammates received.
- **Screens** #team #war #logs #map
- **Fit** Extend
- **Owner** Desktop export and collab maintainers
- **Depends** E1-04, E2-04, E2-11
- **Today** `collab/web/src/InvestigationFirst.tsx`, `CaseDiscussion.tsx` and `AdminLdapPanel.tsx` provide web workflows. `collab/contracts/src/snapshot.ts` defines frozen evidence. Issue #883 covers collaboration. Desktop cases are separate.
- **Change** Retain the protected inventory, operations queue, entities, attribution and role checks. Add a reviewed transfer manifest with destination case, opaque item IDs, redacted excerpts, hashes, privacy classes and request ID. Reauthorize on intake, map items to server evidence IDs and return a receipt. Case leads freeze a selected set explicitly. Keep discussion attributed and display last refresh.
- **Acceptance** 1. Preview identifies the destination and exclusions. Local paths, credentials and unselected records stay private. 2. Denied or disconnected clients cannot start transfers. Replaying a completed transfer returns its receipt. 3. An unauthorized deep link reveals no excerpt. Later notes leave the snapshot unchanged.
- **Verify** Run role and duplicate-intake tests on SQLite and PostgreSQL plus the built web journey with two identities.
- **Rollout** Release read-only navigation first. Keep manual capture and existing strategy selection available while enabling reviewed transfer per deployment.

## E2-15 Record a human decision and propose a bounded handoff
- **Story** As a case lead, I want to propose a test so developers can investigate without receiving execution permissions.
- **Screens** #war #review #build
- **Fit** Extend
- **Owner** War Room and GrokPtah integration maintainers
- **Depends** E1-04, E2-14
- **Today** `collab/web/src/TriageRunPanel.tsx` and `ResolutionForm.tsx` support analysis and human resolution. `collab/contracts/src/investigation-resolution.ts` preserves multiple decision bases. Coding handoff is proposed.
- **Change** Compare attempts by snapshot fingerprint, normalization revision, strategy, model and outcome. Show agreement, disagreement, missing citations and failed lanes. Record owner, rationale, unknowns and next action with a revision guard. Separately preview a versioned handoff containing request ID, destination, snapshot identity, permitted excerpts and expected test. Require explicit export approval and receiving-host acceptance.
- **Acceptance** 1. Unequal evidence cannot show a matched comparison. A human-only decision remains possible. 2. Conflicting edits preserve both reviewers’ work for reconciliation. 3. Recording a decision runs nothing. A retry proposes one task. Unavailable integration leaves the decision readable.
- **Verify** Exercise `collab/web/src/InvestigationFirst.test.tsx` and contract tests for stale revisions, incomplete attempts, replay and withdrawn permissions. Assert zero run requests.
- **Rollout** Ship comparison independently. Enable handoff only after the receiving adapter verifies the contract. Retain share-safe briefs as a fallback.
