# ContextDesk mobile app screens and navigation

**M2 · 33 proposed Storybook routes · 10 for connection and account, 12 for workspace, 11 for activity and settings**

The first useful trip through the app is short. Join Engineering, find a passage, ask about it and check the citation. Keep the destination visible as the person moves from reading to a decision. [SCOPE.md](SCOPE.md) defines the permissions, connection steps and [server prerequisites](SCOPE.md#5-server-prerequisites). This inventory reserves names for later mock-ups. It registers no screens.

[Navigation](#1-navigation-model) · [Flows](#2-flow-map) · [Inventory](#3-screen-inventory) · [Batches and coverage](#4-batches-and-coverage) · [Gallery](#5-gallery-chapter)

## 1. Navigation model

Use a bottom tab bar with five destinations in this order after a workspace is selected. Keep the [companion’s five tabs](../../src/Mobile.tsx#L62-L76) intact in its own chapter. Home and Ask retain their jobs. Search gets the space used by Agents because finding evidence works even when generation is unavailable. Activity broadens Inbox to include watcher outcomes and receipts. Moving Spaces to the header frees More for less frequent work.

| Tab | Root | What belongs here |
| --- | --- | --- |
| Home | `app-home` | Resume recent work, check freshness and reach the next useful task without starting a model. |
| Search | `app-search` | Find a keyword, compare permitted indexes and read a passage before deciding what to ask. |
| Ask | `app-ask` | Ask in one workspace, verify numbered citations or reopen a thread from History. |
| Activity | `app-activity` | Read events, inspect a watcher or a frozen incident, and resolve eligible requests. Badge only the active workspace. |
| More | `app-more` | Find Memory, Sources, Skills, Sync and Access under Workspace. Put Accounts, Devices, Server status, Notifications and Settings below them. |

**Switch workspace.** The signed-in header shows the active workspace plus the server and account. Its workspace control opens `app-spaces` with the current choice checked. Show each effective role from `GET /v1/sync/membership` intersected with the device grant. Ask for a choice when several qualify. With none, offer Refresh, Switch server and Sign out. The hosted Personal space on `https://home.test` is read-only here. Device-only notes never enter this picker.

**Switch server or account.** Use **Switch server** in that picker or **More → Servers and accounts**. In `app-accounts`, choose a verified connection, recheck it and select a workspace. Add server opens a separate attempt. Cancelling leaves the old connection intact. Committing a switch closes sheets and streams, cancels pending work, drops visible drafts, results, navigation history and badges, and starts at Home. Ignore late success and failure responses from the previous selection. Keep other connections signed in independently.

**Back and return.** Each tab has its own stack in the active workspace. Reselect its tab to return to the root. A sheet keeps the invoking tab selected. Close, Back, Escape or the backdrop dismisses the sheet and restores focus to the trigger. Back from a detail restores its list, filters and scroll position. A direct detail entry without history returns to its owning tab root. In setup, Back returns one step and clears any unconfirmed exchange. Cancel never confirms an action. Recheck access before restoring any stack.

### Notification and restored-route checks

Follow the [handset scope contract](../../specs/mobile.md) and [connection plan](SCOPE.md#3-connection-and-sign-in). A notification carries generic copy and an opaque reference. Storybook hashes select a study only. Never place content, an invitation or credentials in a link.

1. **Cover the previous view.** Start locked or loading with no private title, count, thumbnail or cached detail. Unlock locally. Resolve the reference against the bound ContextDesk origin, installation and account. An unknown or changed installation requires independent verification.
2. **Confirm the destination.** Offer a deliberate switch for a different known server or workspace. Check compatibility, the device grant’s revision, expiry, revocation and permitted methods, then refresh membership and role. Clear the old view on a switch. Never fall through to an identically named space or record on another host.
3. **Resolve the item.** Recheck item ID, revision and visibility in that exact scope. Check decision rights again for a request and independent case access for an incident. Ignore late replies after any change. Deduplicate events by scope, ID and revision. Opening or reconnecting performs no decision or run.
4. **Render or recover.** Open only the newly authorized detail. Back goes to its scoped parent, such as Activity. Missing, withdrawn, mismatched and denied targets show **Outside this scope** with Switch or Pair and no previous details. Offline links wait for a fresh check. A separately unlocked summary may be read under the cache rules below. After sign-in, repeat all checks before reopening the target.

## 2. Flow map

Read arrows as deliberate choices unless a check is named. Indented alternatives are branches. A sheet or a receipt belongs to its current route.

```text
First launch
  app-welcome → app-add-server (sample QR or typed HTTPS) → app-verify
    identity matches → app-sign-in → app-spaces → app-home
    checks fail → retry in app-verify or edit in app-add-server
    older host → separate trusted browser option in app-browser
  app-welcome → app-browser → app-search → app-results → app-passage
    browser only → change index or sign out in app-browser

Account
  header → app-spaces → app-accounts → app-spaces → app-home
  app-accounts → app-add-server → repeat verification and sign-in
  app-accounts → app-devices → this phone → app-sign-out
  app-accounts → app-sign-out → remaining accounts or app-welcome
  app-spaces → app-access → return to picker

Find and ask
  app-home → app-search → app-results → app-passage → back to results
  app-passage → choose one workspace and checked revision → app-ask
  app-ask → citation → app-passage → close to same claim → follow-up
  app-ask → app-history → permitted thread in app-ask
  app-more → app-sources → app-source → scoped app-search
  app-more → app-skills → version details → back

Review memory
  app-ask → review suggestion in app-note
  app-more → app-memory → saved text or draft in app-note
  app-memory → new text draft in app-note → review → discard or permitted publish
  app-note → receipt or reconciled status → app-memory → app-sync → app-devices

Follow activity
  app-home → app-activity → app-request → review → Allow once or Deny
    confirmation → receipt → check outcome in app-activity
    unknown result → check decision ID in app-request → winning receipt
  app-activity → app-watchers → app-watcher → read latest state → app-activity
  app-activity → app-incidents → authorized frozen brief → back
  app-activity → app-trace → inspect a permitted link → back

Operate and personalize
  app-more → app-status → app-trace or app-watchers
  app-more → app-accounts or app-access or app-sync
  app-more → app-notify → workspace preferences
  app-more → app-settings → app-cache or About sheet
```

**The browser branch ends at search.** The [current private phone layout](../../../mobile/README.md#hosted-phone-layout) belongs to one operator. Use its own trusted origin, 24-character one-use code valid for five minutes and 30-minute non-renewing browser session. Keep Search, Results and Passage in a browser variant with an index selector and Sign out. Hide native tabs, Ask, memory, cache and device actions. Switching index clears the query and results. Expiry, replacement or a failed session check clears the view and returns to `app-browser`. Sign out ends the shared browser session across tabs. Report a missing acknowledgement separately. A browser session never becomes a native grant.

## 3. Screen inventory

Each row is one hash, for example `#app-verify`. **Entry** has no tab bar. **More** includes account pages that also work from the header or in recovery without a selected space. The listed tab owns a direct entry. Sheets and the browser branch follow the exceptions above.

**Server calls** describe the data source a real screen would need. **Today** names an existing [server operation](SCOPE.md#1-today) or [gateway route](../../../web/server.mjs#L315-L454). **Proposed** refers to [SP-1 through SP-13](SCOPE.md#5-server-prerequisites). Every signed-in native route also requires SP-1, SP-2 and SP-3 for the verified installation, invitation and device grant. The current bearer key stays off the phone. “Both” means member and admin within that grant. Admin in Company carries no authority in Engineering. Local choices require no call.

### Shared variants

Apply this table **in addition to each row’s reviewer states**. Use the reviewer’s state switcher on the same route. Hide inapplicable choices, such as model degradation on an address field. Expiry, revocation and incompatibility replace protected content before other variants can display it. Keep recovery available even when no workspace is usable.

| State | Where and what to show |
| --- | --- |
| Loading | For every check or read, show progress without old values. On submit, disable repeats until a response or reconciliation. |
| Empty | For a successful empty list or blank input, name the next action. Distinguish no matches from incomplete access, load failure or a missing capability. |
| Offline, with or without cache | Default off. Only Home, History, Memory, Activity, Watchers and Sync may show an approved summary or freshness under SP-4 after unlock. Display host, workspace, last successful update and **Available until**. Hide and purge at expiry. Else show Offline and Retry or local controls only. Never cache pending decisions, evidence detail, raw logs or device-only memory. No live searches, asks, writes or queued actions. |
| Permission denied | For a 403, hide affected content and refresh membership. Remove stale decisions and cached records on downgrade or lost scope. Offer Switch or Pair. Offer manual entry if the camera is denied and foreground Activity if notifications are denied. |
| Model degraded | On Home, Ask, History and Server status, distinguish retrieval-only results from generated answers and from missing evidence. Keep keyword search available. Other screens do not depend on generation. |
| Session expired | For signed-in routes, try authorized renewal before expiry. After expiry without renewal or a 401, clear the live view and show the `app-sign-in` recovery variant. Browser sessions use `app-browser`. |
| Device revoked | Block renewal, remove the affected account’s local material and show a generic revoked variant of `app-accounts`. Offer another server or a fresh invitation. No old device or workspace details. |
| Server incompatible | For a failed compatibility check, stop at `app-verify` with edit or switch options. A missing optional capability disables just its feature and names what remains usable. |

### B1 · Connect, sign in and account

| Route ID | Title | Tab | Purpose | Server calls | Member vs admin | Reviewer states | Batch |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `app-welcome` | Welcome | Entry | Add a server or choose private browser search. | Local choice. Proposed SP-1, SP-2 on Add. | Neither role required. | First launch, returning, offline, cancelled setup | B1 |
| `app-add-server` | Add server | Entry | Scan a sample invitation or type and review the HTTPS origin. | Local validation. Proposed SP-1, SP-2 for origin and invitation. | Both need an owner’s invitation for native sign-in. | QR, manual, camera denied, malformed, HTTP or loopback refused, cancel | B1 |
| `app-verify` | Verify host | Entry | Check product and access boundary, then confirm address and fingerprint against the owner’s display. | Today `GET /health`, anonymous `GET /v1/sync/membership`. Proposed SP-1. | Public checks for both. | Checking, match, incompatible, unreachable, redirect, untrusted, fingerprint absent or changed | B1 |
| `app-sign-in` | Sign in | Entry | Review invited account, rights and expiry. Match on the trusted host and exchange once. | Proposed SP-1, SP-2, SP-3. | Both start with the invited limits. | Manual reference, waiting, confirmed, used, mismatched, expired or revoked invitation, session expired, cancel | B1 |
| `app-browser` | Browser search access | Entry | Simulate one-use code entry, verify the index host and role, or end the shared browser session. | Today gateway `GET /api/session`, `POST /api/session`, `GET /api/watch`, `POST /api/logout`. | Both search only. | Code required, consumed, no indexes, active, replaced, expired, signed out, logout unconfirmed | B1 |
| `app-spaces` | Choose workspace | More | Select an allowed workspace or switch servers. | Today `GET /v1/sync/membership`. Proposed SP-3. | Both see their role per row. | None, one, several, changed role, removed space, hosted Personal | B1 |
| `app-accounts` | Servers and accounts | More | Select a verified account, add another or recover access. | Today `GET /v1/sync/membership`. Proposed SP-1, SP-3. | Both manage their own connections. | Empty, multiple hosts, same workspace name, one unreachable, renewal due, device revoked | B1 |
| `app-devices` | Devices | More | Inspect this phone and other devices on this account. Show limits, last use and lost-phone guidance. | Proposed SP-3. | Both see their permitted devices. Revocation of another device stays on a trusted host. | This phone, other device detail, no others, lost, revocation receipt | B1 |
| `app-access` | Workspace access | More | Explain effective methods and who can see the workspace. | Today `GET /v1/sync/membership`. Proposed SP-3, SP-11. | Member sees self. Admin may read the filtered roster. | Self only, roster, restricted grant, policy unavailable, role reduced | B1 |
| `app-sign-out` | Sign out | More | Confirm the selected account, clear it locally and report remote revocation separately. | Proposed SP-3, SP-4. | Both can remove their own connection. | Confirm, cancel, acknowledged, offline or lost reply, other accounts remain, last account | B1 |

**Verification and exit.** On `app-add-server`, show the whole origin including any port, for example `https://desk.example.com`. Reject embedded credentials, paths, queries and fragments. On `app-verify`, require a non-redirecting HTTPS 200 with `ok: true`, product `ContextDesk` and protocol `cd.v1`, followed by exactly 401 from anonymous membership. Show version separately. An edit restarts both checks. Compatibility alone cannot establish identity. Block changed identity and require a fresh verified invitation. If sign-out is unconfirmed, clear local material and direct the person to the trusted host. For a lost phone, check the revocation receipt on each host. Offline copies may last until lease expiry.

### B2 · Workspace

| Route ID | Title | Tab | Purpose | Server calls | Member vs admin | Reviewer states | Batch |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `app-home` | Home | Home | Resume recent work, start Search or Ask and check scoped activity and readiness. | Today `GET /v1/sync/membership`. Proposed SP-6, SP-7, SP-9. | Both see only permitted summaries. | First visit, recent work, partial data, degraded, cached, hosted Personal | B2 |
| `app-search` | Search | Search | Enter keywords in one index. Offer source filters or an explicit second index on the same server. | Today `GET /v1/sync/membership`, `POST /v1/search` or gateway `POST /api/search`. Proposed SP-5 for filtering. | Both select only allowed indexes. | Blank, single, compare, browser, filtered, filter unavailable, no second index | B2 |
| `app-results` | Search results | Search | Read ranked hits, inspect an excerpt or change the query. Keep rankings separate. | Today `POST /v1/search` or gateway `POST /api/search`. Proposed SP-5 for filtered results. | Both need access to each selected index. | Hits, none, two lists, browser, one side failed, access lost mid-search | B2 |
| `app-passage` | Source passage | Search | Open a bounded excerpt sheet from a result or a citation. Show source, locator and revision when known. | Today `POST /v1/search` or gateway `POST /api/search` hit. Proposed SP-5 for exact evidence. | Both need fresh source access. | Match, browser, verified citation, missing revision, changed digest, denied, unavailable | B2 |
| `app-ask` | Ask | Ask | Ask in one workspace, read numbered evidence and follow up. | Today `POST /v1/research`. Proposed SP-5, SP-6. | Both need the requested source and turn rights. | Blank, in progress, cancel, cited, missing citation, retrieval only, follow-up, late reply | B2 |
| `app-history` | History | Ask | Reopen an authorized thread and its ordered turns. | Proposed SP-6. | Both read their own permitted history. | None, recent, cached summary, degraded turn, withdrawn thread | B2 |
| `app-sources` | Sources | More | Browse allowed Confluence and GitHub sources with scope and index freshness. | Proposed SP-7. | Both read. Connector setup stays on desktop. | Empty, current, indexing, partial, stale, disconnected | B2 |
| `app-source` | Source details | More | Inspect included material, exclusions and last check. Start a filtered search. | Proposed SP-7 for status, SP-5 for scoped search. | Both see permitted metadata only. | Ready, limited, outdated, failed check, filter unavailable | B2 |
| `app-skills` | Skills | More | Inspect an allowed playbook and its version in a sheet. | Proposed SP-7. | Both read. No installation or activation. | None, available, version changed, restricted | B2 |
| `app-memory` | Memory | More | Separate saved workspace notes from review candidates. Open a note or start a text draft. | Today `POST /v1/memory/list`. Proposed SP-8. | Both read shared notes and their permitted drafts. | Empty, saved, drafts, list limit reached, cached summary, retracted | B2 |
| `app-note` | Review note | More | Read a saved note or review draft text, evidence, server, workspace and audience. | Today `POST /v1/memory/list` for saved text. Proposed SP-8 for review and receipt. | Member reviews, edits or discards own draft. Only a permitted admin can publish shared text. | Saved, blank, edited, review, discard, changed revision, publish blocked, receipt, outcome unknown | B2 |
| `app-sync` | Sync status | More | Show last complete refresh, more pages, gaps and cache expiry. Link to Devices. | Today `POST /v1/sync/changes_since`. Proposed SP-3, SP-4. | Both read status. Conflicts go to desktop. | Current, more pages, interrupted, reconnecting, retracted, conflict, cached, lease ended | B2 |

**Evidence and recall.** A single search submission populates Results and its excerpt sheet. Avoid a second search on open. Omit directory paths. In the browser, allow up to 12 hits for one index or six per side for two. Withhold both sides if either fails. For native comparison run two authorized searches separately. Require a deliberate single workspace choice before Ask. A switch clears the comparison and requires a new evidence check. Apply a selected source before ranking or explain why that filter is unavailable.

Send questions in the request body. A hit or citation label alone cannot verify a source revision. Recheck the locator, revision and digest before carrying evidence into Ask or a note. Keep unaccepted drafts out of recall. Editing invalidates confirmation. Recheck admin rights at publication and resolve an unknown result by mutation ID before offering retry. Sync advances the full `(updated_at, rev, id)` cursor only after a complete page.

### B3 · Activity and settings

| Route ID | Title | Tab | Purpose | Server calls | Member vs admin | Reviewer states | Batch |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `app-activity` | Activity | Activity | Filter events, requests, receipts, incidents and watcher updates within one workspace. | Proposed SP-9, SP-10 for eligible requests, SP-13 for cases. | Both see only their authorized items. | Empty, unread, partial, duplicate, gap, cached summary, withdrawn link | B3 |
| `app-request` | Permission request | Activity | Inspect one eligible ContextDesk request, choose Allow once or Deny and check its receipt. | Proposed SP-10, SP-8 for a reviewed note. | Either role needs explicit rights. Shared publication also requires admin. | Pending, blocked, changed, expired, cancelled confirmation, already answered, receipt, unknown outcome | B3 |
| `app-watchers` | Watchers | Activity | Read workspace enablement and permitted latest outcomes. | Today `GET /v1/watchers` for state. Proposed SP-7 for safe summaries. | Both read only. | Disabled, empty, enabled, partial, cached summary | B3 |
| `app-watcher` | Watcher details | Activity | Read schedule, last run and last firing. Refresh status or find related activity. | Today `GET /v1/watchers/{watcher_id}` for state. Proposed SP-7, SP-9. | Both read. Admin sees where to use Run now on desktop. | Never run, quiet, fired, failed, stale, removed, desktop guidance | B3 |
| `app-incidents` | Incident briefs | Activity | Select an allowed case and inspect its frozen snapshot identity, visibility and available evidence. | Proposed SP-13. | Both need independent War Room access. | None, frozen, limited excerpts, fingerprint mismatch, newer snapshot, access lost | B3 |
| `app-trace` | Trace evidence | Activity | Read redacted events, link reasons and original timestamps for one corpus revision. | Proposed SP-12. | Both need permission for each event. | No matches, shared trace, time only, uncertain clock, redacted, gap, revision changed | B3 |
| `app-more` | More | More | Open workspace, account, operations and settings destinations. | Local links. Proposed SP-3 for available methods. | Both see the destinations their grant supports. | Full list, restricted, local settings only | B3 |
| `app-status` | Server status | More | Separate public reachability from readiness, connector and model status, imports and quality. | Today `GET /health`. Proposed SP-7, SP-9, SP-12. | Both see allowed summaries. Configuration stays on the host. | Healthy, unreachable, incompatible, degraded, indexing, partial import, coverage gap | B3 |
| `app-notify` | Notifications | More | Choose generic alerts per workspace or keep foreground Activity only. | Proposed SP-9. | Both control their own preferences within policy. | Off, permitted, OS denied, policy limited, saving, failed, restored | B3 |
| `app-settings` | App settings | More | Adjust theme, text size and app lock. Open Offline cache or About. | Local appearance and About. Proposed SP-3, SP-4 for lock policy. | Both can strengthen local protection within policy. | System, dark, light, enlarged, locked, cancelled unlock, required lock, About | B3 |
| `app-cache` | Offline cache | More | Review eligible summaries, opt in per workspace or clear local copies. | Proposed SP-3, SP-4. | Both observe host limits. | Default off, prohibited, empty, available until, expired, cleared, invalidated | B3 |

**Decisions.** Show the actor, origin, target, exact change, workspace, digest, revision and deadline together. Bind the response to this device and grant. For an eligible low-risk ContextDesk SoftWrite, require fresh online authority and explicit confirmation for one decision. A stale, incomplete, revoked, offline or answered request disables both choices. Cancel leaves it pending. On a lost reply, check the decision ID for the winning receipt. Distinguish permission from the later outcome. Keep blanket grants, high-risk changes, session tools, external chat, watcher proposals and agent requests off the phone.

**Follow a watcher.** Show the last run time separately from the last firing. Refresh changes neither. Use the matching Activity entries to follow outcomes and workspace notification preferences to hear about new activity. Omit raw arguments and chat destinations.

**Incident evidence.** `app-incidents` handles independent case access and snapshot selection. For the reading layout, use the existing [`#alert` study](../../specs/mobile.md#alert) via a reviewer link. Keep INC-248 frozen at snapshot 04 until the person explicitly selects a newer one. On `app-trace`, the two events for `8fa21d` are 377 ms apart. That interval establishes order only. Recheck evidence visibility independently of case access.

## 4. Batches and coverage

| Build | Routes | Review the batch by |
| --- | ---: | --- |
| B1 · M3 | 10 | Connecting, recovering from a mismatch, checking the role, then signing out of one account. |
| B2 · M4 | 12 | Finding a passage, checking the citation, reviewing a proposed memory and reading sync status. |
| B3 · M5 | 11 | Following a watcher, judging a request, checking the receipt and choosing what can appear offline. |

**Where [M1](SCOPE.md#2-capability-matrix) changes the suggested batches**

- **B1** includes separate browser access and a workspace access page. This phone and other devices share one list and detail sheet. Expired sessions and revoked devices are recovery states. None needs a second entry route.
- **B2** adds Skills and source details. Text capture starts in `app-note`. Point reviewers to the existing [`#capture` example](../../specs/mobile.md#capture) for sample media review. Its simulated save cannot publish a workspace note.
- **B3** adds trace evidence and groups import, model and quality status under Server status. **Run now stays on desktop** because running a watcher can notify someone or propose a write. Refresh reads state only. The new incident page adds case and revision checks around the existing frozen reading example. About opens inside Settings.

### Capability coverage

All 39 [in-scope matrix rows](SCOPE.md#2-capability-matrix) have a destination below. The first eight are server operations, followed by 25 gallery features and six account, activity and operations capabilities. Desktop-only work has no phone action.

| Capability | Phone scope | Where to review |
| --- | --- | --- |
| `GET /health` | Status only | `app-verify` · `app-status` |
| `POST /v1/search` | Full | `app-search` · `app-results` · `app-passage` |
| `POST /v1/memory/list` | Read-only | `app-memory` · `app-note` |
| `POST /v1/research` | Full | `app-ask` |
| `GET /v1/sync/membership` | Full | `app-spaces` · `app-accounts` · `app-access` |
| `POST /v1/sync/changes_since` | Read-only | `app-sync` |
| `GET /v1/watchers` | Read-only | `app-watchers` |
| `GET /v1/watchers/{watcher_id}` | Read-only | `app-watcher` |
| Home | Full | `app-home` |
| Ask | Full | `app-ask` · `app-passage` |
| Research | Full | `app-search` · `app-results` · `app-passage` |
| Archive | Read-only | `app-history` |
| Memory | Full | `app-memory` · `app-note` |
| Skills | Read-only | `app-skills` |
| Personal | Read-only | `app-spaces` · `app-home` |
| Sources | Read-only | `app-sources` · `app-source` · `app-passage` |
| Connect | Status only | `app-source` · `app-status` |
| Models | Status only | `app-ask` · `app-status` |
| Access | Read-only | `app-access` · `app-devices` |
| Setup | Full | `app-welcome` · `app-add-server` · `app-verify` |
| Server | Status only | `app-verify` · `app-status` |
| Join | Full | `app-add-server` · `app-verify` · `app-sign-in` |
| Spaces | Full | `app-spaces` · `app-accounts` |
| Search spaces | Full | `app-search` · `app-results` |
| Members | Read-only | `app-access` |
| Sync | Status only | `app-sync` · `app-devices` |
| Web | Read-only | `app-browser` · `app-search` · `app-results` · `app-passage` |
| Import | Status only | `app-status` |
| Logs | Read-only | `app-trace` |
| Map | Read-only | `app-trace` |
| Quality | Status only | `app-status` · `app-trace` |
| Investigations | Read-only | `app-incidents` |
| War Room incident read | Read-only | `app-incidents` |
| Account and devices | Full | `app-accounts` · `app-devices` · `app-sign-out` |
| App lock and offline reading | Read-only | `app-settings` · `app-cache` |
| Activity and notifications | Read-only | `app-activity` · `app-notify` · `app-watcher` |
| Approvals | Full | `app-request` |
| Operations | Status only | `app-status` · `app-watchers` · `app-watcher` |
| Settings | Full | `app-more` · `app-settings` · `app-cache` · `app-notify` |

## 5. Gallery chapter

Place **Mobile app** immediately after **Mobile** and before **Foundation** in [the chapter list](../../src/stories.ts) and the [catalog](../../src/Catalog.tsx). Its chapter link will be `#catalog/Mobile%20app`. Use ContextDesk styling. Keep all 53 existing studies, the companion’s ten hashes and its [browser scenarios](../../tests/mobile.mjs) intact.

- **Registration.** In each build batch use the inventory ID in the [Page union](../../src/model.ts), its title as the story name, a `lucide-react` icon, the chapter name, `proposal` and an action-led `tryIt` prompt based on Purpose. For example, “Check the host fingerprint, then try a changed one.” Keep chapter icons aligned by index. Route the chapter to the handset in [main.tsx](../../src/main.tsx) outside the desktop shell.
- **Reviewer panel.** Beside the handset show the purpose, a task to try, the selected synthetic server and workspace, and each displayed value or action’s backing call. Mark current behavior **Today** and missing support **Proposed** with its SP number. Keep those labels off the phone. Provide named state and member/admin switchers plus Reset. Show grant limits separately. A role switch clears stale content and cannot grant a decision. Use public or browser conditions where appropriate.
- **Handset.** Reuse the frame, tabs, sheets and reviewer patterns in [Mobile.tsx](../../src/Mobile.tsx), [MobileTools.tsx](../../src/MobileTools.tsx), [ui.tsx](../../src/ui.tsx) and [mobile.css](../../src/styles/mobile.css). At 840 px and below hide the side panel and bezel. Expose review choices through the gallery controls outside the phone. Keep the header and tabs outside the scroll region, respect safe areas and keep fields and actions above the keyboard. Give sheets their own scroll and focus, with an inert background.
- **Access and layout.** Follow the [handoff](../../HANDOFF.md) and [handset rules](../../specs/mobile.md) at 320, 390 and 430 px in both themes and at 200% text. Wrap labels and stack actions before clipping. Use [studio tokens](../../design/tokens.json) and [theme roles](../../src/styles/tokens.css) for all visual values. Give every control a screen-reader name, keyboard access, visible focus and at least `--studio-target-touch` (44 px) in both dimensions. Respect reduced motion and pair status colors with text.
- **Fixtures.** Keep Engineering, Company, hosted Personal, Confluence, GitHub, INC-248 and trace `8fa21d` synthetic. Use only example.com or .test hosts and obviously fictitious codes. Simulate checks, receipts and offline transitions in memory. Reload resets everything. No real credentials, network, camera, model, filesystem, notifications or persistent storage.
- **Story links.** This file and [SCOPE.md](SCOPE.md) sit outside the [strict `plan/0*.md` parser](../../src/backlog.ts). The [family test](../../tests/family.mjs#L15-L34) checks that registered studies and story links agree. Account for that check as each batch is registered. Preserve the existing checks. Until a later destination exists, end the current study with its real completion state, such as a confirmed workspace selection.

### Guided reviews

Use these ordered steps for the [catalog tours](../../src/Catalog.tsx), following the [guided review format](../../README.md#five-guided-reviews). Keep Previous and Next in the review bar separate from the phone’s own controls. The steps select fixtures and confer no permission.

| Start in the gallery | What to try | Decision to evaluate |
| --- | --- | --- |
| Join and verify an answer | `app-welcome` → `app-add-server` → `app-verify` → `app-sign-in` → `app-spaces` → `app-home` → `app-search` → `app-results` → `app-passage` → `app-ask`. Try a changed fingerprint first. Then choose Engineering, search for Copilot access, ask in that workspace and open citation 2. | Can a member tell which server they joined, where the answer came from and when its evidence cannot be verified? |
| Review a shared note once | `app-home` → `app-activity` → `app-request` → `app-memory` → `app-note`. Compare a member with an explicitly authorized admin. Try the offline and lost-reply variants, inspect the receipt, then check whether the note was published. | Can the reviewer distinguish a pending request, a one-time decision and confirmed publication without repeating a write? |
