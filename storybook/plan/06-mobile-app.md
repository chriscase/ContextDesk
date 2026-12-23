# Connect to a ContextDesk server and work from your phone

Tracking issue: not created yet

The 33 Mobile app studies cover a ContextDesk client with one active installation and workspace at a time. See `storybook/plan/mobile-app/SCREENS.md` for the routes and `storybook/plan/mobile-app/SCOPE.md` for the server prerequisites. E6-01 through E6-05 cover connection and accounts, E6-06 through E6-11 cover daily work and E6-12 through E6-17 cover activity and settings.

Each Today field describes existing behavior. Native access throughout requires SP-1 through SP-3. The private browser option in E6-03 works independently. The gallery uses only synthetic fixtures. Run the Verify scenarios from `storybook/` and repeat the acceptance checks against each future implementation before rollout.

## E6-01 Verify the intended server
- **Story** As an invited user, I want to compare the server address and identity with the owner’s display before sharing an invitation.
- **Screens** #app-welcome #app-add-server #app-verify
- **Fit** Extend
- **Owner** ContextDesk mobile client and server identity
- **Depends** E5-03
- **Today** `mobile/src/health.ts` checks the product and protocol. `web/server.mjs` also checks that anonymous membership requires authentication. Neither check establishes installation identity.
- **Change** On the phone, offer invitation scanning or manual HTTPS entry. Check product, cd.v1, anonymous denial and trust before confirmation. Have the server expose a verifiable installation identity under SP-1 and issue scoped invitations under SP-2.
- **Acceptance** 1. Camera refusal leaves typing available and rejects malformed, plain HTTP and loopback addresses. 2. A redirect, unexpected response or missing or changed identity stops setup before sign-in. 3. Editing the origin clears confirmation and cancelling leaves existing connections unchanged.
- **Verify** Exercise both paths in `tests/mobile-app.mjs`. Compare wrong product, protocol, trust, identity and unreachable states with offline fixtures at all three widths.
- **Rollout** Today the client can check compatibility and direct a single operator to a configured private gateway. Keep native pairing unavailable until SP-1 and SP-2 can establish the intended host.

## E6-02 Exchange one invitation for limited access
- **Story** As a member or admin, I want to see exactly which account and rights a new phone will receive before I approve it.
- **Screens** #app-verify #app-sign-in #app-spaces
- **Fit** New
- **Owner** ContextDesk mobile client and server authorization
- **Depends** E5-02, E6-01
- **Today** `crates/cd-server/src/main.rs` checks bearer access per workspace. Existing bearer keys are unsuitable for this phone flow.
- **Change** On the phone, show the verified installation, invited account, roles, read limits and expiry. Have the server bind the invitation to SP-1 identity, consume it once after trusted confirmation under SP-2 and issue a renewable, revocable SP-3 grant.
- **Acceptance** 1. Scanned and manually entered references reach the same independent confirmation. 2. Cancelled, used, expired, mismatched and revoked invitations confer no access. 3. An expired session clears private details and requires fresh verification if renewal fails.
- **Verify** Check the waiting and approved states, failure recovery and history navigation using `tests/mobile-app.mjs` and the sign-in reviewer.
- **Rollout** Today only the separate gateway can provide phone search. Start native access with read and search grants after SP-1 through SP-3. Keep provider credentials and bearer keys on the host.

## E6-03 Keep browser search separate
- **Story** As a single operator, I want to recognize the trusted browser gateway and see when its shared session ends.
- **Screens** #app-welcome #app-browser
- **Fit** Extend
- **Owner** Web gateway and hosted phone layout
- **Depends** E1-04
- **Today** `web/server.mjs` and `mobile/src/gateway.ts` support one-use browser codes, index discovery, session checks and shared logout.
- **Change** In the hosted phone layout, explain the five-minute code window, non-renewing 30-minute session, index host, workspace and role. Show a separate local-clear outcome if logout is unconfirmed. Reuse the gateway unchanged. Native SP-1 through SP-3 enrollment is a separate path.
- **Acceptance** 1. A consumed code requires a new one. 2. Both roles get only browser search, with no native enrollment or workspace controls. 3. Replacement, expiry and logout hide previous details, including when logout is unconfirmed.
- **Verify** Use the private browser samples in `tests/mobile-app.mjs` and compare the active, empty, replaced and unconfirmed states.
- **Rollout** Ship the browser explanations against today’s private, single-operator gateway. Keep the session limited to keyword search and end it across both browser layouts.

