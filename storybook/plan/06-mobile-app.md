# Connect to a ContextDesk server and work from your phone

These stories cover the Mobile app studies in all three batches. They share the companion’s handset conventions and the proposed device-grant contract. The phone talks to one verified ContextDesk installation at a time. All interactions in Storybook use local samples. See the route inventory in `plan/mobile-app/SCREENS.md` and the server prerequisites in `plan/mobile-app/SCOPE.md`.

## E6-01 Verify the intended server
- **Story** As an invited user, I want to compare the server address and identity with the owner’s display before sharing an invitation.
- **Screens** #app-welcome #app-add-server #app-verify
- **Fit** Extend
- **Owner** ContextDesk mobile client and server identity
- **Depends** E5-03
- **Today** `mobile/src/health.ts` checks the product and protocol. `web/server.mjs` also checks that anonymous membership requires authentication. Neither check establishes installation identity.
- **Change** Support QR and typed HTTPS setup. Require a trusted connection, matching product, cd.v1 and the expected anonymous denial. Add an independently verifiable installation fingerprint under SP-1 and a scoped invitation under SP-2.
- **Acceptance** 1. Camera refusal leaves typing available and rejects malformed, plain HTTP and loopback addresses. 2. A redirect, unexpected response or missing or changed identity stops setup before sign-in. 3. Editing the origin clears confirmation and cancelling leaves existing connections unchanged.
- **Verify** Exercise both paths in `tests/mobile-app.mjs`. Compare wrong product, protocol, trust, identity and unreachable states with offline fixtures at all three widths.
- **Rollout** Keep native setup unavailable for installations without SP-1 and SP-2. Offer the separately configured browser option.

## E6-02 Exchange one invitation for limited access
- **Story** As a member or admin, I want to see exactly which account and rights a new phone will receive before I approve it.
- **Screens** #app-verify #app-sign-in #app-spaces
- **Fit** New
- **Owner** ContextDesk mobile client and server authorization
- **Depends** E5-02, E6-01
- **Today** `crates/cd-server/src/main.rs` checks bearer access per workspace. Existing bearer keys are unsuitable for this phone flow.
- **Change** Bind a one-use invitation to the verified origin and installation. Review account, roles, read limits and expiry. Require a match on the trusted host before issuing a short-lived device grant under SP-1, SP-2 and SP-3.
- **Acceptance** 1. Scanned and manually entered references reach the same independent confirmation. 2. Cancelled, used, expired, mismatched and revoked invitations confer no access. 3. An expired session clears private details and requires fresh verification if renewal fails.
- **Verify** Check the waiting and approved states, failure recovery and history navigation using `tests/mobile-app.mjs` and the sign-in reviewer.
- **Rollout** Start with read and search rights for both roles. Keep provider credentials and member keys on the host.

## E6-03 Keep browser search separate
- **Story** As a single operator, I want to recognize the trusted browser gateway and see when its shared session ends.
- **Screens** #app-welcome #app-browser
- **Fit** Extend
- **Owner** Web gateway and hosted phone layout
- **Depends** E1-04
- **Today** `web/server.mjs` and `mobile/src/gateway.ts` support one-use browser codes, index discovery, session checks and shared logout.
- **Change** Explain the five-minute code window, non-renewing 30-minute session, index host, workspace and role. Show a separate local-clear outcome if the gateway cannot acknowledge logout.
- **Acceptance** 1. A consumed code requires a new one. 2. Both roles get only browser search, with no native enrollment or workspace controls. 3. Replacement, expiry and logout hide previous details, including when logout is unconfirmed.
- **Verify** Use the private browser samples in `tests/mobile-app.mjs` and compare the active, empty, replaced and unconfirmed states.
- **Rollout** Keep the interim route exclusive to the existing private gateway and operator.

