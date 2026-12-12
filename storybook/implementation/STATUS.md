# Branch delivery map

Use this register alongside the [65 acceptance stories](../plan/README.md) and the [application captures](README.md). Both repositories use `integrate/design-studio`. These entries record branch behavior and open work. A rendered screen, a fixture and an installed service provide different evidence. The five epics stay open until their acceptance checks are demonstrated.

## E1 · [Design foundations](../plan/01-foundations.md)

| Stories | Available on the branches | Still needed |
| --- | --- | --- |
| E1-01, E1-08 | Versioned theme roles, two identities, original artwork, regeneration and snapshot checks. Home and Command Center can be disabled independently. | Component adoption across all legacy windows and a release-level visual baseline |
| E1-02, E1-03 | Stable pane IDs, keyboard palette, independent navigation widths, compact rail, focus recovery and a tested resize with an active draft. GrokPtah restores sessions before showing its dashboard. | Screen readers and native keyboard coverage, detached windows and long streams, durable scroll recovery |
| E1-04 | [Offline discovery examples](../contracts/README.md) and real public cd.v1 compatibility checks | Shared installation identity, signed-in capability negotiation and version migration |
| E1-05 | Chromium harnesses for real shells, focused accessibility checks and reproducible captures | Packaged-startup measurements, memory budgets and comprehensive regression comparisons |
| E1-06, E1-07 | Clean-profile sample, configuration handoff, source scope, unverified providers, partial records, stale scopes and recovery messages | Cross-platform first use, service failures and end-to-end recovery with real data |

## E2 · [ContextDesk desktop and investigations](../plan/02-contextdesk.md)

| Stories | Available on the branch | Still needed |
| --- | --- | --- |
| E2-01 | [Home](../../desktop/src/components/shell/StudioHome.tsx) uses the real composer, local index state, logs, preflight and recent chats | Full per-source freshness, startup timing and live streaming acceptance |
| E2-02, E2-03 | [Settings previews](../../desktop/src/components/settings/SettingsPreview.tsx) show source scope, credential state, model destination and links to existing checks. Saves preceding Confluence tests need confirmation. | Individual capability and indexing receipts across all connectors, credential refresh and provider qualification on live hosts |
| E2-04, E2-05 | Existing host confirmation and session context remain authoritative. Import review binds approval to its current selection. | Unified write and export review, per-turn selection enforced across every retriever and destination |
| E2-06 | [Source inspector](../../desktop/src/components/shell/MessageRowSources.tsx), evidence activity, bounded browser excerpts and line references in the offline example | Versioned passages and content digests in the chat citation contract, richer authorization-aware search trail |
| E2-07, E2-08, E2-09 | [Answer review](../../desktop/src/components/shell/MessageRowMemory.tsx) saves explicitly approved, edited notes with host redaction and a workspace guard. Studio History reviews saved context and rechecks sessions. Skills separates module review from playbook activation. | Durable turn provenance, idempotent receipts, atomic session lifecycle changes, saved playbook revisions and isolated personal retrieval |
| E2-10 | [Reviewed inventory](../../desktop/src/components/importFlow/ImportReview.tsx), omission reasons, parser and clock measurements and publication outcome | Native bundle and large-corpus validation, unified quality report |
| E2-11, E2-12 | [Loaded-event comparison](../../desktop/src/components/logExplorer/EventComparison.tsx), merged ordering, error navigation and same-trace leads preserve evidence identities and state clock uncertainty | Paging through an entire investigation, clock alignment, reviewed causal hypotheses and replay |
| E2-13 | Existing CLI unchanged | Export, run and compare a versioned, redacted desktop investigation recipe |
| E2-14, E2-15 | War Room adds [recorded activity](../../collab/web/src/investigations/war-room/IncidentActivity.tsx), filters, exact record navigation, draft protection and an [unsigned manual summary](../../collab/web/src/investigations/war-room/ManualHandoff.tsx) for local download | Authorized desktop publication, portable identities, signed decision handoff to an agent and result reconciliation |