## E6-04 Select the right account and workspace
- **Story** As someone with two servers, I want to distinguish identically named workspaces and understand which permissions apply on this phone.
- **Screens** #app-spaces #app-accounts #app-access
- **Fit** Extend
- **Owner** ContextDesk mobile client and membership service
- **Depends** E5-04, E6-02
- **Today** `GET /v1/sync/membership` in `crates/cd-server/src/main.rs` supplies the caller’s workspace roles. It does not supply a roster.
- **Change** Clear pending work and private views before switching on the phone. Have the server revalidate SP-1 identity, SP-3 grant and membership for that installation. Request a roster only with separate SP-11 permission.
- **Acceptance** 1. Each choice identifies its server, account and role. Empty membership provides refresh, switch and sign-out actions. 2. A member sees only their role and a restricted admin cannot read the roster. 3. Losing a workspace removes its previous details. Hosted Personal excludes local-only notes.
- **Verify** Switch Engineering, Company and hosted Personal, reduce an admin’s access and test same-name connections in `tests/mobile-app.mjs`.
- **Rollout** Today the gateway can identify the caller’s permitted indexes and roles. Require native grants for account switching and SP-11 for other members. Keep role changes on desktop.

## E6-05 Confirm sign-out and recover a lost device
- **Story** As a device owner, I want to know what was cleared on this phone and whether my server actually revoked access.
- **Screens** #app-accounts #app-devices #app-sign-out #app-sign-in
- **Fit** New
- **Owner** ContextDesk device service and mobile client
- **Depends** E6-02, E6-04
- **Today** `web/server.mjs` ends a browser session. The bearer and membership handlers in `crates/cd-server/src/main.rs` provide no per-device revocation receipt.
- **Change** On the phone, distinguish local sign-out from remote acknowledgement and show permitted devices and last use. Have the server register, revoke and confirm each device under SP-3 and bound offline access under SP-4. Revoke other devices only from a trusted host.
- **Acceptance** 1. A phone cannot revoke a different device and shows a receipt only after trusted-host confirmation. 2. Cancelling preserves access. Confirming removes just the selected account and keeps any remaining connection available. 3. Offline sign-out reports remote uncertainty. Expiry or revocation hides private data even on a restored route.
- **Verify** Check the separate desktop simulation, last-account path, lost reply and blocked states in `tests/mobile-app.mjs`.
- **Rollout** Today the gateway can end its own browser session. Require trusted-host revocation and receipt lookup before native enrollment. Start with offline storage disabled.

## E6-06 Resume work in the selected workspace
- **Story** As a returning user, I want to recognize the server and workspace that own my recent work and activity count.
- **Screens** #app-home
- **Fit** Extend
- **Owner** ContextDesk mobile client and workspace history
- **Depends** E6-04
- **Today** `GET /v1/sync/membership` in `crates/cd-server/src/main.rs` gives the caller’s roles. `storybook/src/MobileAppConnect.tsx` opens the selected workspace.
- **Change** On the phone, put Search and Ask beside recent threads, opened sources, pending count and last completed sync. Have the server scope history under SP-6, report readiness under SP-7 and count authorized events under SP-9. Keep any offline summary within SP-4.
- **Acceptance** 1. First visit offers Search and Ask without sample history. 2. Incomplete activity hides counts and degraded generation leaves keyword search available. 3. Switching server or workspace drops old titles, pending work and navigation history even when names match.
- **Verify** Follow both invitation paths, switch workspaces during an answer and compare same-name accounts in `tests/mobile-app.mjs`.
- **Rollout** Today the browser can start an index search. Start native Home with verified membership and available shortcuts after SP-3. Show recent work and counts only when their services return current data.