## E6-04 Select the right account and workspace
- **Story** As someone with two servers, I want to distinguish identically named workspaces and understand which permissions apply on this phone.
- **Screens** #app-spaces #app-accounts #app-access
- **Fit** Extend
- **Owner** ContextDesk mobile client and membership service
- **Depends** E5-04, E6-02
- **Today** `GET /v1/sync/membership` in `crates/cd-server/src/main.rs` supplies the caller’s workspace roles. It does not supply a roster.
- **Change** Recheck installation, grant and membership on each switch under SP-1 and SP-3. Clear prior views and work in flight. Add an explicitly authorized roster under SP-11 and retain the self-only fallback.
- **Acceptance** 1. Each choice identifies its server, account and role. Empty membership provides refresh, switch and sign-out actions. 2. A member sees only their role and a restricted admin cannot read the roster. 3. Losing a workspace removes its previous details. Hosted Personal excludes local-only notes.
- **Verify** Switch Engineering, Company and hosted Personal, reduce an admin’s access and test same-name connections in `tests/mobile-app.mjs`.
- **Rollout** Enable self access first. Keep role management on desktop and require positive policy evidence for roster display.

## E6-05 Confirm sign-out and recover a lost device
- **Story** As a device owner, I want to know what was cleared on this phone and whether my server actually revoked access.
- **Screens** #app-accounts #app-devices #app-sign-out #app-sign-in
- **Fit** New
- **Owner** ContextDesk device service and mobile client
- **Depends** E6-02, E6-04
- **Today** `storybook/src/MobileAppConnect.tsx` demonstrates receipts and account removal with in-memory samples. The server lacks device-specific revocation receipts.
- **Change** Under SP-3, show permitted devices, limits and last use. Revoke a lost device on a trusted desktop or server. Clear the selected connection locally and distinguish remote acknowledgement from an unknown result. Bound offline retention under SP-4.
- **Acceptance** 1. A phone cannot revoke a different device and shows a receipt only after trusted-host confirmation. 2. Cancelling preserves access. Confirming removes just the selected account and keeps any remaining connection available. 3. Offline sign-out reports remote uncertainty. Expiry or revocation hides private data even on a restored route.
- **Verify** Check the separate desktop simulation, last-account path, lost reply and blocked states in `tests/mobile-app.mjs`.
- **Rollout** Provide trusted-host recovery before native enrollment. Leave offline storage disabled by default.

## E6-06 Resume work in the selected workspace
- **Story** As a returning user, I want to recognize the server and workspace that own my recent work and activity count.
- **Screens** #app-home
- **Fit** Extend
- **Owner** ContextDesk mobile client and workspace history
- **Depends** E6-04
- **Today** `GET /v1/sync/membership` in `crates/cd-server/src/main.rs` gives the caller’s roles. `storybook/src/MobileAppConnect.tsx` opens the selected workspace.
- **Change** Offer search, a question, recent threads and opened sources, a scoped pending count and sync freshness. Use SP-6, SP-7 and SP-9 for those summaries and SP-4 for an approved offline view.
- **Acceptance** 1. First visit offers Search and Ask without sample history. 2. Incomplete activity hides counts and degraded generation leaves keyword search available. 3. Switching server or workspace drops old titles, pending work and navigation history even when names match.
- **Verify** Follow both invitation paths, switch workspaces during an answer and compare same-name accounts in `tests/mobile-app.mjs`.
- **Rollout** Start with membership and the two task shortcuts. Show recent work and counts only after a fresh check.

