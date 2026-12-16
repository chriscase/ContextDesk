# ContextDesk Goal 11 — Cross-investigation label search and facets

**Decision status — Selected.** The owner selected deferred successor 1 on
2026-12-06 and approved the W0 gate on 2026-12-16. Delivery is tracked in epic
[#1210](https://github.com/chriscase/ContextDesk/issues/1210). [Living backlog, queue and ranking rules](../design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md#L160-L199)

## Outcome and limits

An investigator can open Investigations, type an exact evidence label or select
one from a facet, and find investigations with that label currently applied to
visible evidence. Each result is one investigation. The facet shows how many
readable investigations have each label across the whole matching collection,
including later pages. The investigator can combine the label with existing
filters, clear it, continue paging, and open an authorized investigation to
inspect its evidence. [Discovery filters](../../collab/contracts/src/investigation-collection-browser.ts#L45-L116) · [Current labels](../../collab/contracts/src/evidence-labels.ts#L45-L57)

## Pinned starting point and shipped foundations

- Repository `chriscase/ContextDesk`. Verified `main`
  `9eb5c68d999f87de94a9e5afd04c432d962e3f5c`, tree
  `296b169e636c216a8c9018827f3da1c46b49dd2d`. Source citations below refer to
  that tree. [Base commit](https://github.com/chriscase/ContextDesk/commit/9eb5c68d999f87de94a9e5afd04c432d962e3f5c)
- #1181, merged as `9196a1a73da93af06c4b4d9a14c7f47150a9e651`, queries
  recorded investigation text, status, entity, software impact, contributor,
  and recorded date with archive controls. The new predicate joins each
  investigation to its **current, visible evidence labels**. Keep exact label
  input separate from the existing case-folded text search. [Shipped filter predicates](../../collab/server/src/modules/cases/collection-query.ts#L188-L264) · [Text matching](../../collab/contracts/src/investigation-collection-browser.ts#L24-L35)
- #1194, merged as `3274096dea4233a9577f2f150c3ddc0406223af7`, groups current
  visible labels on loaded files inside one already-open investigation in
  Investigation First and Keystone. Preserve that workflow for inspecting
  evidence after opening a search result. [Local browser](../../collab/web/src/investigations/strategies/shared/EvidenceLabelBrowser.tsx#L5-L45) · [Investigation First mount](../../collab/web/src/investigations/strategies/investigation-first/InvestigationFirstStrategy.tsx#L549-L552) · [Keystone mount](../../collab/web/src/investigations/strategies/keystone/KeystoneStrategy.tsx#L558-L562)
- Depend on Goal 10's canonical projection (#1189,
  `b54844cb9e5a6e80bcde806e10ddcaf0d79fc2b6`) and Activity Center's
  scope-safety precedent (#1183, `c5de75d1e40a3de8ddfceda2ce3d216a5e19644d`).
  These are shipped dependencies. Exact-base CI and protected-work overlap
  at implementation intake are **Unverified**. Recheck both if selected.
  [Goal 10 contract](10-STRUCTURED-EVIDENCE-LABELS.md#L73-L111) · [Activity Center receipt](ACTIVITY_CENTER_SCOPE_SAFETY_RECEIPT.md) · [Backlog delivery loop](../design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md#L21-L35)

## Read-first source map and authority

| Owner | Verified source and proposed boundary |
| --- | --- |
| Server route and query | The collection route checks `investigation:read`, the case service derives readable cases, and the collection query applies filters, facets and paging. Put the new read under the same case authority and query layer. [routes.ts](../../collab/server/src/modules/cases/routes.ts#L795-L831) · [service.ts](../../collab/server/src/modules/cases/service.ts#L813-L835) · [collection-query.ts](../../collab/server/src/modules/cases/collection-query.ts#L373-L443) |
| Server data and privacy | Read the existing `artifact_annotations.label_event` history with case and artifact binding. Gate it with the current artifact and annotation visibility rules before projection. Keep cursor purpose, validation, and scope binding server-side. [Annotation table](../../collab/server/src/db/migrations/025_artifact_annotations.up.sql#L1-L19) · [Label events](../../collab/server/src/db/migrations/033_evidence_label_events.up.sql#L1-L22) · [Case service visibility](../../collab/server/src/modules/cases/service.ts#L1725-L1741) · [collection-cursor.ts](../../collab/server/src/modules/cases/collection-cursor.ts#L1-L24) |
| Browser-safe contracts | Use `parseEvidenceLabel` and `projectEvidenceLabels` as the semantic source. The strict `InvestigationCollectionQueryV1` and `InvestigationCollectionPageV1` are the compatibility baseline for an opt-in versioned label query and page. The browser only validates the cursor envelope. [evidence-labels.ts](../../collab/contracts/src/evidence-labels.ts#L21-L57) · [investigation-collection-browser.ts](../../collab/contracts/src/investigation-collection-browser.ts#L319-L402) |
| Web Runtime and strategies | Runtime owns protected transport and publication. Extend the existing collection adapter and shared filter control for Investigation First and Keystone collection views. The shell owns navigation. Strategies consume the public Runtime seam, and the local evidence browser stays in the evidence workspace. [Runtime exports](../../collab/web/src/investigations/runtime/public.ts#L1-L8) · [Gateway](../../collab/web/src/investigations/runtime/gateway.ts#L1913-L1968) · [Adapter](../../collab/web/src/investigations/strategies/collection-query.ts#L87-L119) · [Shared filters](../../collab/web/src/investigations/strategies/CollectionDiscoveryFilters.tsx#L24-L74) · [Shell navigation](../../collab/web/src/App.tsx#L1268-L1283) · [Evidence workspace](../../collab/web/src/investigations/strategies/shared/EvidenceAnnotationWorkspace.tsx#L339-L350) |
| Activity Center precedent | Follow the authenticated list, authorized row set, server-side cursor validation, reauthorization before opening, and first-render concealment patterns. Overview keeps its existing shell-owned activity gateway. [Activity routes](../../collab/server/src/modules/activity/routes.ts#L41-L55) · [Activity service](../../collab/server/src/modules/activity/service.ts#L180-L258) · [Overview gateway](../../collab/web/src/overview/gateway.ts#L78-L109) · [Scope controller](../../collab/web/src/overview/use-activity-center.ts#L172-L259) |

## Acceptance contract

### CLS-01 — Exact match and investigation counts

Offer one active label at a time. Trim operator input at the control and validate
the exact wire text with Goal 10's parser. Each label facet bucket counts
distinct investigations under the other active filters and archive admission,
before the selected label and page limit are applied. Repeated labels across
files or visible privacy lanes in one investigation contribute one count. Keep
case variants separate. Return at most the existing collection facet cap
(32) in deterministic exact-text order, and accept direct lookup for a valid
label outside the displayed buckets. Indicate when the visible bucket list is
capped. Keep existing filter and count semantics
for ordinary discovery. [Canonical parser and lane projection](../../collab/contracts/src/evidence-labels.ts#L5-L57) · [Collection limits](../../collab/contracts/src/investigation-collection-browser.ts#L54-L63) · [Existing filter and facet assembly](../../collab/server/src/modules/cases/collection-query.ts#L246-L370)

### CLS-02 — Visibility before inference

Resolve the current session and require `investigation:read` before reading
label data. Derive the readable case set server-side from current membership or
existing admin scope. Require a matching artifact in that case. Exclude
`owner_only` artifact and annotation lanes unless the session independently has
`evidence:private:read`. Filter before applying add/remove history and preserve
its independent privacy lanes through projection. Use one consistent authorized
read per response so revocation or a concurrent label edit cannot mix rows
from one view with counts from another. Build rows, label choices,
counts, empty states, and cursor eligibility from that same authorized view.
An unreadable investigation, a hidden-only label and an absent label must
contribute the same observable result. Excluded archives cannot generate a
label-specific hidden-archive count. Reauthorize a selected case through the
existing case read and allow the shell's canonical open only on a bound,
current-scope success. [Goal 10 privacy](10-STRUCTURED-EVIDENCE-LABELS.md#L187-L205) · [Case route and service](../../collab/server/src/modules/cases/routes.ts#L887-L897) · [Annotation authorization](../../collab/server/src/modules/cases/routes.ts#L1786-L1796) · [Service visibility](../../collab/server/src/modules/cases/service.ts#L983-L988) · [Projection input](../../collab/server/src/modules/cases/service.ts#L1725-L1741) · [Activity open precedent](../../collab/server/src/modules/activity/service.ts#L265-L294)

### CLS-03 — Bounded, authorized continuation

Keep collection order by recorded `createdAt` descending, then case ID
ascending. Use the collection limits of 50 by default and 100 maximum, and
mint an opaque continuation only when more authorized matches follow. Bind
the server-authenticated token to its query purpose, actor, current read
authority (including private-read and readable-case scope), every normalized
filter including the exact label, page size, and the last case's sort key. Keep the query fingerprint keyed
server-side. Reauthorize each page. Reject malformed tokens and treat scope, filter or
anchor mismatch as stale. A rejected continuation discards old label rows,
facets and cursor, then restarts at page one once for the still-current query.
Deduplicate appended pages by case ID. Reads are live across requests. The
receipt should demonstrate complete traversal on a stable fixture and truthful
restart on changes. [Collection ordering and anchors](../../collab/server/src/modules/cases/collection-query.ts#L267-L276) · [Cursor mint and validation](../../collab/server/src/modules/cases/collection-cursor.ts#L33-L122) · [Activity page semantics](../../collab/server/src/modules/activity/service.ts#L180-L252) · [Client restart and deduplication](../../collab/web/src/overview/use-activity-center.ts#L172-L214)

### CLS-04 — Scoped presentation and private transport

Propose an explicit opt-in label control in the two collection presentations.
Use a protected read-only request with a JSON body for label search and facet
reads, with a no-store response. Keep the existing GET contract for ordinary
discovery. Keep label input, facets and cursors in the mounted read scope.
Exclude label text and label-derived keys from URLs, saved views, browser
storage, logs and telemetry. On identity, authority, enabled/read, or query
change, conceal the previous rows, labels, counts, cursor, errors and actions
before passive effects. Abort requests and fence late results and retained
handlers, including A→B→A. A denied or disabled scope sends zero label requests.
Distinguish loading, no visible matches, denied, invalid input, malformed
response and transport failure. Drop label results on a failed refresh and
offer retry for the current scope. [Shareable location boundary](../../collab/web/src/app-location.ts#L74-L100) · [Existing GET gateway](../../collab/web/src/investigations/runtime/gateway.ts#L1913-L1936) · [First-render precedent](04-ACTIVITY-CENTER-SCOPE-SAFETY.md#L140-L164) · [Mounted proof pattern](../../collab/web/src/overview/use-activity-center.test.tsx#L207-L269)

## Risks and non-goals

- Broad reads can multiply work with case count and history depth. Use
  authorized, batched metadata reads, with no per-case browser fan-out or
  evidence-byte reads. Measure query cost on a seeded wide collection with both
  common and rare labels. Compare the new projection with Goal 10 on both
  backends, including non-ASCII and case variants. If the bounded read cannot
  compute complete facets, report unavailable and bring the cost evidence back
  for review. [Existing collection read](../../collab/server/src/modules/cases/service.ts#L818-L835) · [History bound and projection](../../collab/contracts/src/evidence-labels.ts#L5-L57)
- Privacy leakage can occur through counts, archived hints, stale pages, or
  cursor and error behavior. Check paired fixtures that differ only in hidden
  labels. Derive eligibility and cursor validity solely from the caller's
  authorized view, and keep raw label strings and hidden identities out of
  cursor payloads and diagnostics. [Goal 10 privacy](10-STRUCTURED-EVIDENCE-LABELS.md#L187-L205) · [Activity scope proof](../../collab/web/src/overview/use-activity-center.test.tsx#L207-L269)
- Exclude AI labels, fuzzy matching, aliases, case folding, and popularity
  ranking. Exclude a second label truth, persistent label index or cache,
  evidence and label edits, new grants, public or saved label searches, and
  portable label round-trip. Keep the existing exact portable refusal. War
  Room, Beacon, Overview and desktop receive no new label controls in this
  slice. [Goal 10 contract and search boundary](10-STRUCTURED-EVIDENCE-LABELS.md#L73-L111) · [Portable refusal](../../collab/server/src/modules/portable-investigations/service.ts#L725-L727) · [Deferred portable successor](../design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md#L160-L170)

## Qualification and receipt

These are required results for a future implementation receipt. **Unverified**
until run on the selected implementation.

| Evidence | Required result and existing proof anchor |
| --- | --- |
| Contract and backend | Prove invalid/unsafe input rejection, exact case-sensitive equality and lane projection, remove/re-add, deduplication across artifacts, complete bounded facets beyond page one, archive admission, and parity against Goal 10 on real local SQLite and disposable PostgreSQL. Record data size, rows read and query timing for broad and selective fixtures. [Label contract tests](../../collab/contracts/src/evidence-labels.test.ts#L7-L17) · [Backend label fixture](../../collab/server/src/modules/cases/evidence-labels.test.ts#L18-L43) · [Collection parser tests](../../collab/contracts/src/investigation-collection-browser.test.ts#L223-L260) |
| Joined HTTP authorization and paging | Use synthetic member, nonmember, admin, no-read, and private-reader sessions. Prove no read for denied sessions, hidden-only changes leave public rows/counts/cursor behavior unchanged, and membership/private-read revocation blocks old continuation and open. Exercise tied recording timestamps, malformed or wrong-purpose tokens, and scope/filter changes. Verify no-store response headers and absence of label text from URLs and logs. [Collection HTTP tests](../../collab/server/src/modules/cases/collection-query.http.test.ts#L356-L402) · [Membership and paging tests](../../collab/server/src/modules/cases/collection-query.http.test.ts#L466-L542) · [Private history tests](../../collab/server/src/modules/cases/evidence-labels.test.ts#L88-L102) |
| Mounted UI and browser | Verify concealment before passive cleanup, canceled and retained callbacks, denied-to-allowed and A→B→A, and one restart without mixing pages. Run a real built-server Chromium journey through Investigation First and Keystone with a synthetic multi-case fixture, exact variants, an archived case, and a second account. Select, type, clear, page, open, and inspect the existing local browser. Re-run the discovery, Activity Center, and structured-label browser regressions. [Mounted controller pattern](../../collab/web/src/overview/use-activity-center.test.tsx#L207-L269) · [Discovery spec](../../collab/e2e/specs/37-trusted-investigation-discovery.spec.ts#L155) · [Activity spec](../../collab/e2e/specs/38-activity-center-scope-safety.spec.ts#L139) · [Structured-label spec](../../collab/e2e/specs/44-structured-evidence-labels.spec.ts#L64) |
| Hands-on | Use the same synthetic fixture in the built browser app. Record an operator click path and screenshots for both presentations. Check keyboard access and focus, narrow reflow, forced colors and reduced motion. Switch from a private reader to a reader without that grant, and confirm the old label, count and open action disappear. Confirm existing filters, evidence selection, and label history still behave as shipped. [Discovery accessibility checks](../../collab/e2e/specs/37-trusted-investigation-discovery.spec.ts#L337) · [Workspace browsing/selection test](../../collab/web/src/investigations/strategies/shared/EvidenceLabelWorkspace.test.tsx#L91) · [Close proof](../CLOSE_PROOF.md#L21-L34) |

Use synthetic data and local services with tests runnable offline and without
real API keys. Run focused suites, then one applicable full collab pass
(typecheck, lint, tests, build and browser qualification). Ask an independent
reviewer to try to refute authorization-before-aggregation and first-render
fencing. Demonstrate both protections with behavioral tests that fail when
those gates are removed. In the receipt, record base, tested and published
commit/tree, exact files, acceptance ledger, commands and output, fixture and
screenshots, reviewer verdict, hosted run and checkout identities, and
failures/skips/residuals. Keep hands-on observations distinct from automation
and report environment skips as unverified. [Collab CI](../../.github/workflows/collab.yml#L44-L167) · [Hosted qualification](../../.github/workflows/collab-qualify.yml#L93-L108) · [Backlog review loop](../design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md#L21-L35) · [Proof rules](../CLOSE_PROOF.md#L21-L57)

## Work order, publication and successor

1. After owner selection, re-fetch `main`, record its exact commit and tree,
   and check overlapping protected work. Reconfirm contract, authority, and
   query scope on that base before opening an owned integration branch.
   [Delivery loop](../design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md#L21-L35) · [Integration workflow](../AGENT_WORKFLOW.md#L14-L26)
2. Freeze the versioned browser-safe contract and case/privacy semantics,
   then prove the server query and cursor against both backends. Connect the
   Runtime and strategy controls after those tests establish the read boundary.
   [Case query authority](../../collab/server/src/modules/cases/service.ts#L818-L835) · [Public Runtime boundary](../../collab/web/src/investigations/runtime/public.ts#L1-L8)
3. Qualify the joined workflow and publish the implementation and receipt in
   one draft PR for protected integration. Update the relevant Help, Proven
   Methods chapter/status matrix, and backlog in that implementation batch.
   Verify shipped behavior at the eventual merged SHA before recording
   completion. [Workflow and handbook requirements](../AGENT_WORKFLOW.md#L80-L91) · [Investigation handbook](../design/proven-methods/INVESTIGATION_LOOP.md#L95-L132) · [Issue honesty](../ISSUE_HONESTY.md#L7-L19)
4. The next queued candidate is **Portable label round-trip**. Consider it in a
   separate decision after reconciling the backlog against the resulting
   `main`. It needs a versioned portable contract and privacy-preserving
   export, dry-run and apply proof. [Next queue item and ranking rules](../design/WAR_ROOM_CONTINUOUS_DELIVERY_BACKLOG.md#L168-L199) · [Goal 10 archive boundary](10-STRUCTURED-EVIDENCE-LABELS.md#L201-L205)