## E6-07 Find a passage and check the original
- **Story** As a reader, I want to see which permitted file supports a result and compare two indexes without pooling rankings.
- **Screens** #app-search #app-results #app-passage
- **Fit** Extend
- **Owner** ContextDesk search, gateway and mobile client
- **Depends** E6-03, E6-06
- **Today** `POST /v1/search` returns ranked hits. The `web/README.md` gateway contract bounds `POST /api/search` results and gives temporary source numbers, filenames, line ranges, scores and excerpts.
- **Change** On the phone, group hits by file and display independent rankings only after both indexes succeed. Have the server apply filters before ranking, recheck the exact revision and authorize the desktop destination under SP-5.
- **Acceptance** 1. Changing an index clears prior results and opening a passage reuses the returned excerpt. 2. A failed or denied comparison hides both lists. Ask requires one newly checked workspace. 3. Browser search has no native actions. A stale or missing revision cannot carry evidence forward.
- **Verify** Exercise filtered and unfiltered search, comparison, the gateway, a withdrawn source, the excerpt sheet and offline retry in `tests/mobile-app.mjs`.
- **Rollout** Today the gateway supports keyword search, optional two-index comparison and returned excerpts. Require an SP-3 grant for native search and SP-5 for filters, revision checks and original-file handoff.

## E6-08 Check an answer against numbered evidence
- **Story** As a workspace member, I want to verify each claim, ask a follow-up and reopen the thread in order.
- **Screens** #app-ask #app-history
- **Fit** Extend
- **Owner** ContextDesk research and history services
- **Depends** E5-05, E6-07
- **Today** `POST /v1/research` in `crates/cd-server/src/main.rs` accepts a question in the body and returns events and a degraded flag. It does not supply a browsable history.
- **Change** On the phone, open numbered passages, cancel work on a scope change and offer explicit note review. Have the server bind citations and cancellation under SP-5, authorize ordered history under SP-6, report availability under SP-7 and create candidates under SP-8. Limit offline history to SP-4 summaries.
- **Acceptance** 1. A numbered claim opens its exact passage and closing returns focus to the claim. 2. Missing evidence, no provider and retrieval-only outcomes withhold generated text. 3. Cancellation and a workspace change ignore late replies. Offline sending stays disabled.
- **Verify** Submit a question, follow its second citation, reopen history, cancel a turn and change scope while the answer is pending in `tests/mobile-app.mjs`.
- **Rollout** Today the server can answer a body-based research request from an authorized client. Keep the gateway search-only. Gate native answers on SP-3 and verifiable evidence on SP-5. Withhold unsupported claims and keep streamed questions out of URLs.

## E6-09 Understand which sources and skills are available
- **Story** As a reader, I want to check coverage and playbook versions before relying on a result.
- **Screens** #app-sources #app-source #app-skills
- **Fit** New
- **Owner** ContextDesk inventory and mobile client
- **Depends** E6-07
- **Today** `storybook/specs/contextdesk.md` illustrates desktop setup. The route table in `crates/cd-server/src/main.rs` lacks an authorized mobile source and skill inventory.
- **Change** On the phone, display permitted coverage, exclusions, last check, indexing gaps and a read-only skill version. Have the server return authorized metadata and playbooks under SP-7 and enforce source filters under SP-5.
- **Acceptance** 1. Incomplete coverage and a failed check never look current. 2. Unsupported filtering cannot widen a search silently. 3. Restricted skills hide their text and a new version explains what changed.
- **Verify** Open Confluence from More, search the scoped files and inspect a skill version in `tests/mobile-app.mjs`.
- **Rollout** Today the gateway can search an index without a source filter. Withhold these inventories until SP-7. Keep connectors, indexing, installation and activation on desktop.

## E6-10 Review drafts before making memory shared
- **Story** As a contributor, I want to distinguish my private text, a review candidate and a saved note with a shared audience.
- **Screens** #app-memory #app-note
- **Fit** Extend
- **Owner** ContextDesk memory service and mobile client
- **Depends** E6-08
- **Today** `POST /v1/memory/list` returns saved notes. The existing admin publish operation in `crates/cd-server/src/main.rs` lacks the scoped review and receipt contract.
- **Change** Keep private text on this device. Show the proposed text, audience and SP-5 evidence before acceptance. Have the server keep candidates out of recall, check admin role and SP-3 publication grant, bind the revision and reconcile the same mutation ID under SP-8. Limit offline summaries under SP-4.
- **Acceptance** 1. Candidates stay out of recall and hosted Personal remains read-only. 2. A member or an admin without a publication grant cannot publish. Editing or a revision change requires a fresh confirmation. 3. An unknown outcome permits only a receipt lookup for that change. Retraction removes saved text.
- **Verify** Use the role and grant controls, edit and discard a proposal, cancel and confirm publication and reconcile a lost reply in `tests/mobile-app.mjs`.
- **Rollout** Today authorized clients can list saved text and admins can publish on desktop. Start the phone with saved reads after SP-3. Require SP-8 for proposal review and publication. Keep media capture in the companion.