## E6-07 Find a passage and check the original
- **Story** As a reader, I want to see which permitted file supports a result and compare two indexes without pooling rankings.
- **Screens** #app-search #app-results #app-passage
- **Fit** Extend
- **Owner** ContextDesk search, gateway and mobile client
- **Depends** E6-03, E6-06
- **Today** `POST /v1/search` returns ranked hits. The `web/README.md` gateway contract bounds `POST /api/search` results and gives temporary source numbers, filenames, line ranges, scores and excerpts.
- **Change** Group a single submission by file. Require both indexes to succeed and separate their ranks. Under SP-5, apply filters before ranking, recheck the exact revision and authorize the destination of a desktop handoff.
- **Acceptance** 1. Changing an index clears prior results and opening a passage reuses the returned excerpt. 2. A failed or denied comparison hides both lists. Ask requires one newly checked workspace. 3. Browser search has no native actions. A stale or missing revision cannot carry evidence forward.
- **Verify** Exercise filtered and unfiltered search, comparison, the gateway, a withdrawn source, the excerpt sheet and offline retry in `tests/mobile-app.mjs`.
- **Rollout** Keep the search-only browser path independent. Hide exact-source actions on hosts without SP-5.

## E6-08 Check an answer against numbered evidence
- **Story** As a workspace member, I want to verify each claim, ask a follow-up and reopen the thread in order.
- **Screens** #app-ask #app-history
- **Fit** Extend
- **Owner** ContextDesk research and history services
- **Depends** E5-05, E6-07
- **Today** `POST /v1/research` in `crates/cd-server/src/main.rs` accepts a question in the body and returns events and a degraded flag. It does not supply a browsable history.
- **Change** Use SP-5 for checked references and cancellation, SP-6 for ordered visible turns, SP-7 for availability and SP-4 for an unlocked summary. Allow an explicit suggestion for review under SP-8.
- **Acceptance** 1. A numbered claim opens its exact passage and closing returns focus to the claim. 2. Missing evidence, no provider and retrieval-only outcomes withhold generated text. 3. Cancellation and a workspace change ignore late replies. Offline sending stays disabled.
- **Verify** Submit a question, follow its second citation, reopen history, cancel a turn and change scope while the answer is pending in `tests/mobile-app.mjs`.
- **Rollout** Offer keyword search while evidence checks or generation are unavailable. Keep streaming questions out of URLs.

## E6-09 Understand which sources and skills are available
- **Story** As a reader, I want to check coverage and playbook versions before relying on a result.
- **Screens** #app-sources #app-source #app-skills
- **Fit** New
- **Owner** ContextDesk inventory and mobile client
- **Depends** E6-07
- **Today** `storybook/specs/contextdesk.md` illustrates desktop setup. The route table in `crates/cd-server/src/main.rs` lacks an authorized mobile source and skill inventory.
- **Change** Show permitted coverage, exclusions, last check and incomplete indexing under SP-7. Offer SP-5 search within one source and a read-only versioned skill sheet.
- **Acceptance** 1. Incomplete coverage and a failed check never look current. 2. Unsupported filtering cannot widen a search silently. 3. Restricted skills hide their text and a new version explains what changed.
- **Verify** Open Confluence from More, search the scoped files and inspect a skill version in `tests/mobile-app.mjs`.
- **Rollout** Keep connectors, indexing, installation and activation on desktop.

## E6-10 Review drafts before making memory shared
- **Story** As a contributor, I want to distinguish my private text, a review candidate and a saved note with a shared audience.
- **Screens** #app-memory #app-note
- **Fit** Extend
- **Owner** ContextDesk memory service and mobile client
- **Depends** E6-08
- **Today** `POST /v1/memory/list` returns saved notes. The existing admin publish operation in `crates/cd-server/src/main.rs` lacks the scoped review and receipt contract.
- **Change** Keep device notes separate. Review or discard a candidate, checking its text, destination and any SP-5 evidence. Require an admin and a current SP-3 publication grant for explicit SP-8 acceptance. Reconcile a lost receipt by mutation ID.
- **Acceptance** 1. Candidates stay out of recall and hosted Personal remains read-only. 2. A member or an admin without a publication grant cannot publish. Editing or a revision change requires a fresh confirmation. 3. An unknown outcome permits only a receipt lookup for that change. Retraction removes saved text.
- **Verify** Use the role and grant controls, edit and discard a proposal, cancel and confirm publication and reconcile a lost reply in `tests/mobile-app.mjs`.
- **Rollout** Start with saved text. Gate proposal handling and shared publication separately from list access. Keep media capture in the existing companion.

