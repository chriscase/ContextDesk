# Durable investigation loop

**Method status:** **Partial.** ContextDesk has production anchors on `main` for
exact bookmarks, durable human-authored evidence/findings/notes, append-only
investigation revisions, bounded authoritative preview, saved view recipes
with explicit apply and prior-view restoration, a durable SoftWrite proposal
review queue (findings and report sections) with explicit Accept /
Edit-and-accept / Dismiss-with-reason, and a versioned accepted-state report
projection with deterministic Markdown rendering and confirmation-gated
export. Issue #656 remains open pending its complete native acceptance matrix.
Proposal ranking, supersede/resolve history surfacing, and walkthroughs remain
#646; the fuller report vocabulary, report patches with an undo trail,
unsupported-claim detection, HTML/PDF export, and an evidence appendix remain
#532.

### Trusted export and outside-response handoff (Goal 06 shipped through #1185)

The War Room's Decide export support prepares a versioned brief or selected-evidence
prompt package through the existing server projection, capability checks and
share-safe scan. The browser uses the same nested envelope and inventory
parsers as the server through a browser-safe entry, binds the checked result
to its requested case/kind/privacy/selection, and presents recorded facts
before a person deliberately downloads JSON or byte-matching Markdown.
Private bodies in share-safe packages stay omitted. Prepared files are scoped
to the authenticated identity, authority and available lifecycle; a stale
callback cannot create a new download after that scope changes. The browser
releases temporary download URLs on replacement, unmount and a bounded timer.

Capture's existing manual import can record a synthetic outside response with
its source, redaction confirmation, importer-described visibility and the
package snapshot identity. That binding reports what the importer entered; it
is not proof that an external model received the package, nor a correctness or
corroboration judgment. A human assessment does not change the legacy
unverified banner; the separate Save review control does. A brief has no
package snapshot. Neither file is a portable investigation archive; portable
restore keeps its own dry-run and typed confirmation path.

### Trusted human review of imported responses (Goal 07 shipped through #1186)

War Room Capture places a focused, append-only Human assessments panel beside
the exact imported run. The provenance inspector distinguishes recorded source,
importer and operator, reported snapshot and visibility, and missing details;
a package hash or trace claim is not proof of model exposure or correctness.
Corroborates and Contradicts require an eligible recorded citation;
Insufficient evidence may have none. The server records actor, time, sequence,
original links and bounded rationale in the same transaction as timeline,
audit and durable replay intent. A later disagreement is another attributed
record, not an automatic vote, resolution, or replacement for Save review.

After a conflict or unknown outcome, the browser freezes the draft and key,
requires an explicit successful same-scope history read after that result, and
offers a deliberate same-intent retry. The current sequence may change while
the judgment, links, rationale and key remain fixed. A confirmed replay returns
the original applied record without another row. Human assessment rows are not
represented in the portable archive version: affected exact archive operations
refuse rather than silently omitting history. Brief and prompt-package exports
are partial handoffs and do not transfer assessments. This slice is a local
shipped behavior, not a measured quality or verified-model-execution claim.

### Recorded software context reuse (Goal 08 shipped through #1187)

Existing War Room, Investigation First, and Beacon creation and War Room and
Keystone Situation editors may suggest exact strings from the currently loaded
authorized investigation records. A product draft constrains versions; exact
product and version drafts constrain builds. Up to 100 first-observed values
and recorded product/version/build tuples are shown, with an omitted indicator.
An explicit tuple action changes only the local three-field draft and never
saves by itself. The loaded set can be partial, filtered, or stale; it is not a
canonical catalog or software-impact verdict. Free entry remains valid. The
Investigation First create form trims outer whitespace; the other existing
paths retain nonblank context literals subject to server validation. Keystone
retains its existing version-checked Situation save and has no create workflow.

### Trusted benchmark promotion and offline handoff (Goal 09 shipped through #1188)

War Room Decide gives a case lead an explicit promotion of an accepted
Experiment Lab decision. Only eligible decision evidence is initially selected;
the operator can remove items or add optional roles and dimensions. The client
rechecks selection before submitting a frozen request. The existing server
fingerprint replays an identical promotion without another version or timeline
event. A lost or conflicted result requires a fresh same-scope history read;
finding the exact recorded version avoids another write. Neither an empty read
nor a browser download click proves rollback or file persistence.

A separately authorized exact-version export returns an owner-only envelope
around the unchanged gold record. Its identities and attribution allow the
existing offline triage bench to match a task and snapshot. The alias-only
share-safe Experiment Lab review export remains separate and cannot be
reversed into original IDs. Bench alignment reports evidence relationships,
not answer correctness or measured review benefit. The owner-only file is not
a portable investigation archive or Goal 07 assessment transfer. See the
[benchmark loop](../../benchmarks/GOLD_BACKTEST_LOOP_V1.md) and the
[Goal 09 contract](../../goals/09-TRUSTED-BENCHMARK-HANDOFF.md).

### Structured evidence labels (Goal 10 shipped through #1189)

The shipped strategy-neutral evidence workspace and transactional bulk notes
remain the foundation. Typed label events extend the same append-only annotation
rows and retry records. The annotation envelope binds event identity, case,
artifact, exact label, add/remove operation, privacy, actor, server time and
source. Labels accept 1–120 trimmed safe characters without case folding or
normalization aliases; add/remove supports one frozen set of 1–64 artifacts.

A case transaction locks ordering and commits events, parent intent and audit
atomically. Event order belongs to the artifact/privacy lane, so gaps cannot
expose hidden history. Public and protected history each have a checked 25,000
event allocation; protected capacity cannot change public write outcomes. The
server projects visible history with the canonical shared projector. Removing
preserves the historical add; exact duplicates collapse, and case variants
remain distinct. No artifact bytes or metadata identity is rewritten.

The existing `investigation:write`, case access and `evidence:private:read`
model is sufficient. No capability is added. Owner-only labels and labels on
private evidence stay out of mixed public activity entirely; their protected
history and generic bulk audit remain durable. Read/replay filtering uses current
authority. Investigation First and Keystone reuse the same workspace. Beacon
has no selected-evidence Runtime surface; War Room's technical selection uses
its direct transport, so no additional inventory/read is invented.

Network, response-parse and explicit uncertain commit outcomes freeze semantics.
A successful same-scope history read initiated later is required for recovery.
Confirmed desired state sends no second mutation; otherwise explicit retry uses
the same operation and idempotency identity. Each new unknown revokes permission.
Render-time scope epochs and handler tokens reject retained callbacks, including
identity/authority replacement and A→B→A before passive cleanup.

Portable v1 does not represent labels. Exact export refuses authoritative label
history (including removed/private history), rechecking after assembly because
protected label commits do not change the public timeline. Migration 033 locks
the annotation table before its downgrade guard: a concurrent committed label
refuses rollback and preserves its payload; an aborted insert permits rollback.
Dry-run blocks an incoming label history claim and issues no apply token.
Existing trusted handoff, assessments and benchmark file export are preserved.
Portable label round-trip remains deferred. See
[Goal 10](../../goals/10-STRUCTURED-EVIDENCE-LABELS.md)
and the [evidence review guide](../../help/war-room/war-room-evidence-review.md).

### Cross-investigation label search and facets

**Shipped** in Investigation First and Keystone through #1243, #1244 and #1246.
[Goal 11](../../goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md) reuses Goal 10’s
current labels across investigations. If two visible files in one investigation
carry `disk-full`, that investigation adds one to the collection count. Inside
it, [Browse evidence by label](../../../collab/web/src/investigations/strategies/shared/EvidenceLabelBrowser.tsx)
counts both files when loaded. Both reads use metadata, preserve the evidence
selection and leave label history unchanged.

**Authorize before counting.** The [read-only route](../../../collab/server/src/modules/cases/routes.ts)
requires `investigation:read`. For each page the [case service](../../../collab/server/src/modules/cases/service.ts)
takes one consistent view of cases readable through membership or admin
scope, their label history and any required collection data. Each event must
match an artifact in the same case. An `owner_only` artifact or annotation
requires the separate `evidence:private:read` grant, even for admins.
[Visibility filtering](../../../collab/server/src/modules/cases/label-visibility.ts)
precedes [projection](../../../collab/contracts/src/evidence-labels.ts).
The projector applies events in sequence for each artifact, exact label and
privacy class. Removing a label in one class leaves any copy in the other
class intact. Hidden-only and absent labels give the same visible result.

