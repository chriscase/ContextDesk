# Mobile app screen specifications

The [Mobile app chapter](../src/MobileApp.tsx) uses [synthetic session data](../src/mobileAppData.ts) and the [B1 interactions](../src/MobileAppConnect.tsx). Open an individual hash such as `#app-welcome` or follow the [screen inventory](../plan/mobile-app/SCREENS.md). [E6 stories](../plan/06-mobile-app.md) describe future implementation. [The browser checks](../tests/mobile-app.mjs) exercise only the offline gallery.

**Review frame.** Reuse the [companion frame and sheet](mobile.md) with [studio tokens](../design/TOKENS.md) and [chapter styles](../src/styles/mobile-app.css). The side panel shows purpose, [Today or Proposed server requirements](../plan/mobile-app/SCOPE.md#5-server-prerequisites), screen, state, role and reset. Review settings opens the same controls in a dialog on narrow screens. A role applies only within a selected workspace. Reload resets every fixture. The reviewer can stage a trusted desktop action separately from the handset.

**Handset layout.** Respect safe areas. Keep the header and navigation outside the scrolling page. Use the studio title, body, label, caption and code roles, 44 px minimum targets and 48 px primary actions. At 320, 390 and 430 px in either theme, allow long origins to wrap and controls to grow at 200% text. More opens a bottom sheet with an inert background. Close, Escape or the backdrop returns focus to More. The signed-in navigation reserves Search, Ask and Activity for later batches. Home is the successful connection state of Choose workspace.

**Scope and recovery.** Storybook never contacts a server or device. Each signed-in native study assumes **Proposed SP-1, SP-2 and SP-3** for verified installation, one-time invitation and scoped grant. Scope the visible account to the current origin, device and workspace. Loading and offline hide protected data and offer a fresh check. Permission loss shows Outside this scope. Expiry routes to [Sign in](#app-sign-in), revocation to [Servers and accounts](#app-accounts) and failed compatibility to [Verify host](#app-verify). Clear the affected connection before showing recovery. The browser branch remains separate. No real camera, credentials, model, network, persistent cache or native device action is involved.

## app-welcome

**Welcome** · [MobileAppConnect.tsx · Welcome](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-01 · E6-03

[![A single Add a server action and a separate browser link](../src/previews/app-welcome.webp)](../src/previews/app-welcome.webp)

- **Layout** Center the product mark, an illustration of a protected connection and one primary Add a server action. Give the private browser a secondary link. Keep setup free of workspace controls.
- **Interaction** Add a server starts with the sample scanner. Returning users can view accounts. Offline explains why setup is unavailable and offers Retry. Cancelling reports that previous connections are unchanged.
- **Production** **Today** the choices are local and the private browser uses the [hosted phone layout](../../mobile/README.md#hosted-phone-layout). **Proposed SP-1, SP-2** add independently verified setup and an owner-issued invitation.

## app-add-server

**Add server** · [MobileAppConnect.tsx · AddServer](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-01

[![Simulated invitation scanner, manual entry and camera fallback](../src/previews/app-add-server.webp)](../src/previews/app-add-server.webp)

- **Layout** Show the first connection step with a framed sample QR icon and a typed alternative. In manual mode put guidance and the validation message beside the labeled HTTPS field.
- **Interaction** Scan the sample or decline camera access and type `https://desk.example.com`. Refuse malformed input, HTTP, loopback, embedded login details, paths, queries and fragments. Allow an explicit port. Editing clears the old validation result. Cancel discards the attempt.
- **Production** **Today** address validation is local. Storybook accepts only synthetic example.com and .test origins and never opens a camera. **Proposed SP-1, SP-2** bind the normalized origin and opaque invitation reference to the intended installation.

## app-verify

**Verify host** · [MobileAppConnect.tsx · Verify](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-01 · E6-02

[![Server address, short installation fingerprint and an unchecked confirmation](../src/previews/app-verify.webp)](../src/previews/app-verify.webp)

- **Layout** Put the complete normalized origin and short sample fingerprint together. Show product, version, protocol and sign-in requirement separately. Keep Confirm server disabled until the address and fingerprint are explicitly matched.
- **Interaction** Compare against a trusted display. Try checking, unreachable, wrong product, incompatible version, unexpected access, redirect, untrusted transport and absent or changed identity. Retry an unreachable server or edit the address. Missing identity offers a separate browser path. Cancel and Back discard confirmation.
- **Production** **Today** [health](../../mobile/src/health.ts) requires a successful `GET /health` reporting the configured product and `cd.v1`. The [gateway](../../web/server.mjs) also requires 401 from anonymous `GET /v1/sync/membership`. Refuse redirects. **Proposed SP-1** supplies the installation identity for independent comparison. A matching health response alone cannot establish identity.

## app-sign-in

**Sign in** · [MobileAppConnect.tsx · SignIn](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-02 · E6-05

[![Invitation details with per-workspace roles and device limits](../src/previews/app-sign-in.webp)](../src/previews/app-sign-in.webp)

- **Layout** After manual setup ask for a sample reference. For either path show account, verified origin, per-workspace roles, read and search limits, single use and expiry. Keep the trusted-host match and final approval separate.
- **Interaction** Enter `DEMO-INVITE` after a typed address. Request access, compare the sample words on the trusted host, check approval and continue to the picker. Cancel clears the attempt. A used, expired, mismatched or revoked invitation requires a fresh start. Session expired hides prior details and offers Sign in again.
- **Production** **Today** bearer access remains on the host. **Proposed SP-1, SP-2, SP-3** verify the installation, exchange the invitation once with independent approval and issue a device-bound grant. A future native client would use Keychain or Android Keystore. No real key or code is requested in this study.

## app-browser

**Browser search access** · [MobileAppConnect.tsx · BrowserAccess](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-03

[![A private browser code with no native navigation](../src/previews/app-browser.webp)](../src/previews/app-browser.webp)

- **Layout** Label the path Private browser. Show a one-use field and sample filler, then the index host, workspace, role and shared session lifetime. Keep native tabs and enrollment absent.
- **Interaction** Fill the sample and start a browser session. Try a consumed code, no indexes, replacement, expiry, confirmed logout or an unconfirmed reply. A new code is needed to restart. The B1 preview ends at access confirmation. Signing out affects every tab of this shared browser session.
- **Production** **Today** the [private gateway](../../web/README.md#trust-boundary) uses `GET /api/session`, `POST /api/session`, `GET /api/watch` and `POST /api/logout`. A 24-character code lasts five minutes and is consumed once. The search-only session lasts 30 minutes without renewal. A missing logout reply requires trusted-host follow-up.

## app-spaces

**Choose workspace** · [MobileAppConnect.tsx · Spaces](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-02 · E6-04

[![Engineering and Company choices with separate Member and Admin roles](../src/previews/app-spaces.webp)](../src/previews/app-spaces.webp)

- **Layout** Show server and account above a list of full-width choices. Mark selection with a check and pressed state. Put the effective role beside each name. Keep Open, Workspace access and Switch server separate.
- **Interaction** Select, then explicitly open the workspace. Use the signed-in header to change it. Compare one, several, changed role, removed workspace and hosted Personal. With none, offer refresh, sign-out or switching. Home is a temporary success view within this study until batch 2.
- **Production** **Today** `GET /v1/sync/membership` returns the caller’s roles for that server. **Proposed SP-3** narrows them to the device grant. Clear stale content and pending work before changing scope. Hosted Personal excludes notes held only on another device.

## app-accounts

**Servers and accounts** · [MobileAppConnect.tsx · Accounts](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-04 · E6-05

[![Two independent connections, with the active one labeled](../src/previews/app-accounts.webp)](../src/previews/app-accounts.webp)

- **Layout** Group each origin, account, selected workspace and active status. Give each Remove action its server name for assistive technology. Keep Add a server, Devices and Sign out distinct.
- **Interaction** Choose a server and confirm its workspace. Try matching workspace names, no servers, one unreachable connection or renewal due. Cancel a separate setup attempt without losing the existing selection. Remove opens confirmation. Device revoked replaces private details with a fresh invitation path.
- **Production** **Today** `GET /v1/sync/membership` provides the caller’s visible spaces per server. **Proposed SP-1, SP-3** bind each installation and connection independently, recheck grant revision and expiry, and block stale restoration or renewal.

## app-devices

**Devices** · [MobileAppConnect.tsx · Devices](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-05

[![This phone and a second tablet with last use and a sign-out action](../src/previews/app-devices.webp)](../src/previews/app-devices.webp)

- **Layout** Lead with this phone, last use and device limits. List other permitted devices or an explicit empty state. Put Sign out here below the list.
- **Interaction** Open the Travel tablet detail sheet and choose Lost this device? Preview desktop step opens a separate trusted desktop simulation outside the handset. Confirm there and inspect the receipt on the phone. Cancelling that step leaves the tablet active. An offline device may retain an approved summary until its lease expires.
- **Production** **Proposed SP-3** adds scoped devices, last-use information, revocation and receipts. Only the trusted host revokes another device. Repeat recovery for each connected server. **Proposed SP-4** bounds any offline lease.

## app-access

**Workspace access** · [MobileAppConnect.tsx · Access](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-04

[![The caller’s workspace role and effective device permissions](../src/previews/app-access.webp)](../src/previews/app-access.webp)

- **Layout** Keep the workspace title, caller role and phone limits together. Show a filtered roster only with both admin role and sufficient grant. Show a self-only explanation or unavailable-policy message otherwise.
- **Interaction** Use the reviewer role selector. Check self only, permitted roster, restricted grant, unavailable policy and role reduction. A downgrade clears visible roster details. Return to the workspace picker to switch. Role editing stays on desktop.
- **Production** **Today** `GET /v1/sync/membership` supplies the caller’s role. **Proposed SP-3, SP-11** determine effective methods and provide a separately authorized roster. A missing policy must hide other members.

## app-sign-out

**Sign out** · [MobileAppConnect.tsx · SignOut](../src/MobileAppConnect.tsx) · [mobile-app.css](../src/styles/mobile-app.css) · E6-05

[![A named connection and the effects of signing out on this phone](../src/previews/app-sign-out.webp)](../src/previews/app-sign-out.webp)

- **Layout** Identify the exact server and account before confirmation. Explain which local copies will be cleared and whether other accounts remain. Keep Cancel separate. Replace the confirmation with one outcome and its next step.
- **Interaction** Cancel to leave the account intact. Confirm to clear just the selected connection. Compare a server acknowledgement, remaining accounts and the last account. Offline removal and a lost reply report local clearance with remote uncertainty. Direct the owner to verify revocation on the trusted host.
- **Production** **Proposed SP-3, SP-4** revoke the device grant, return an acknowledgement and bound cached material. Local clearance covers drafts, notifications and summaries even without a reply. Keep independent accounts intact.