## E6-11 Account for every completed sync page
- **Story** As a reader with an intermittent connection, I want to know how current my view is and whether a conflict needs desktop review.
- **Screens** #app-sync
- **Fit** Extend
- **Owner** ContextDesk sync and mobile client
- **Depends** E6-05, E6-10
- **Today** `POST /v1/sync/changes_since` returns records, a cursor, a continuation flag and server time. `docs/adr/0002-server-authoritative-sync.md` describes supersession.
- **Change** Advance the complete cursor only after processing a page. Distinguish an interrupted refresh, a retraction, a pending receipt and a superseded version. Show SP-3 device access and the SP-4 summary deadline.
- **Acceptance** 1. An interrupted page keeps the previous completion time until a successful retry. 2. A conflict retains both revisions for desktop review and an unresolved publication links to its receipt. 3. Offline summaries show origin, workspace, freshness and expiry. Expiry removes the summary.
- **Verify** Compare continuation, interrupted refresh, conflict and expired lease states in `tests/mobile-app.mjs`.
- **Rollout** Keep the phone read-only for sync. Leave cache off by default and require a verified, time-limited summary before offline display.

## E6-12 Read one workspace inbox
- **Story** As a workspace member, I want to find pending decisions first and return to the latest update I have read.
- **Screens** #app-activity #app-notify
- **Fit** Extend
- **Owner** ContextDesk activity service and mobile client
- **Depends** E6-04, E6-06, E6-11
- **Today** The companion inbox in `specs/mobile.md` shows scoped events. The server route table in `crates/cd-server/src/main.rs` lacks a mobile activity feed.
- **Change** Use SP-9 for authorized updates, read positions and optional generic notifications per workspace. Resolve origin, device grant, membership and the item again after unlock. Limit offline reading to SP-4 summaries.
- **Acceptance** 1. Filter and read position follow the selected account and workspace. Duplicate events appear once. 2. Incomplete pages cannot advance the cursor or imply zero pending items. 3. Locked alerts have no titles, counts or actions. Denied alerts leave foreground Activity available.
- **Verify** Filter the inbox, mark it read, simulate a gap, cancel an unlock and follow an alert in `tests/mobile-app.mjs`.
- **Rollout** Begin with foreground reads. Enable generic alerts only after explicit opt-in and policy checks.

## E6-13 Confirm a single eligible change
- **Story** As a designated reviewer, I want to inspect one exact request, decide once and see whether the permitted change completed.
- **Screens** #app-request
- **Fit** New
- **Owner** ContextDesk permissions, memory and mobile client
- **Depends** E6-10, E6-12
- **Today** The chat bridge leaves decision authority with the paired desktop under `docs/adr/0003-chat-bridge-permission-authority.md`. Existing session and chat routes cannot authorize a mobile decision.
- **Change** Require an explicit SP-3 device grant and an eligible SP-10 request. Bind actor, session, workspace, revision, digest and deadline to the confirmed change. Require admin and SP-8 review for shared publication.
- **Acceptance** 1. Cancel leaves the request pending. Offline, changed, expired and consumed requests cannot be answered. 2. Confirming either choice records one receipt and removes the pending item across navigation. 3. A lost reply allows reconciliation by ID. An allow receipt alone cannot establish completion.
- **Verify** Exercise the simulated device check, expiry while confirming, role changes and receipt reconciliation in `tests/mobile-app.mjs`.
- **Rollout** Start with eligible low-risk ContextDesk decisions. Keep external requests, session tools and watcher proposals on desktop.

