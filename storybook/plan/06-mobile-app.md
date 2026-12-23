# Connect to a ContextDesk server and work from your phone

These stories cover the Mobile app studies in batches 1 and 2. They share the companion’s handset conventions and the proposed device-grant contract. The phone talks to one verified ContextDesk installation at a time. All interactions in Storybook use local samples. See the route inventory in `plan/mobile-app/SCREENS.md` and the server prerequisites in `plan/mobile-app/SCOPE.md`.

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