## E6-11 Account for every completed sync page
- **Story** As a reader with an intermittent connection, I want to know how current my view is and whether a conflict needs desktop review.
- **Screens** #app-sync
- **Fit** Extend
- **Owner** ContextDesk sync and mobile client
- **Depends** E6-05, E6-10
- **Today** `POST /v1/sync/changes_since` returns records, a cursor, a continuation flag and server time. `docs/adr/0002-server-authoritative-sync.md` describes supersession.
- **Change** On the phone, advance the complete cursor only after processing a full page. Show interruptions, retractions, superseded revisions and unresolved receipts. Have the server check SP-3 device access, set SP-4 summary deadlines and expose SP-8 receipt lookup.
- **Acceptance** 1. An interrupted page keeps the previous completion time until a successful retry. 2. A conflict retains both revisions for desktop review and an unresolved publication links to its receipt. 3. Offline summaries show origin, workspace, freshness and expiry. Expiry removes the summary.
- **Verify** Compare continuation, interrupted refresh, conflict and expired lease states in `tests/mobile-app.mjs`.
- **Rollout** Today approved clients can pull change pages. After SP-3, enable read-only phone refresh with no offline copy. Require SP-4 for retained summaries and keep conflict resolution on desktop.

## E6-12 Read one workspace inbox
- **Story** As a workspace member, I want to find pending decisions first and return to the latest update I have read.
- **Screens** #app-activity #app-notify
- **Fit** Extend
- **Owner** ContextDesk activity service and mobile client
- **Depends** E6-04, E6-06, E6-11
- **Today** The companion inbox in `storybook/specs/mobile.md` shows scoped events. The route table in `crates/cd-server/src/main.rs` lacks a mobile activity feed.
- **Change** On the phone, filter by workspace and recheck origin, grant, membership and item after unlock. Have the server page and deduplicate updates, read positions and optional generic alerts under SP-9. Filter eligible requests under SP-10 and cases under SP-13. Limit offline reading to SP-4 summaries.
- **Acceptance** 1. Filter and read position follow the selected account and workspace. Duplicate events appear once. 2. Incomplete pages cannot advance the cursor or imply zero pending items. 3. Locked alerts have no titles, counts or actions. Denied alerts leave foreground Activity available.
- **Verify** Filter the inbox, mark it read, simulate a gap, cancel an unlock and follow an alert in `tests/mobile-app.mjs`.
- **Rollout** Today there is no authorized phone feed. Enable foreground reads after SP-3 and SP-9. Offer generic alerts only with explicit opt-in and policy checks.

## E6-13 Confirm a single eligible change
- **Story** As a designated reviewer, I want to inspect one exact request, decide once and see whether the permitted change completed.
- **Screens** #app-request
- **Fit** New
- **Owner** ContextDesk permissions, memory and mobile client
- **Depends** E6-10, E6-12
- **Today** The chat bridge leaves decision authority with the paired desktop under `docs/adr/0003-chat-bridge-permission-authority.md`. Existing session and chat routes cannot authorize a mobile decision.
- **Change** On the phone, present one exact change and require a local check for either decision. Have the server recheck SP-3 authority, bind actor, session, workspace, revision, digest and deadline under SP-10, consume once and return the decision and outcome separately. Require admin and SP-8 for publication.
- **Acceptance** 1. Cancel leaves the request pending. Offline, changed, expired and consumed requests cannot be answered. 2. Confirming either choice records one receipt and removes the pending item across navigation. 3. A lost reply allows reconciliation by ID. An allow receipt alone cannot establish completion.
- **Verify** Exercise the simulated device check, expiry while confirming, role changes and receipt reconciliation in `tests/mobile-app.mjs`.
- **Rollout** Today decisions remain on their owning hosts. After SP-3 and SP-10, allow only eligible low-risk ContextDesk changes. Keep external requests, session tools and watcher proposals on desktop.