## E6-14 Follow a watcher without starting it
- **Story** As an operator, I want to distinguish a scheduled check from its last firing and find related events.
- **Screens** #app-watchers #app-watcher
- **Fit** Extend
- **Owner** ContextDesk watchers and mobile client
- **Depends** E6-12
- **Today** The watcher list and detail GETs in `crates/cd-server/src/main.rs` include schedule and latest state. A run may notify others or propose a change under `docs/adr/0004-watchers-triggers.md`.
- **Change** Show permitted SP-7 summaries, last run, last firing and SP-9 activity. Distinguish disabled, quiet, failed and missing results.
- **Acceptance** 1. A status refresh never starts a run or changes its timestamps. 2. Member and admin both read. Only an admin gets directions to Run now on desktop. 3. Raw arguments and notification destinations stay hidden.
- **Verify** Compare the member and admin paths, refresh the status and return to filtered activity in `tests/mobile-app.mjs`.
- **Rollout** Expose read-only status first. Keep all watcher execution and configuration on desktop.

## E6-15 Read a frozen incident and check its evidence
- **Story** As an authorized case reader, I want to verify the snapshot and the reason two events are linked.
- **Screens** #app-incidents #app-trace
- **Fit** Extend
- **Owner** War Room, ContextDesk evidence and mobile client
- **Depends** E6-12
- **Today** The sample in `specs/mobile.md#alert` shows checkout latency at snapshot 04. Workspace membership alone supplies no case access.
- **Change** Verify SP-13 case access and frozen identity separately from SP-12 evidence rights. Show redacted events, original times, clock uncertainty and the evidence behind each link.
- **Acceptance** 1. A newer snapshot requires explicit selection. A mismatched fingerprint hides the evidence. 2. Limited access, gaps and a changed revision cannot reveal unavailable records. 3. The 377 ms interval supports ordering only when clocks are reliable.
- **Verify** Follow INC-248 into the two trace records, compare uncertainty and inspect the snapshot switch in `tests/mobile-app.mjs`.
- **Rollout** Require both access checks before enabling evidence links. Keep the brief read-only.

## E6-16 Check readiness and find the right desktop controls
- **Story** As a phone user, I want to tell whether a search or answer is available and where to resolve a setup problem.
- **Screens** #app-more #app-status
- **Fit** Extend
- **Owner** ContextDesk operations and mobile client
- **Depends** E6-04, E6-09
- **Today** Public `GET /health` in `crates/cd-server/src/main.rs` exposes product, version and protocol. It cannot establish workspace readiness.
- **Change** Group permitted destinations in More. Separate public reachability from SP-7 provider and source readiness, SP-9 updates and SP-12 import progress and quality.
- **Acceptance** 1. Loss of compatibility hides workspace status. 2. Unavailable generation leaves keyword search usable. Partial imports and gaps are visible. 3. Configuration and connector access remain on desktop for either role.
- **Verify** Navigate from More to degraded and partial status, then inspect the desktop directions in `tests/mobile-app.mjs`.
- **Rollout** Surface public compatibility first and gate operational summaries on scoped access.

## E6-17 Set phone preferences and clear offline summaries
- **Story** As a phone user, I want readable text, a local lock and a clear limit on what the phone can retain.
- **Screens** #app-settings #app-cache
- **Fit** New
- **Owner** ContextDesk mobile client and device policy
- **Depends** E6-05, E6-11
- **Today** The gallery provides theme and typography tokens in `design/tokens.json`. The current phone sample in `mobile/README.md` lacks native device policy.
- **Change** Apply appearance and text size to this phone. Honor SP-3 lock policy and SP-4 summary limits per account and workspace. Show app and server versions separately.
- **Acceptance** 1. Cancelling unlock retains a generic cover and required lock cannot be disabled. 2. Offline reading starts off. Every approved summary shows its origin, workspace, freshness and deadline. 3. Clearing, expiry and loss of authority remove the copy without deleting private notes or server content.
- **Verify** Switch the handset theme, enlarge text, test the lock, opt in, expire and clear a summary in `tests/mobile-app.mjs`.
- **Rollout** Keep appearance local and start with no offline copies. Require policy support and secure local storage before allowing summary retention outside the mock.