**Count before paging.** The [query](../../../collab/server/src/modules/cases/label-search-query.ts)
applies text, status, entity, software impact, contributor and recorded date
filters. Archived cases enter only through archive inclusion or the archived
status. The hidden archive count is independent of the label. Each distinct
current label contributes once per eligible case before label selection or
paging. The server returns up to 32 labels in UTF-16 code-unit order with
counts across all pages. A capped list still supports direct lookup of any
valid label. The [contract](../../../collab/contracts/src/investigation-label-search.ts)
also allows unavailable counts.
The [control](../../../collab/web/src/investigations/strategies/shared/EvidenceLabelSearchControl.tsx)
trims and validates one case-sensitive label. The result line counts loaded
investigations and adds “so far” while more pages remain.

**Recheck every page.** Results use creation time descending, then case ID
ascending (50 per page by default, 100 maximum). The server binds the
[continuation](../../../collab/server/src/modules/cases/collection-cursor.ts)
to the search purpose, reader, admin and private-read scope, readable cases,
normalized filters, exact label, page size and last row’s sort key. Reads
are live across requests. The [controller](../../../collab/web/src/investigations/runtime/controllers/use-investigation-label-search.ts)
deduplicates appended rows by case ID. When the server rejects a stale or
malformed continuation, the controller discards prior results and restarts
once from page one. A successful restart displays a notice. Transport failures
and malformed responses clear results and offer **Try again**.

**Keep label state in the open collection.** Opening the control reads
label choices while ordinary discovery keeps its list and paging. The
[gateway](../../../collab/web/src/investigations/runtime/gateway.ts) requests
choices and matches through `POST /api/cases/label-search` with a JSON body
and a `no-store` response. Ordinary discovery keeps its GET request. Label
text stays out of URLs, history state, saved views and browser storage.
Changing a filter keeps the selected label but starts a fresh query.
The [strategy adapter](../../../collab/web/src/investigations/strategies/collection-query.ts)
closes the search on reader or authority changes, including private access.
The first render hides prior results. The controller discards late responses,
and retained actions cannot reopen old results. A disabled or unreadable
collection sends no label request. Only a current result can pass its ID to
the shell for the usual authorized case read. War Room, Beacon, Overview and
desktop have no label search control.

<a id="operations-queue-coordination-foundation-partial-existing-server-integration"></a>

### Operations Queue coordination foundation (partial; existing server integration)

This is local integration of the existing collaboration server, not a
separate local server.

The `InvestigationCoordinationV1` contract and server integration record zero or one
coordinator for an investigation, a monotonic coordination revision, and
paired server-recorded update metadata. Four explicit actions distinguish a
person claiming or releasing their own coordination from a privileged
participant assignment or release. They do not change investigation status or
membership.

Self claim is reserved for an eligible current participant holding
`investigation:write`. A route-authorized current holder may self-release
without a second eligibility refusal; assignment/release of another
participant requires case access and `investigation:coordinate`. Eligibility
is checked when a claim or assignment is made, not projected as an enduring
fact. Later suspension or membership change may therefore leave a truthful
stale coordinator until a privileged release cleans it up; no read-time
process silently clears it.

The server applies the contract's optimistic concurrency, bounded action-specific
refusals, response echoes that bind action plus target intent, and durable
idempotency. After session authorization and case-access checks, the case store
looks up successful retries by `(investigationId, actorIdentityId,
idempotencyKey)` before fresh archive, holder, eligibility, and revision
checks. Replay bypasses only those fresh state checks, never authorization or
case access. The intent is only action plus target; a different intent with the
same key is refused. A generic 503 has an unknown commit outcome, so a client
must retain the exact payload and key before retrying. Only successes are
replay records; refusals are re-evaluated from current state. Because response
envelopes do not carry actor identity, the route/controller must bind the
parsed request and authenticated actor to the parsed response for self-action
identity checks. Every successful action, self-service or privileged, must bind
that authenticated actor to `applied.updatedBy`; self claim additionally binds
the actor to `applied.coordinator`, while self release binds the actor to
`previousCoordinator`. These are route/controller checks because the
standalone response parser intentionally has no authenticated actor context.
The same contextual gate binds response, parsed request, and route/path
investigation IDs; binds the echoed action and target to the request; and
accepts `coordination_changed` only when `current.revision` differs from the
request's expected revision. Under holder-before-CAS ordering, a
`release_self` changed response must still name the authenticated actor as the
current coordinator. Actor-aware refusal checks likewise distinguish a
self-claim by the current holder (`already_coordinator`) from another holder
(`occupied`), and require `release_self/not_coordinator` to name a different or
absent holder. The standalone wire parser enforces only the subset knowable
without trusting actor or request context.

The coordination writer foundation is a **local integration** of the existing collaboration server, not a separate server. `GET` and action-specific `POST` on
`/api/cases/:id/coordination` use live session capabilities, concealed case
access, a case-row lock, a materialized projection, insert-only successful
idempotency envelopes, and atomic timeline/audit writes. Generic activity maps
the event to a factual investigation update. Overview's Activity Center
conceals the previous identity, authority, filter, and read scope on the
render that receives the new scope, before passive effects run. A same-scope
refresh may keep the prior rows only as loading or as an explicit failure.
A disabled or no-read account does not request activity, cases, or locator
resolution.

The subsequent **local Operations Queue integration** adds a joined,
server-ordered read query and a first-class `/operations` shell area. That
queue query remains read-only. It uses the existing public Investigation
Runtime provider with investigation activity disabled, and it keeps only
`q`, recorded status, archive inclusion, and the coordination scope in the
canonical URL. `all_visible` is the omitted default; page size, schema
identity, actor, entity, impact, contributor, dates, and the opaque
continuation cursor remain runtime/server details. All visible, Mine, and
Unassigned counts come directly from the server. Rows retain server order
through refresh and continuation failure and link natively to the canonical
Situation address. The Operations module has a static dependency boundary that
permits only React, shell location, the public runtime surface, and its own
modules/CSS; contracts, private runtime controllers/gateway/provider,
protected transport, and raw API routes are rejected.

Named-row coordination actions are a separate write seam on the existing
case coordination route, not a queue-side writer. UI strategies remain
investigation presentations and do not own this shell area. Saved views
are query-only bookmarks of that shareable queue query; they do not
record or issue coordination actions. Priority, SLA, due dates, ranking,
leases, presence locks, automatic assignment/membership, and automatic
status changes remain explicit non-goals.

<a id="named-row-self-action-seam-partial-merged-on-main-qualification-pending"></a>

#### Named-row self-action seam (partial; merged on main, qualification pending)

Named-row `claim_self` / `release_self` controls are now integrated in
Operations Queue as a separate write seam from the read-only queue
query. This is the merged Operations Queue self-coordination slice on
`main`. An eligible participant posts the existing
`cd-collab.investigation_coordination_action_request.v1` envelope to
`POST /api/cases/:id/coordination` through the public Runtime command
`applyNamedCoordinationSelf`. Self actions still omit `targetIdentityId`
and still require `investigation:write`. They do not use
`investigation:coordinate`. There is no queue-side writer or operations
write endpoint, no GET-per-row coordination fetch, and no privileged
`assign_participant` / `release_participant` control on queue rows.

