# A ContextDesk phone connection you can verify and remove

These stories cover the Mobile app studies in batch 1. They share the companion’s handset conventions and the proposed device-grant contract. The phone talks to one verified ContextDesk installation at a time. All interactions in Storybook use local samples. See the route inventory in `plan/mobile-app/SCREENS.md` and the server prerequisites in `plan/mobile-app/SCOPE.md`.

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