## E3 · [Spaces and web](../plan/03-spaces.md)

| Stories | Available on the branch | Still needed |
| --- | --- | --- |
| E3-01, E3-02 | Local start, offline walkthrough, public product and protocol checks, explicit host selection and refused redirects | Join workflow, durable installation identity and account negotiation |
| E3-03, E3-04 | [Local setup helper](../../web/SETUP.md) reviews a folder, binds confirmation to the plan and creates private files on POSIX. Startup is manual. | Packaged installer, Windows key storage, organization deployment, migration journal and readiness verification |
| E3-05, E3-06, E3-07 | Configured member/admin roles plus a gateway allowlist. One private terminal controls one read session. Changing browser scope clears prior results. | Durable principals, space ownership, groups, invitations, device approval and full desktop space switching |
| E3-08 | Explicit same-server comparison of two indexes. Check all grants before and after retrieval. Never send the query to a model. | Server-enforced multi-space research with source policy, revision identities, compatible model destinations and partial-result review |
| E3-09, E3-10, E3-11 | Existing server-authoritative sync and memory API unchanged. Browser access is read-only. | Encrypted client cache, reviewed offline writes, conflict recovery and retained publication policy |
| E3-12, E3-13 | [Browser client](../../web/README.md) with login, expiry, logout, scoped search and passage inspection, independent of War Room | Individual browser accounts, answer streaming, role-based workflow parity and device isolation |
| E3-14, E3-15 | Gateway sessions can be revoked or rotated. [Visible tabs](../../web/public/session-guard.js) check the original generation and roles, including on resume. No backups or credentials are silently migrated. | Device registry, revocation audit, encrypted recovery and isolated restore exercises |

## E4 · [Standalone GrokPtah](../plan/04-grokptah.md)

The [companion implementation register](https://github.com/chriscase/GrokPtah/blob/integrate/design-studio/storybook/implementation/README.md#implementation-map) tracks E4-01 through E4-15. The independent desktop app has a scoped dashboard, model qualification, agent and run review, approval details and routine controls. Builder imports manual summaries and exports inactive drafts. Work and Run Inspector include patch review and Work revision checks. Creating a running agent requires a separate host capability. No new account or subscription access is implied.

## E5 · [One mobile companion](../plan/05-mobile.md)

| Stories | Available on the branch | Still needed |
| --- | --- | --- |
| E5-01, E5-02, E5-03 | [Expo companion](../../mobile/README.md) starts with either product or both. Optional HTTPS health check reads public metadata. | Host-issued revocable grants, verified pairing, platform secure storage and device recovery |
| E5-04, E5-05, E5-06 | Separate sample spaces, cited answers and a sample run timeline. The optional [Expo web client](../../web/README.md#phone-layout) searches live indexes with the single-operator browser session. | Native authentication, live run records, generated answers, reconnect cursors and device revocation |
| E5-07, E5-08 | Offline brief, filtered Inbox and incident trace with supporting records | Signed host snapshots, freshness and notification preferences |
| E5-09 | Typed note with review, discard, confirm and local retrieval for this session only. Other inputs use sample text. | Native capture permissions, encrypted persistence, destination checks and server receipts |
| E5-10, E5-11, E5-12 | Sample runs show where work paused. The phone cannot approve, delegate or retry live work. | Bounded task proposals, trusted action previews, one-time confirmation and durable status reconciliation |

## Integration order

1. Prove the desktop flows in packaged hosts and test HTTPS deployment and recovery. The [disposable Rust integration](../../web/live-server.mjs) exercises confirmed setup, authentication, matching lines in both browser layouts, sign-out and upstream key replacement.
2. Establish installation identity, membership and revocation before enabling multi-user access, native device access or sync. Keep original services independent.
3. Add host-side validation of exact agent proposals, policy revisions and budget enforcement. Verify pause, interruption and replay before enabling remote delegation or mobile approval.
4. Turn on new defaults only after testing recovery and rollback on existing profiles. Keep the gallery independent of all production builds.