## E6-14 Follow a watcher without starting it
- **Story** As an operator, I want to distinguish a scheduled check from its last firing and find related events.
- **Screens** #app-watchers #app-watcher
- **Fit** Extend
- **Owner** ContextDesk watchers and mobile client
- **Depends** E6-12
- **Today** The watcher list and detail GETs in `crates/cd-server/src/main.rs` include schedule and latest state. A run may notify others or propose a change under `docs/adr/0004-watchers-triggers.md`.
- **Change** On the phone, distinguish disabled, quiet, failed and missing results. Have the server return SP-7 summaries of the last run and last firing, SP-9 activity links and only SP-4 summaries when offline.
- **Acceptance** 1. A status refresh never starts a run or changes its timestamps. 2. Member and admin both read. Only an admin gets directions to Run now on desktop. 3. Raw arguments and notification destinations stay hidden.
- **Verify** Compare the member and admin paths, refresh the status and return to filtered activity in `tests/mobile-app.mjs`.
- **Rollout** Today authorized clients can read watcher state. Require SP-3 and SP-7 for safe phone summaries. Keep all execution and configuration on desktop for both roles.

## E6-15 Read a frozen incident and check its evidence
- **Story** As an authorized case reader, I want to verify the snapshot and the reason two events are linked.
- **Screens** #app-incidents #app-trace
- **Fit** Extend
- **Owner** War Room, ContextDesk evidence and mobile client
- **Depends** E6-12
- **Today** The sample in `storybook/specs/mobile.md` shows checkout latency at snapshot 04. `docs/war-room/README.md` describes the independent case service. A workspace role alone supplies no case access.
- **Change** On the phone, show the frozen snapshot, redacted events, original times, clock uncertainty and reasons for links. Have War Room verify case access and snapshot identity under SP-13. Have the evidence service independently authorize each record under SP-12.
- **Acceptance** 1. A newer snapshot requires explicit selection. A mismatched fingerprint hides the evidence. 2. Limited access, gaps and a changed revision cannot reveal unavailable records. 3. The 377 ms interval supports ordering only when clocks are reliable.
- **Verify** Follow INC-248 into the two trace records, compare uncertainty and inspect the snapshot switch in `tests/mobile-app.mjs`.
- **Rollout** Today the companion can show a sample brief. Require separate SP-13 access for a live brief and SP-12 before enabling its evidence links. Keep the phone read-only.

## E6-16 Check readiness and find the right desktop controls
- **Story** As a phone user, I want to tell whether a search or answer is available and where to resolve a setup problem.
- **Screens** #app-more #app-status
- **Fit** Extend
- **Owner** ContextDesk operations and mobile client
- **Depends** E6-04, E6-09
- **Today** Public `GET /health` in `crates/cd-server/src/main.rs` exposes product, version and protocol. It cannot establish workspace readiness.
- **Change** On the phone, group permitted destinations in More and separate reachability from readiness. Have the server check SP-3 methods and return SP-7 provider and source status, SP-9 updates and SP-12 import progress and quality.
- **Acceptance** 1. Loss of compatibility hides workspace status. 2. Unavailable generation leaves keyword search usable. Partial imports and gaps are visible. 3. Configuration and connector access remain on desktop for either role.
- **Verify** Navigate from More to degraded and partial status, then inspect the desktop directions in `tests/mobile-app.mjs`.
- **Rollout** Today the phone can display public compatibility and version. Withhold workspace status until each scoped source is available. Leave configuration on desktop.

## E6-17 Set phone preferences and clear offline summaries
- **Story** As a phone user, I want readable text, a local lock and a clear limit on what the phone can retain.
- **Screens** #app-settings #app-cache
- **Fit** New
- **Owner** ContextDesk mobile client and device policy
- **Depends** E6-05, E6-11
- **Today** `storybook/design/tokens.json` defines appearance and type. `mobile/README.md` describes the sample and hosted layout. `GET /health` in `crates/cd-server/src/main.rs` reports product, version and protocol.
- **Change** On the phone, apply appearance, text size and lock, distinguish app and server versions and clear summaries per account and workspace. Have the server bind installation identity under SP-1 and return minimum protection under SP-3 and approved content, expiry and invalidation under SP-4.
- **Acceptance** 1. Cancelling unlock retains a generic cover and required lock cannot be disabled. 2. Offline reading starts off. Every approved summary shows its origin, workspace, freshness and deadline. 3. Clearing, expiry and loss of authority remove the copy without deleting private notes or server content.
- **Verify** Switch the handset theme, enlarge text, test the lock, opt in, expire and clear a summary in `tests/mobile-app.mjs`.
- **Rollout** Today local appearance, text size and public version display can ship without a server change. Keep offline copies off until device policy, bounded summaries and secure local storage are available.