PR [#1152](https://github.com/chriscase/ContextDesk/pull/1152) is a
qualification-only e2e lane for that already-merged Operations Queue
self-coordination slice on `main`. Hosted acceptance is not claimed
until that lane is accepted or closed.

Investigation First's existing active-case coordination command is
unchanged: it continues to `GET` and `POST` `/api/cases/:id/coordination`
for the mounted investigation, including privileged participant
assignment and release for callers who hold `investigation:coordinate`.
A named-row self-action does not retarget, select, refresh, or reopen
that active case.

#### Named-row privileged participant assign and release seam (accepted design)

The next bounded implementation packet after this docs freeze lets a
caller who holds
`investigation:coordinate` `assign_participant` or `release_participant`
from a named Operations row through the existing
`POST /api/cases/:id/coordination` route and the existing
`cd-collab.investigation_coordination_action_request.v1` envelope.
Privileged actions still require `targetIdentityId`. They do not use
`investigation:write` as the action gate.

This chapter ships no privileged queue controls and does not authorize
that write. It is a future design/implementation packet, not permission
to add Runtime, server, UI, or test code until these docs are merged
and a separate bounded implementation packet is issued. Operations rows
have no privileged assign/release control until that later Runtime
named-row command/controller and Operations UI/e2e land. There is still no queue-side writer, operations write endpoint,
GET-per-row coordination fetch, people-search API, or automatic
membership change.

Prerequisites, inspected rather than invented:

- **Membership source.** `InvestigationOperationsQueueRowV1.investigation`
  is `CaseV1`. `CaseV1.participants` is `CaseParticipantV1[]` with
  `{ identityId, username }` from
  [`case.ts`](../../../collab/contracts/src/case.ts).
  `buildInvestigationOperationsQueuePage` maps each joined case row
  through `CaseService.toCase`, so recorded membership is already on the
  queue row. Server-time eligibility is
  `CaseService.coordinateInvestigation` after `lockCase`:
  `row.participants.find` for actor and target, with
  `eligibleParticipant` true only when that locked participant row
  exists. `CaseService.isMember` is the same participant-id check. Queue
  `CaseV1.participants` is recorded membership at query time, not live
  eligibility. No people-search or membership-search API exists; none is
  added.
- **Runtime public command seams.**
  `InvestigationRuntimeCommands.applyNamedCoordinationSelf`
  (`InvestigationNamedCoordinationSelfCommand`: `investigationId`,
  `claim_self` \| `release_self`, `idempotencyKey`) is the named-row
  self-action command. `InvestigationRuntimeCommands.applyCoordinationAction`
  is the active-case command for all four actions and requires a mounted
  ready coordination GET. `InvestigationRuntimeCommands.queryOperationsQueue`
  remains the read-only queue query. There is no public named-row
  `assign_participant` / `release_participant` command on
  `InvestigationRuntimeCommands`. This freeze is a docs prerequisite for
  a later additive Runtime command after these docs merge and a separate
  bounded implementation packet is issued; this chapter does not invent
  that command name.
- **Server handlers.** `registerCaseRoutes` in
  [`routes.ts`](../../../collab/server/src/modules/cases/routes.ts)
  registers anonymous GET and POST handlers on
  `/api/cases/:id/coordination`. Those handlers have no exported
  function names; this freeze does not invent them. GET calls
  `CaseService.getInvestigationCoordination`. POST calls
  `CaseService.coordinateInvestigation` after
  `recognizedCoordinationAction`,
  `INVESTIGATION_COORDINATION_ACTION_AUTHORITY[action]`, and
  `requireCaseAccess`. The existing POST already authorizes, conceals,
  evaluates, and records `assign_participant` / `release_participant`
  without a new writer.

Exact packet order:

1. contracts/docs (this foundation);
2. server proof that the existing concealed case coordination route
   already authorizes, conceals, evaluates, and records named-row
   `assign_participant` / `release_participant` without a new writer;
3. Runtime named-row privileged command/controller (later packet; the
   public command name is not invented here);
4. Operations UI/e2e.

Steps 2-4 wait until these docs are merged and a separate bounded
implementation packet is issued.

When that later Runtime seam exists, the client must reuse the current
coordination rules: `investigation:coordinate`; server-time membership
eligibility from the locked case-row participant set, not from the queue
projection as authority; optimistic `expectedRevision` CAS from the
joined row's `coordination.revision` projection; durable idempotency
lookup `(investigationId, actorIdentityId, idempotencyKey)` with intent
`action` plus `targetIdentityId`; a 503 `commit_outcome_unknown` freezes
the exact payload and key for an explicit retry and is never retried
automatically; `401`/`403` emit the global authentication-loss event and
invalidate the protected tree; `404` conceals missing and inaccessible
investigations without invalidating the session; archive and eligibility
stay bounded `coordination_refused` reasons re-evaluated from current
state; a successful parsed action refreshes the server-ordered queue
rather than rewriting the local row; investigation focus, `focusCaseId`,
the inactive Operations mount, and the canonical Operations URL query
stay unchanged. Priority, SLA, due dates, ranking, leases, presence,
automatic membership, automatic status changes, and a new search API
remain out of this seam.

## 1. Problem

Searching logs and chatting with a model can reveal something important, but a
transient selection or fluent answer is not an investigation record. Engineers
need to:

- preserve the exact evidence they saw;
- distinguish observation, inference, and hypothesis;
- annotate why a finding matters;
- return to the exact logical view later;
- inspect stale or missing references honestly;
- keep work after restart or chat deletion;
- accept or reject model suggestions without silent view changes; and
- assemble a handoff without copying untraceable payloads into prose.

The reusable method treats investigation as a durable graph of identities and
human decisions. Source payload remains authoritative in its original store;
the investigation persists references, provenance, analysis, and reversible
view state.

## 2. Status and evidence

| Capability                                           | Status      | ContextDesk evidence                                                                                                                                                                 | Residual                                                 |
| ---------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| Exact single/range/noncontiguous bookmarks           | **Shipped** | [`bookmarks.rs`](../../../crates/cd-core/src/log_analysis/bookmarks.rs)                                                                                                              | Bookmarks are not exported in package v1                 |
| Duplicate-resistant exact evidence save              | **Partial** | Core/UI path exists in [`investigations.rs`](../../../crates/cd-core/src/investigations/mod.rs) and [`LogExplorer.tsx`](../../../desktop/src/components/logExplorer/LogExplorer.tsx)     | Full packaged matrix keeps #656 open                     |
| Human Observation/Inference/Hypothesis               | **Partial** | Core/UI path exists in [`CreateInvestigationItemDialog.tsx`](../../../desktop/src/components/logExplorer/CreateInvestigationItemDialog.tsx)                                          | Packaged matrix remains (#656)                           |
| Human cited notes                                    | **Partial** | Core/UI path exists in [`investigations.rs`](../../../crates/cd-core/src/investigations/mod.rs) and [`EvidencePanel.tsx`](../../../desktop/src/components/logExplorer/EvidencePanel.tsx) | Packaged matrix remains (#656)                           |
| Append-only optimistic revisions                     | **Shipped** | [`investigations.rs`](../../../crates/cd-core/src/investigations/mod.rs) `InvestigationStore`                                                                                            | Multi-device sync is not claimed                         |
| Preview authoritative evidence without view mutation | **Partial** | `preview_evidence` and the Investigation rail exist on `main`                                                                                                                        | Native stale-reference proof remains in #656             |
| Payload-free saved view recipe                       | **Shipped** | `FindingViewRecipe` and [`investigationView.ts`](../../../desktop/src/lib/logExplorer/investigationView.ts) are on `main` through PR #666                                            | Broader proposal history remains                         |
| Explicit Apply and Restore prior view                | **Partial** | [`LogExplorer.tsx`](../../../desktop/src/components/logExplorer/LogExplorer.tsx) contains the core/UI path                                                                           | Native responsive/restart matrix remains                 |
| Linked-chat `log_nav` proposal                       | **Shipped** | [`view_context.rs`](../../../crates/cd-core/src/log_analysis/view_context.rs), [`logNav.ts`](../../../desktop/src/lib/logExplorer/logNav.ts)                                         | It is navigation intent, not a durable finding proposal  |
| Model/detector proposal review queue (findings + report sections) | **Partial** | [`proposed.rs`](../../../crates/cd-core/src/investigations/proposed.rs) and [`report.rs`](../../../crates/cd-core/src/investigations/report.rs)                                       | Ranking, walkthrough, and deeper-analysis requests remain #646 |
| Operations Queue shell area | **Partial** | `/operations`, `operations-queue/`, the public Runtime V1 read-only queue command/resource, server-owned scope counts/order/cursor, canonical Operations-only URL query, query-only saved views, and bundled Help article; named-row `claim_self`/`release_self` is a separate write seam through `applyNamedCoordinationSelf` (merged Operations Queue self-coordination slice on `main`) | PR #1152 is a qualification-only e2e lane; hosted acceptance is not claimed until that lane is accepted or closed. No queue-side writer, operations endpoint, GET-per-row coordination, active-case retargeting, or privileged assignment/release |
| Named-row Operations self-action (`claim_self` / `release_self`) | **Partial** | Merged Operations Queue self-coordination slice on `main`: public Runtime command `applyNamedCoordinationSelf`, `useNamedCoordinationSelf`, Operations Queue row Claim/Release controls, existing case coordination envelopes, `INVESTIGATION_COORDINATION_ACTION_AUTHORITY` (`investigation:write` for self actions), durable idempotency, and `POST /api/cases/:id/coordination`. Separate from the read-only queue query. | Hosted e2e acceptance is not claimed until PR #1152 is accepted or closed. Privileged `assign_participant`/`release_participant` stay off Operations rows |
| Named-row Operations privileged assign/release (`assign_participant` / `release_participant`) | **Accepted design** | Existing case coordination action request/success/changed/refused envelopes, `INVESTIGATION_COORDINATION_ACTION_AUTHORITY` (`investigation:coordinate` for privileged actions), `CaseV1.participants` on the joined queue row, `CaseService.coordinateInvestigation`, and `POST /api/cases/:id/coordination` | No public named-row privileged Runtime command exists; this freeze is a docs prerequisite rather than inventing that command name. No Operations privileged write UI, queue-side writer, operations write endpoint, GET-per-row coordination, active-case retargeting, people-search API, or automatic membership. This docs change ships no privileged queue controls and does not authorize code until these docs are merged and a separate bounded implementation packet is issued |
| Accepted-state report projection + Markdown export   | **Partial** | [`report.rs`](../../../crates/cd-core/src/investigations/report.rs) `assemble_investigation_report`                                                                                  | Fuller #532 vocabulary, patches/undo, claim detection, HTML/PDF, evidence appendix |
| War Room Log workbench saved views, bookmarks, and share-safe locators | **Local integration** | Contract `investigation-workbench.ts` (`cd-collab.log_workbench_view.v1`, `cd-collab.log_workbench_bookmark.v1`, `cd-collab.log_workbench_share_safe_locator.v1`), server `collab/server/src/modules/workbench/`, Analyze UI `LogWorkbench.tsx`. Saved views are records, not authorization tokens, and applying one restores filters, time window, sort, grouping, and display. Locators reauthorize on resolve; unauthorized and missing tokens are indistinguishable and disclose no path. Stale bookmarks explain rather than silently retarget. Chronology pins are insert-only (`pinned` vs recorded `human_ground_truth`). Resource kinds `log_workbench_view`, `log_workbench_bookmark`, and `log_workbench_line` route to Analyze `triage-log-workbench`. | Desktop Explorer saved-view recipes remain a separate path. Heuristic text similarity is labeled and cannot be recorded as ground truth. |
| War Room investigation-scoped file/ZIP/directory intake | **Local integration** | Collab contract `investigation-corpus-intake.ts`, module `collab/server/src/modules/corpus-intake/`, Capture UI `CorpusIntakePanel.tsx`. Concurrent distinct-key commits sharing a digest reclassify `duplicateDigest` after the per-digest lock from live artifacts. ZIP names consult language bit `0x0800`: valid UTF-8 with the bit is accepted, unmarked non-ASCII and invalid UTF-8 are rejected as `invalid_encoding`, local/central encoding-bit disagreement is malformed, and Info-ZIP Unicode Path extra `0x7075` is the canonical name when present (CRC-checked, fatal UTF-8; traversal or local/central extra disagreement fail closed). | Parallel portable-investigation restore lane is out of scope here. PostgreSQL `withAtomic` now binds store queries to the transaction via async-local storage. In-process post-promote timeline/audit failure rolls back staged blobs. A process crash after promote and before COMMIT leaves a durable pending-write journal; recovery reclaims those hashes when no artifact, snapshot, or imported-run row references them, and keeps them when a later retry or successful COMMIT does. |
| War Room evidence workspace and artifact annotations | **Shipped** | Versioned artifact metadata is served through the shared Runtime V1 gateway; Investigation First provides compact inventory rows, bounded previews, privacy-aware append-only notes, and an explicit history/retry affordance. The server stores notes in an insert-only table, filters `owner_only` rows at read time, and binds caller idempotency keys to the case, artifact, privacy, source, and body digest inside one transaction. Evidence bytes continue to use the provider seam documented in the [S3 evidence-store guide](../../help/war-room/war-room-s3-evidence-store.md); the database remains authoritative for identity, access, provenance, and audit. Goal 10 (#1189) builds structured labels and shared Keystone review on the existing bulk note transaction. | Mentions, cross-artifact links, portable label round-trip and migration/retention policy remain separate. |
| Cross-investigation label search and facets | **Shipped** | [HTTP tests](../../../collab/server/src/modules/cases/label-search.http.test.ts) cover privacy, distinct counts and continuation. [Mount tests](../../../collab/web/src/investigations/strategies/label-search-mount.test.tsx) cover both presentations, guarded opening, paging and scope changes. | Independent review (#1221), browser qualification (#1222) and the Goal 11 receipt (#1223) remain open. |
| War Room addressable workstream record | **Local integration** | Collab contract `workstream.ts` (`cd-collab.workstream_view.v1`), server projection `collab/server/src/modules/triage-runs/workstreams.ts` behind `GET /api/cases/:id/workstreams`, Analyze UI `Workstreams.tsx` | Readable projection covers recorded triage-run lanes only; human, programmatic, external-import, and host-run workstreams are representable in the contract but no writer produces them yet. |
| War Room activity feed and resource locators | **Local integration** | Collab contract `investigation-activity.ts`, module `collab/server/src/modules/activity/`, Overview consumer in `Cases.tsx`, APIs `GET /api/investigation-activity` and `GET /api/investigation-resources/resolve`. Kind-strict resolve is stable across reload and portable restore with destination identity remapping, including remapped `decision_revision` ids from live `experiment_decision_*` writes that address the decision id rather than the experiment id, remapped `gold` ids from `experiment_gold_promoted` (`targetNamespace=gold`, Decide `decision-heading`), remapped `helpfulness` ids from `experiment_helpfulness_recorded` (`targetNamespace=helpfulness`, Compare `cross-exam-heading`), remapped `${experimentId}:${traceId}` `interaction_trace` locators from `experiment_trace_imported` (`targetNamespace=experiment`, Compare `candidate-comparison-heading`), remapped `experiment` locators from `experiment_imported` (`targetNamespace=experiment`, Compare `candidate-comparison-heading`), remapped `${jobId}:${candidateId}` `workstream_attempt` locators, and remapped `intake_batch` ids from `corpus_intake_committed` (`targetNamespace=intake_batch`, Capture `corpus-intake` / `kind=intake-batch`), and remapped `evidence_context` snapshot ids from `snapshot_frozen` (`targetNamespace=snapshot`, Analyze `triage-evidence-board` / `kind=snapshot`), and remapped `imported_ai_run` imported-run ids from `external_run_imported` (`targetNamespace=imported_ai_run`), and remapped observation/discussion contribution ids from `contribution_*` (`targetNamespace=contribution`), and remapped `evidence_item` ids from `evidence_*` (`targetNamespace=evidence`; upload summary contributions are omitted from activity so copy-link cannot address a contribution id as evidence), and remapped job-level `workstream` ids from `triage_job_*` (`targetNamespace=triage_job`), and remapped revised/tombstoned/status contribution locators from live `contribution_revised` / `contribution_tombstoned` / `hypothesis_status` payloads that include `kind` and revision (message, hypothesis, note, action; kind-strict resolve; superseded hypotheses stay `hypothesis_updated` rather than `decision_superseded`), and remapped corroboration `imported_ai_run` ids from live `run_corroboration` (`targetNamespace=imported_ai_run`; portable export/dry-run/apply refuse corroboration as not exact-applyable so restore cannot project reviewed activity over unverified dest runs). | Locators round-trip to shipped stage/section/item identities (Discussion, workstream/run records, Capture intake batches, Capture imported analysis, Analyze frozen snapshots, Decide gold snapshots, Compare helpfulness observations, Compare imported comparison traces, Compare strategy comparisons) and reauthorize by resource kind at resolve time. UI filtering/pagination remains residual; locators are not tokens. |
| War Room server/contracts integrity | **Local integration** | Snapshot-bound accepted-decision board projection, insert-only contribution write intents, contribution revision CAS, **memory experiment decisions unique on `(experimentId, revision)` matching PostgreSQL**, **human trace annotations persist unique `(experimentId, candidateId, sequence)` inside `withExperimentAtomic` after locking the experiment (memory uniqueness; PostgreSQL `SELECT ... FOR UPDATE` on `experiment_packages`; merge keeps stored sequences so `parseInteractionTrace` does not depend on read-time renumbering)**, **concurrent first gold promotions lock the experiment before listing versions so identical fingerprints stay idempotent and a forked first gold is `stale_gold` (409) rather than PostgreSQL `23505` on `gold_references_experiment_version_idx` (unique-constraint failures still map to `stale_gold`)**, **concurrent first interaction traces lock the experiment before `findTrace` so identical fingerprints stay idempotent and a forked first trace is `trace_conflict` (409) rather than PostgreSQL `23505` on `experiment_traces_candidate_idx` (unique-constraint / insert-only failures still map to `trace_conflict`); `traceFingerprint` is key-order canonical so PostgreSQL jsonb round-trips match memory**, **experiment import/decision/trace/gold writes join `cases.withAtomic` (memory capture/restore awaited through `Promise.resolve` so SQLite-wrapped stores roll back; PostgreSQL via `activeCaseQueryable`)**, **`createCase` / status / membership / legal-hold and import run/corroboration join the same atomic boundary (SQLite-wrapped run `capture`/`restore` awaited)**, **first-use human catalog sources minted during `addContribution`, `addEvidence`, and corpus intake join `cases.withAtomic` (memory rolls back only those minted source ids and this-transaction audit rows so a concurrent standalone `catalog.create` survives; PostgreSQL `PgCatalogStore` uses `activeCaseQueryable`; SQLite persists catalog `remove` after case ROLLBACK)**, **triage job create/cancel, claim+started, candidate persist/start, finish, unauthorized-recovery refusal, and stale-lease recovery join `cases.withAtomic` (memory capture/restore; PostgreSQL via `activeCaseQueryable`; `queueMicrotask(execute)` stays outside so execution cannot start before COMMIT; a started-timeline failure rolls the claim back to queued instead of inventing `runner_error`; owned running runner errors and stale-lease recovery persist `triage_job_finished` with `humanFinding: false`)**, staged ordinary `addEvidence`/`importRun` transactions, held-evidence `expectedHash` fail-closed before metadata/blob commit, **`file_server_ref` abandons the unpaired reference file when metadata rolls back and restores the prior reference when recheck timeline/audit fails**, atomic snapshot/hypothesis/tombstone writes, SQLite `withAtomic` persistence of every successful mutator (not only `status=updated`), honest `sameSnapshot`, and lease-guarded triage job updates that refuse expired workers and recovered requesters who lost case membership, **concurrent `setStatus` / `setLegalHold` write only the intended column inside `withAtomic` so a racing status write cannot restore a stale legal-hold (memory and PostgreSQL)**, **and running progress `update` preserves the later of store vs payload `leaseExpiresAt` so a concurrent heartbeat cannot be shortened by a stale candidate persist (memory and PostgreSQL)** in `collab/server` + `collab/contracts`. Recovered queued jobs re-resolve current profile/status/provenance, roles/local grants, case access, `run:strategies`, and `evidence:private:read` through an injected authz seam before claiming a lease, reading evidence bytes, or calling a provider; stale admin/private authority is never inherited. Concurrent notes/comments persist without lost writes; a forked contribution revision is refused. Human trace annotations keep unique stored sequences under concurrent annotate (memory and PostgreSQL). Frozen snapshots keep their evidence identities after later intake. **Portable export addresses `experiment_decision_*` timeline at the decision id (`targetNamespace=decision`; live propose/accept writes use that same decision `targetId`, and persist refuses resealed archives that drop it), addresses `experiment_gold_promoted` at the gold snapshot id (`targetNamespace=gold`) rather than the experiment id, addresses `experiment_helpfulness_recorded` at the observation id (`targetNamespace=helpfulness`) rather than the experiment id, addresses `experiment_trace_imported` at `${experimentId}:${traceId}` (`targetNamespace=experiment`) rather than the experiment id, keeps `triage_candidate_*` `${jobId}:${candidateId}` targets, remapping the job prefix at apply, and persist refuses resealed archives that drop that composite or collapse it to a bare job id, and addresses `corpus_intake_committed` at the intake-batch id (`targetNamespace=intake_batch`), remapping that id at apply instead of hashing it as `evidence`/`intake-batch:`, and persist refuses resealed archives that drop `snapshot_frozen` `targetNamespace=snapshot` and `external_run_imported` `targetNamespace=imported_ai_run`, and `contribution_*` / `hypothesis_status` `targetNamespace=contribution`, and `evidence_*` `targetNamespace=evidence`, and `triage_job_*` bare job ids (`targetNamespace=triage_job`; persist refuses dropped or attempt-composite targets), and reconstructs contribution (including `hypothesis_status` and remapped `links`) and decision timeline payloads onto the matching portable revision (not the first `id` match), remaps portable `hypothesisLinks` onto destination evidence/contribution ids, and binds each restored imported run to its own remapped `external_run` contribution rather than `contributions[0]`, and preserves imported-run prompt bytes, completeness, privacy class, remapped snapshot fingerprint, redaction flag, claimed traces, visibility/uncertainty/timing/cost notes, and remapped importer/operator identities, remapped experiment importer identities, and experiment candidate labels/roles/run-status, agreement notes/anchors, snapshot proof, and nested interaction traces (optional portable fields; archives without them keep unknown/null completeness, `redacted: false`, empty claimed traces, applying-actor importers, `imported-historical` candidate labels, empty agreement, unknown snapshot proof, and empty experiment traces), and refuses portable export, dry-run, and apply of `run_corroboration` because imported-run corroboration is not exact-applyable (portable runs have no corroboration rows, and persist never invents links).** **Pending-write journals record newly created CAS hashes before promotion; boot and the next exclusive write batch reclaim unreferenced journaled hashes while keeping hashes referenced by artifacts, snapshots, or imported runs.** | Portable exact restore of imported-run corroboration (state plus remapped artifact/contribution links) remains unsupported. Archives exported before imported-run prompt/completeness/snapshot/redaction/operator, experiment importer, or experiment package candidate/agreement/snapshot-proof/traces fields keep destination unknown/null completeness, `redacted: false`, empty claimed traces, applying-actor importers, `imported-historical` candidate labels, empty agreement, unknown snapshot proof, and empty experiment traces. Human trace annotations remain unrestored as separate author/sequence rows. directory fsync of the pending-write journal, SQLite shared-connection concurrent catalog writes during an open case `BEGIN`, and web discussion key reuse remain residual. If `triage_job_finished` projection also fails after a runner error, the job stays running so stale-lease recovery can record the terminal state. Unauthorized recovery (suspended/disabled/historical, membership loss, revoked run or private-read, unavailable profile/grant store) fails closed into an honest terminal job without a provider call or `owner_only` byte read.

## 3. Reusable method

The loop separates five artifacts:

1. **Bookmark:** a lightweight durable navigation marker.
2. **Evidence:** an exact set of source identities saved for investigation.
3. **Finding:** a typed human conclusion citing evidence.
4. **Note:** human narrative citing evidence and optionally findings.
5. **View recipe:** payload-free logical instructions for reconstructing a
   useful investigative view.

Reports are a later projection of these artifacts, not an editable blob that
becomes the only source of truth.

```mermaid
flowchart LR
%% title: Durable evidence-led investigation loop
    E["Explore<br/>filter · find · lanes · timeline"]
    S["Select exact events"]
    B["Bookmark<br/>quick navigation"]
    V["Save evidence<br/>payload-free identities"]
    F["Finding<br/>Observation · Inference · Hypothesis"]
    N["Cited note"]
    P["Preview evidence/view<br/>no mutation"]
    A["Apply view<br/>explicit"]
    R["Restore prior logical view"]
    O["Report/handoff<br/>versioned accepted-state projection"]

    E --> S
    S --> B
    S --> V
    V --> F
    V --> N
    F --> N
    F --> P
    N --> P
    P --> A --> R
    F --> O
    N --> O
```

### Why references, not snapshots

Persisting copied log messages inside findings creates two competing truths and
retains payload longer than necessary. Persisting exact identities lets the
system:

- re-resolve the current authoritative redacted event;
- detect missing or changed identity hints;
- keep durable documents small;
- evolve formatting independently; and
- apply source-specific access policy at read time.

The cost is that deleted/discarded corpora can make evidence unavailable.
Honest stale/missing states are preferable to silently presenting an old
snapshot as current evidence.

## 4. Inputs, outputs, and data contracts

The following portable contracts are conceptual. ContextDesk's exact structs
are linked later.

### Evidence reference

| Field                | Meaning                                   | Rule                                      |
| -------------------- | ----------------------------------------- | ----------------------------------------- |
| source collection id | Corpus/database/document collection       | Stable and scope-bound                    |
| record id            | Event sequence or source-native stable id | Never inferred from payload text          |
| source identity      | Relative file/table/object identity       | Revalidated                               |
| time/quality hint    | Helps detect change and navigate          | Hint cannot override authoritative record |

Evidence sets preserve exact membership and order semantics. A selection
`[2, 9, 15]` is not widened to `[2..15]`.

### Finding

| Field               | Meaning                                                         |
| ------------------- | --------------------------------------------------------------- |
| stable finding id   | Durable UUID-like identity                                      |
| epistemic kind      | Observation, Inference, or Hypothesis                           |
| lifecycle           | Human-controlled accepted/resolved today; proposal states later |
| title               | Concise redacted human text                                     |
| why it matters      | Bounded redacted rationale                                      |
| evidence ids        | Explicit same-investigation citations                           |
| view recipe         | Optional logical reconstruction                                 |
| provenance          | Human today; future model proposal must remain distinct         |
| revision timestamps | Audit and concurrency support                                   |

### Note

A note contains a title, bounded redacted body, evidence citations, optional
finding citations, explicit authorship provenance, and revision timestamps.
Notes do not become evidence merely because a person or model wrote them.

### View recipe

A logical view recipe can include:

- global levels/sources/services/hosts/time/sequence/template/trace/keyword
  filters;
- every configured lane and source membership, including hidden lanes;
- visible lane count;
- Independent, Follow, or Align mode;
- focused lane/event;
- exact selection and resident highlights;
- Find query, mode, case sensitivity, and semantic flag; and
- one exact logical viewport anchor per lane.

It excludes event messages and UI pixel coordinates. Logical state survives
window-size and density changes better than screenshot-like geometry.

### Revision document

| Property       | Rule                                                      |
| -------------- | --------------------------------------------------------- |
| schema version | Unknown future versions fail closed                       |
| revision       | Monotonic, expected on every mutation                     |
| publication    | New no-clobber revision; prior revision remains readable  |
| payload        | References and redacted human text only                   |
| store location | Durable application data, outside disposable corpus cache |
| lifecycle      | Active or archived                                        |

## 5. Invariants and trust boundaries

1. **Source data remains authoritative.** Investigation documents do not store
   event payload snapshots.
2. **Identity is exact and bounded.** No range widening or payload matching.
3. **Hints never rebind.** Source/time hints detect stale references; they do
   not locate a “close enough” replacement.
4. **Human and model provenance remain distinct.** A model proposal is not an
   accepted finding.
5. **Preview does not mutate.**
6. **Apply requires an explicit user action.**
7. **Restore uses the captured prior logical state, not a guessed default.**
8. **Missing/stale evidence blocks unsafe Apply and remains visible.**
9. **Every write checks the expected revision.**
10. **Publication never overwrites the prior readable revision.**
11. **Rapid identical retries are idempotent.**
12. **Chat deletion does not delete investigation material.**
13. **Bookmark sidecars are not passively rewritten by investigation migration
    or projection.**
14. **Human-authored text is redacted before persistence.**
15. **Reports, when built, cite durable artifacts rather than erasing their
    provenance.**

Trust boundaries:

- the UI owns user intent and focus state;
- the trusted host/core validates identities, revisions, redaction, bounds, and
  durable publication;
- the corpus/database remains authoritative for payload;
- model output is an untrusted proposal until a human accepts it; and
- remote writes or destructive actions stay under the normal permission model.

## 6. Algorithm detail

### 6.1 Save exact evidence

1. Capture selected stable identities from resident rows.
2. Send identities—not messages—to the trusted host.
3. Re-resolve every identity against the bound corpus.
4. Verify corpus, source, time/quality hints, and count bounds.
5. Canonicalize exact membership.
6. Reuse an identical existing evidence item or append a new one.
7. Publish a new revision only if the expected revision still matches.
8. Return the resolved document and visible conflict if another writer won.

### 6.2 Create a finding or note

1. Require a non-empty exact evidence set.
2. Collect human title, epistemic kind, and rationale/note.
3. Redact and validate UTF-8 byte bounds.
4. Verify cited evidence/findings exist in the same investigation.
5. Capture a view recipe for a finding when requested.
6. Atomically save any reused/new evidence and the new item in one revision.
7. Treat a repeated identical action as idempotent.

### 6.3 Preview evidence

1. Load the newest readable investigation revision.
2. Verify its corpus link.
3. Resolve cited identities from the authoritative source under a hard cap.
4. Return each reference as verified, stale, or missing.
5. Display bounded current payload only in the transient preview.
6. Do not modify filters, lanes, selection, or scroll state.

### 6.4 Preview, apply, and restore a view recipe

1. Capture the current logical view as the potential restore point.
2. Ask the host to revalidate every reference in the saved recipe.
3. Present a human-readable diff and stale/missing counts.
4. Keep Apply disabled when required identities are not verified.
5. On explicit Apply, set filters and lanes, then resolve logical viewport
   anchors through the normal query path.
6. Preserve the prior recipe in a one-step Restore action.
7. Restore Find, highlights, selection, focus, and lane anchors as well as
   obvious filters.

### 6.5 Linked-chat proposals

Two proposal classes must not be conflated.

**Navigation proposal (currently shipped):**

- model emits a structured `log_nav` intent scoped to the linked corpus;
- host/UI validate corpus, sources, times, highlighted identities, and bounds;
- UI renders an action chip;
- nothing changes until the user activates it; and
- the prior view can be restored.

**Typed finding/report-section proposal (queue shipped; richer review remains
#646 design):**

- model or deterministic detector proposes a typed finding;
- proposal includes provenance, model/detector identity, cited exact evidence,
  confidence/rationale, and optional view recipe;
- status begins `proposed`, never `accepted`;
- user can preview evidence and view diff;
- user can accept, edit, dismiss, or request deeper analysis;
- every transition is append-only and auditable; and
- only accepted human-controlled material enters reports.

The confidence/rationale semantics, ranking, and deeper-analysis requests in
that list remain the #646 design method, not shipped behavior. The durable
queue and review verbs themselves ship, and the same contract now covers
**report-section proposals** ([`report.rs`](../../../crates/cd-core/src/investigations/report.rs)):
`propose_report_section` is SoftWrite-only, status begins `proposed`, identical
retries are idempotent, every mutation is pinned to the expected investigation
revision, provenance is host-authored and preserved through Accept, and only an
explicit human Accept, Edit-and-accept, or Dismiss-with-reason changes state.
Wrong-corpus, unknown-citation, over-bound, and stale-revision proposals fail
closed with machine-readable repair codes.

In the diagram below, the Proposed → Accepted and Proposed → Dismissed
transitions (with Previewed as the transient inspection step) are the shipped
queue behavior; Superseded and Resolved transitions remain design vocabulary
for #646.

```mermaid
stateDiagram-v2
%% title: Proposal review lifecycle (accept/dismiss shipped; supersede/resolve remain design)
    [*] --> Proposed: model or detector
    Proposed --> Previewed: user inspects evidence
    Previewed --> Accepted: explicit accept/edit
    Previewed --> Dismissed: explicit dismiss
    Proposed --> Superseded: newer proposal
    Accepted --> Resolved: human marks addressed
    Accepted --> Superseded: corrected finding
    Dismissed --> [*]
    Resolved --> [*]
```

### 6.6 Report/handoff projection

Report assembly ships as a pure, versioned projection over the resolved
document ([`report.rs`](../../../crates/cd-core/src/investigations/report.rs)
`assemble_investigation_report`, report schema v1) with deterministic Markdown
rendering. Assembly:

1. selects accepted findings and cited notes;
2. resolves current evidence status;
3. marks observations, inferences, hypotheses, and unresolved questions;
4. includes source identities and time-quality limitations;
5. excludes dismissed proposals by default (shipped behavior also excludes
   open proposals — only accepted state renders);
6. renders stale/missing evidence warnings;
7. retains links back to saved views (rendered as an explicit saved-view
   attached flag plus the durable recipe on the finding); and
8. carries the exact suppression snapshot and noise lens used to resolve
   finding policy status;
9. retains privacy-safe accepted-proposal provenance and human acceptance/edit
   truth for authored sections; and
10. exports a versioned projection without mutating the investigation record.

The rendered order is fixed: Incident scope & window, Executive summary,
Accepted findings, Evidence-backed timeline, Hypotheses & alternatives,
Unresolved questions, Next actions. Authorable kinds are `executive_summary`,
`unresolved_questions`, and `next_actions`, at most one durable section per
kind; an un-authored section renders an explicit *Not authored.* marker. The
timeline is identity-only, deterministically ordered, and bounded with an
explicit omitted count. Export is host-owned and confirmation-gated: Markdown
only, through the native save panel, with atomic no-clobber publication, a
bounded export size, and a secret-scrub fixed-point re-check that fails
closed. Ignored, replaced, closed, and unmount-time previews release their
opaque retained export artifacts instead of consuming the bounded host store.
The fuller section vocabulary, report patches, unsupported-claim
detection, HTML/PDF, and an evidence appendix remain #532.

## 7. Performance and bounds

Current ContextDesk bounds illustrate a defendable durable store:

| Dimension                            |              Bound | Behavior                   |
| ------------------------------------ | -----------------: | -------------------------- |
| Investigation documents/store        |                256 | Refuse additional document |
| Revisions/investigation              |              4,096 | Refuse overflow            |
| Evidence items                       |              1,024 | Refuse overflow            |
| Findings                             |              1,024 | Refuse overflow            |
| Notes                                |              2,048 | Refuse overflow            |
| Total exact event refs               |              8,192 | Refuse overflow            |
| Exact refs/evidence or bookmark item |                512 | Refuse overflow            |
| Corpus links/document                |                 16 | Refuse invalid cardinality |
| Title                                |    256 UTF-8 bytes | Redact then validate       |
| Finding rationale                    |  4,096 UTF-8 bytes | Redact then validate       |
| Note body                            | 16,384 UTF-8 bytes | Redact then validate       |
| Citations/item                       |                256 | Refuse overflow            |
| Report section body                  | 16,384 UTF-8 bytes | Redact then validate       |
| Report section citations (evidence + findings + notes) | 256 | Refuse overflow          |
| Proposed report sections/document    |                 64 | Refuse overflow            |
| Rendered report timeline entries     |                512 | Explicit omitted count     |
| Rendered report export               |            512 KiB | Refuse export              |
| Revision file                        |             16 MiB | Refuse read/write          |
| Lanes/view recipe                    |                1–4 | Refuse invalid recipe      |
| Filter values/view recipe            | 256 per collection | Refuse invalid recipe      |

Preview work is bounded by stored identity caps and source query limits. Listing
investigations should use summary projections and must not resolve every event
payload.

## 8. Failure and recovery

| Failure                           | Detection                     | User-visible state                                              | Recovery                                        | Guarantee                                  |
| --------------------------------- | ----------------------------- | --------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------ |
| Duplicate save/click              | Exact semantic comparison     | Existing item/result                                            | Continue                                        | No duplicate revision for identical action |
| Competing window write            | Expected revision mismatch    | Visible conflict                                                | Reload latest and retry user intent             | No silent overwrite                        |
| Crash during publication          | No-clobber revision protocol  | Latest prior revision loads                                     | Retry                                           | Prior state readable                       |
| Missing event                     | Authoritative re-resolution   | Missing badge; Apply blocked                                    | Reimport/locate replacement explicitly          | No guessed rebinding                       |
| Changed source/time hint          | Identity comparison           | Stale badge; Apply blocked                                      | Review and save corrected evidence              | Original reference retained                |
| Future schema                     | Version validation            | Unsupported-version error                                       | Upgrade software/export with compatible version | Fail closed                                |
| Corrupt newest revision           | Validation/read failure       | Controlled error or prior readable revision according to policy | Restore from prior revision                     | No partial parse as truth                  |
| Chat deleted/switched             | Separate durable store        | Investigation remains                                           | Reopen from corpus                              | Chat lifecycle does not own evidence       |
| View application partly loads     | Normal query errors           | Visible Apply failure                                           | Restore captured prior view                     | Prior logical state retained               |
| Model proposes unsupported action | Schema/eligibility validation | Proposal unavailable/invalid                                    | Rephrase or use manual workflow                 | No hidden mutation                         |
| Redaction empties human text      | Post-redaction validation     | Save error                                                      | Rewrite without secret                          | Secret not persisted                       |
| Stale/missing citation at report assembly | Authoritative re-resolution during assembly | Explicit stale/missing markers stay in the rendered report | Review evidence; save corrected identities explicitly | Report never presents an unverified reference as current |
| Dismissed or open proposal at report assembly | Accepted-state selection | Absent from report; queue history remains inspectable | Accept explicitly to include | Only accepted human-controlled material renders |
| Report export boundary failure    | Host re-checks bounds and scrub at save | Visible export error; no partial file | Reduce content or retry | Atomic no-clobber publication; renderer never picks the destination |

## 9. Observability and auditability

Record:

- investigation, revision, item, corpus, and evidence identities;
- human/model/detector provenance;
- mutation type, expected revision, and result;
- duplicate/idempotent reuse;
- preview status counts (verified/stale/missing);
- view diff and explicit Apply/Restore action;
- cancellation/failure without payload leakage;
- proposal lifecycle transitions (propose, accept, edit-and-accept, dismiss);
  and
- report projection schema version and source revision at assembly and export.

Avoid logging event payloads, secret-bearing human text before redaction,
absolute source paths, or private provider/model inventories.

## 10. Security and privacy

- Persist only source identities and redacted human text.
- Resolve payload transiently through the normal authorized source path.
- Keep durable investigation storage outside disposable corpus caches.
- Do not include evaluator truth in evidence, findings, notes, chat, or reports.
- Treat model-generated proposals as untrusted content.
- Use host-originated permission decisions for any write beyond local
  investigation metadata.
- Validate UUIDs, relative source identities, schema versions, directory entry
  counts, file sizes, and citations.
- Export/package investigation material only through a separately reviewed
  egress and compatibility contract.
- Retention and purge must account for append-only revisions; “delete latest”
  is not sufficient privacy deletion.

## 11. UX and human factors

The investigation surface should keep log evidence central:

- use one compact rail mode control for Investigation and Chat;
- reveal Ask, Save evidence, Create finding, and Create note contextually after
  selection;
- keep drafts and chat state mounted when switching rail modes;
- show epistemic kind and lifecycle without color-only meaning;
- make Preview visibly non-mutating;
- show a concise view diff before Apply;
- place Restore prior view near the changed evidence surface;
- label missing/stale evidence in plain language;
- make duplicate actions idempotent and provide feedback;
- support keyboard shortcuts without hijacking text input;
- restore focus after dialogs/drawers;
- collapse rails to maximize evidence width; and
- preserve state across responsive layout changes.

Power users need fast movement between Find, Filter, timeline, lanes,
bookmarks, evidence, findings, notes, and chat. The information architecture
should use contextual controls and saved state rather than an always-visible
wall of enterprise tabs.

## 12. Test recipe

| Layer                | Required proof                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Contract/unit        | Exact set canonicalization; no range widening; schema/version bounds; human provenance; view recipe validation; UTF-8 byte caps      |
| Store integration    | Append-only revisions; expected-revision conflict; failed publication preserves prior; identical retry idempotent; restart/reopen    |
| Evidence integration | Verified/stale/missing references; source/time hint mismatch; bounded payload preview; legacy bookmark projection without rewrite    |
| View logic           | Capture all lanes including hidden, Find/highlights, selection/focus/anchors; diff; explicit Apply; exact Restore                    |
| Component UI         | Contextual selection strip; dialogs; Escape/focus; rail mode preservation; duplicate prevention; stale Apply blocked; errors visible |
| Linked chat          | `log_nav` wrong-corpus/oversize/malformed rejected; valid proposal waits for click; ordinary chat cannot act on corpus               |
| Packaged/native      | 25k and 100k corpora; restart; chat deletion; rail collapse; narrow/normal/wide; themes; long labels; competing windows              |
| Proposals/report     | Proved in [`report.rs`](../../../crates/cd-core/src/investigations/report.rs) tests: `report_mutations_fail_closed_on_stale_revision`, `propose_report_section_idempotent_retry_returns_existing_and_conflicts_on_change`, `report_citations_must_exist_fail_closed`, `propose_report_section_wrong_corpus_fails_closed`, `dismissed_report_proposal_cannot_be_accepted_and_never_assembles`, `assemble_and_render_never_mutate_store`, `report_render_deterministic_and_marks_verified_missing_stale`, `legacy_v5_document_loads_and_assembles_with_not_authored_markers`, `future_schema_document_fails_closed`, `report_current_policy_always_matches_the_resolution_snapshot`, `accepting_a_replacement_proposal_supersedes_the_prior_accepted_origin`, `manual_set_supersedes_the_prior_accepted_origin`, `accept_edited_marker_is_derived_from_actual_body_difference`, `stored_accepted_proposal_must_link_back_to_its_section`, `mixed_quality_time_is_never_rendered_as_calendar_time`; host authority pinned in [`lib.rs`](../../../desktop/src-tauri/src/lib.rs) `investigation_report_authority_source_contract` (no renderer propose command, no second policy capture, no second-assembly export) |

Use deterministic source events and known stale-reference mutations. Native
proof matters because focus, multi-window state, file persistence, and
responsive rails are not fully represented by DOM tests.

## 13. ContextDesk anchors

- [`investigations.rs`](../../../crates/cd-core/src/investigations/mod.rs):
  versioned documents, bounds, exact evidence, findings, notes, view recipes,
  revision publication, preview and revalidation.
- [`report.rs`](../../../crates/cd-core/src/investigations/report.rs):
  authored/proposed report sections, the versioned accepted-state report
  projection, deterministic Markdown rendering, and the SoftWrite
  `propose_report_section` tool surface.
- [`proposed.rs`](../../../crates/cd-core/src/investigations/proposed.rs):
  durable proposed findings and the shared proposal lifecycle, provenance,
  and idempotency primitives.
- [`bookmarks.rs`](../../../crates/cd-core/src/log_analysis/bookmarks.rs):
  bookmark identity and sidecar compatibility.
- [`view_context.rs`](../../../crates/cd-core/src/log_analysis/view_context.rs):
  bounded Explorer context and `log_nav` intent.
- [`LogExplorer.tsx`](../../../desktop/src/components/logExplorer/LogExplorer.tsx):
  selection actions, state capture, Apply/Restore orchestration.
- [`EvidencePanel.tsx`](../../../desktop/src/components/logExplorer/EvidencePanel.tsx):
  Investigation rail, preview, edit, and view diff.
- [`CreateInvestigationItemDialog.tsx`](../../../desktop/src/components/logExplorer/CreateInvestigationItemDialog.tsx):
  human finding/note editor.
- [`SaveEvidenceDialog.tsx`](../../../desktop/src/components/logExplorer/SaveEvidenceDialog.tsx):
  exact evidence save explanation.
- [`investigationView.ts`](../../../desktop/src/lib/logExplorer/investigationView.ts):
  logical view capture/diff/application transforms.
- [`logNav.ts`](../../../desktop/src/lib/logExplorer/logNav.ts): structured
  linked-chat navigation proposal validation.
- [`desktop/src-tauri/src/lib.rs`](../../../desktop/src-tauri/src/lib.rs):
  trusted host commands and durable store root.
- Canonical contract: [Log Explorer durable evidence](../LOG_EXPLORER.md).

## 14. Shipped / partial / planned matrix

| Slice                          | Status                                             | What is true now                                                      | What is not claimed                                                |
| ------------------------------ | -------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Bookmarks                      | **Shipped**                                        | Exact payload-free evidence and legacy ranges                         | Package-v1 export or full investigation UI                         |
| Manual evidence/findings/notes | **Partial acceptance; production anchors on main** | Durable human workflow exists                                         | #656 complete packaged matrix                                      |
| View recipes                   | **Partial**                                        | Production path for Preview, explicit Apply, and Restore is on `main` | Complete #656 packaged acceptance; no pixel-perfect geometry claim |
| Chat navigation proposals      | **Shipped**                                        | Bounded user-activated `log_nav`                                      | Automatic navigation or accepted finding                           |
| Model/detector proposals       | **Partial**                                        | Durable SoftWrite queue with host-authored provenance and explicit Accept / Edit-and-accept / Dismiss-with-reason for findings and report sections | Ranking, confidence semantics, supersede/resolve surfacing, deeper-analysis requests (#646) |
| Finding walkthrough            | **Planned**                                        | Individual items can be opened                                        | Guided ranked sequence                                             |
| Report assembly/export         | **Partial**                                        | Versioned accepted-state projection, deterministic Markdown, confirmation-gated bounded export | Fuller #532 vocabulary, report patches/undo, unsupported-claim detection, HTML/PDF, evidence appendix |
| Multi-corpus investigation     | **Planned/non-goal for current slice**             | Document schema permits bounded links                                 | Complete multi-corpus UI/semantics                                 |
| Evidence label search | **Shipped** through #1246 | Investigation First and Keystone filter readable investigations by one current, visible label. Clearing the label restores ordinary paging. | No saved or shareable label query, fuzzy matching, new access grant or portable label round-trip. Goal 11 receipt pending (#1223). |
| War Room archive / restore     | **Shipped**                                        | Archiving is a confirmed, explained act separate from the ordinary status control; `POST /api/cases/:id/lifecycle` locks and reloads the case, status history, and legal hold, compares the caller's parsed preview state, re-evaluates the action, and writes only the server-derived target in the same case/timeline/audit transaction. Changed preview state returns the versioned `lifecycle_changed` 409 with the current parsed lifecycle and no action writes; action refusal is also a bounded, versioned 409 carrying investigation identity and action; the generic status route rejects archive and restore with a bounded 400 command pointer. Legal hold refuses archive fail-closed and never refuses restore; restore returns to the most recent recorded working status, falling back to `open` and never to `resolved`. Archived investigations leave the working list with the withheld count reported beside the control that reveals them | No delete path of any kind, and none implied — deletion is answered, not offered. No retention-policy expiry, no bulk archive, no scheduled archival, and no archive-driven storage reclamation. `retentionClass` remains recorded and unused |
| Operations Queue named-row self-action | **Partial** | Merged Operations Queue self-coordination slice on `main`: `claim_self` / `release_self` reuse `POST /api/cases/:id/coordination` and `investigation:write` through `applyNamedCoordinationSelf` as a separate write seam from the read-only queue query; Investigation First active-case coordination stays on that same route | Hosted e2e acceptance is not claimed until PR #1152 is accepted or closed. No queue-side writer or operations write endpoint, no GET-per-row coordination, no active-case retargeting, no privileged participant assignment/release from queue rows |
| Operations Queue named-row privileged assign/release | **Accepted design** | `assign_participant` / `release_participant` reuse `POST /api/cases/:id/coordination` and `investigation:coordinate`; membership is `CaseV1.participants` on the joined queue row, with server-time eligibility in `CaseService.coordinateInvestigation` | No public named-row privileged Runtime command exists; this freeze is a docs prerequisite rather than inventing that command name. No Operations privileged write UI, queue-side writer, operations write endpoint, GET-per-row coordination, active-case retargeting, people-search API, or automatic membership. This docs change ships no privileged queue controls and does not authorize code until these docs are merged and a separate bounded implementation packet is issued |

## 15. Reimplementation notes

The storage format, desktop framework, and source database can change.
Preserve:

- stable exact references;
- human/model provenance;
- append-only versioned publication;
- optimistic concurrency;
- payload-free durable state;
- non-mutating preview;
- explicit Apply;
- exact logical Restore; and
- visible stale/missing states.

Build manual investigation first. It provides value without a model and creates
the contracts a future proposal system must obey. Adding model proposals before
human evidence identity and lifecycle state are reliable produces persuasive
but unauditable notes.

Freeze whether “delete” means archive, tombstone, purge, or retention-policy
removal across append-only revisions. Freeze view recipe units and identity
before persisting them.

For the War Room investigation this is now frozen: “delete” means **archive**,
and nothing else exists. Contribution *content* can be tombstoned; an
investigation cannot be removed. The distinction is enforced rather than
documented — `investigation-lifecycle.ts` exposes no delete verb, and
`describeDeleteRequest` returns the honest answer so a caller asking to delete
is told what the workspace offers instead of meeting an unexplained failure.
Reimplementations that add a purge should expect to revisit legal hold,
audit retention, and the portable archive together; none of the three assumes
an investigation can stop existing.

## 15a. Uncertain S3 evidence uploads — unmerged Goal 05

Draft [#1184](https://github.com/chriscase/ContextDesk/pull/1184) adds an explicit
review step in Investigation First and Beacon. Runtime identifies successful
inventory reads by generation; presentations freeze one File plus metadata,
block direct/automatic replay and retain the same scope's intent through read
failure. Retry is an explicit action after review. Local finish is not server
rollback. Identity/authority/case/access/lifecycle changes release intent and
fence obsolete callbacks, including A-to-B-to-A scope reuse.

The byte store uses one canonical-copy attempt below the installed SDK retry
middleware, preserves unresolved journals and protects subsequently referenced
content. Metadata remains database-authoritative; object presence or a filename
match is not a committed artifact. The
[receipt](../../goals/S3_EVIDENCE_RECONCILIATION_RECEIPT.md) separates provider
doubles, actual SDK-handler tests, durable SQLite/object reopen, HTTP-injected
browser proof and the joined synthetic application journey. No live AWS fault,
global metadata exactly-once, durable browser intent or new retention policy is
claimed. Accepted discovery and Activity Center work remains shipped; this
unmerged recovery goal does not reopen it.

## 16. Open residuals

- #656: complete native proof across corpus sizes, restart, stale references,
  themes, responsive layouts, duplicate prevention, and accessibility. Native
  packaged acceptance of the report surface (themes, narrow/normal/wide,
  restart) belongs to the same discipline and remains open.
- #646: proposal ranking, confidence semantics, supporting/contradicting
  evidence links, supersede/resolve lifecycle surfacing, deeper-analysis
  requests, and walkthrough. The durable propose/accept/dismiss queue itself
  ships for findings and report sections.
- #532: the fuller report section vocabulary (impact, causal timeline, primary
  cause, contributing factors, remediation, and related kinds), reviewable
  report patches with an undo trail, unsupported-claim detection, HTML/PDF
  export, an evidence appendix with bounded payload excerpts, and multi-corpus
  report UI.
- #826 batch B4: `EngineClient` adapters for the investigation/report wire
  contracts. The versioned wire types and the host-delegation seam ship; the
  client adapters do not.
- Bookmark and investigation package/export compatibility needs a dedicated
  design before being added to corpus package v1.
- Append-only privacy purge and retention need explicit treatment.
- Multi-device synchronization/conflict policy is not part of the current local
  investigation store.

## Ordinary chat trash settlement

The ordinary sidebar removes a conversation only after the host acknowledges
that exact session as trashed. Failed or unconfirmed mutations retain the local
conversation and show one error; Archive refresh is needed to reconcile an
uncertain host outcome. Repeated requests for the same session coalesce while
confirmation or mutation is pending. Successful retirement chooses the first
open sibling (or a new empty chat) only if the retired session is still selected;
a newer selection is preserved across the asynchronous operation.

Synthetic hook tests cover failure, missing acknowledgement, cancellation,
repeated requests, late settlement, sibling selection, and the last-chat fallback.
Archive/reopen remain separate existing flows. This does not implement the
linked Log Explorer rail's outstanding recoverable-trash lifecycle (#680), nor
claim packaged native acceptance.

UI-only unsaved chats have no recoverable host record. Move to Trash leaves
them and their drafts intact and explains that they are not saved; it does not
promise Archive recovery or silently discard draft text.
