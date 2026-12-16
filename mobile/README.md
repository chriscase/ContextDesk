# Mobile companion

A React Native app for iOS, Android and web built with Expo SDK 58. By default, choose ContextDesk, GrokPtah or both and explore bundled examples offline. Sample sessions reset on reload. An optional [hosted phone layout](#hosted-phone-layout) provides live, read-only keyword search in a browser.

| Home | Incident evidence | Personal trip |
| --- | --- | --- |
| ![Home in the Engineering sample](docs/home.png) | ![Checkout trace with the pool timeline](docs/incident.png) | ![Train departure time in the Personal space](docs/personal.png) |

## Run locally

Use Node.js 24.3+ on the 24.x line and npm. Start in this directory so npm uses the isolated lockfile. Keep [branding.toml](../branding.toml) in the repository root. Expo reads the product name and slug at config time.

```sh
npm ci
npm run web
```

For a simulator or device, run `npm start` and use a compatible SDK 58 Expo client. Expo’s development server must be reachable from that client. The app itself needs no account, model key or host setup. For a static web export run `npm run build` and serve the contents of `dist/` at the site root.

## Hosted phone layout

Use a private, single-operator [browser gateway](../web/README.md) to search actual ContextDesk indexes. This layout has no demo records, personal capture, model calls or GrokPtah access.

1. In `mobile/`, run `npm ci` and `npm run build`. Keep the default asset paths. Restart the gateway after each rebuild.
2. Follow the [gateway setup](../web/README.md#first-run) at the repository root. Include `CONTEXTDESK_WEB_COMPANION=1` in the environment of the gateway process alongside the upstream origin, member key and workspace list. Keep the key on the server.
3. Open **Phone layout** at the exact gateway origin, for example [the local companion](http://127.0.0.1:4312/companion/). Loopback reaches the current device only. For another device, use a dedicated trusted HTTPS origin as described in the [gateway security notes](../web/README.md#trust-boundary).
4. This page shares the gateway's 30-minute HttpOnly browser session. If signed out, enter the one-use 24-character code from the private terminal within five minutes. Never place codes in a URL. The browser never needs a member key.
5. Check the index host, workspace and role before entering keywords. Expand a passage to inspect its filename, lines, excerpt and match score. **Sources** groups by workspace and temporary source number. One workspace returns up to 12 passages. **Compare with** returns up to six per workspace, ranked separately. If either side fails, both remain empty.
6. Changing a workspace clears the query and results. **Sign out** revokes the shared session across tabs. Press Enter in the gateway terminal to revoke and issue a new code. The gateway checks access periodically and on return to a visible tab. Revocation cannot recall previously delivered text from another screen.

Hosted search runs only in the web export at `/companion/` with the gateway's `search-v1` marker over HTTPS or loopback HTTP at `127.0.0.1`. This marker selects the interface. The gateway enforces access. All API requests use the same origin, including the session guard's `/api/watch` check. Native bundles omit the hosted adapter.

The client keeps queries and passages in memory and clears them on page exit, expiry or failed session checks. Returning through the browser's back-forward cache can resume only the previous session version. If another tab has replaced it, sign in again. Sign-out uses an independent keepalive request so leaving the page does not cancel it. Wait for **Signed out** to confirm the server received it.

## Try the samples

1. Choose **Both services** and open the morning brief. Select the checkout summary, then inspect the two timestamped passages on trace `8fa21d`.
2. Open **Ask** and choose the GitHub Copilot question. Touch either numbered claim or its source row. Saved answers use local keyword matching. A question without a matching example or local note returns suggestions.
3. Open **Agents** and inspect Atlas run #184. The timeline shows completed steps and where the sample paused. The app cannot submit, approve, retry or modify work.
4. Filter **Inbox** by origin. Switch **Spaces** to Personal and check the train departure, packing list and Piper. The selection replaces all current records and dismisses the previous detail view. These are simulated spaces. Device-only personal memory stays on its original device.
5. Use **Change services** to test either service independently. Each omitted adapter receives zero reads. A tab for an omitted service shows a service selection action.

## Private session notes

Choose **ContextDesk** or **Both services**. From **Home → Capture**, enter up to 500 characters or edit sample text from Voice, Photo or Link. The samples use a prewritten transcript, image text and a plain URL. Capture never opens a link, reads media or requests permissions.

**Review draft** shows the exact text, source, space and audience. Choose **Edit note** to revise it, **Discard draft** to leave without saving or **Confirm save** to keep one note in memory. Leaving the editor discards unsaved drafts. The note stays private to this session even in Engineering. No capture data goes to a server, agent or model.

Use **Inbox → All** or search for a phrase in **Ask**. Note lookup matches text without regard to case. Switching spaces or using GrokPtah alone hides those notes. Switch back in the same session to read them again. Reloading the app or ending its process clears them. Use sample content only.

[See the capture screen](docs/capture.png) · [See the confirmation sheet](docs/review.png)

## Optional compatibility check

Choose ContextDesk or Both services to see **Spaces → Check a host**. Enter an HTTPS origin and tap **Check compatibility** to issue a single unauthenticated `GET /health`. The request omits credentials, rejects redirects and has a five-second timeout. Only a JSON reply within 4 KiB matching the configured product, `ok: true` and protocol `cd.v1` qualifies. This checks the public response format. It cannot authenticate the server, pair a device or replace the offline data. The web build also requires the host to permit the browser origin.

GrokPtah remote probes require service authorization. The app does not contact that service. Live native data requires separately scoped, revocable mobile grants for each product. The standalone samples use no persistent storage, background subscriptions, push delivery, model calls or capture permissions.

## Verification

```sh
npm run typecheck
npm test
npm run build
npm run test:web
```

The Node tests cover sample isolation, answer lookup, private note confirmation, destination checks and the public probe contract. They also verify hosted request bodies, credentials policy, stale responses, scope changes, malformed citations, session replacement and expiry.

The browser tests need Chromium at `/usr/bin/chromium`, a `CHROMIUM_PATH` override or a Playwright browser installed with `npx playwright install chromium`. They load the export offline and simulate the health and gateway replies in memory. They exercise the standalone samples at 320, 390 and 430 px, then test the hosted boundary, sign-in, comparison, source expansion, credential reset and sign-out. Set `SCREENSHOTS=artifacts/screens` to save captures. See [gateway tests](../web/README.md#automated-verification) for real loopback integration.

The following command generates Hermes bundles for both native platforms. Signing, installation and device testing are separate checks.

```sh
npx expo export --platform android --platform ios --output-dir artifacts/native
```

See the [design references](../storybook/specs/mobile.md) and [rollout plan](../storybook/plan/05-mobile.md). This package implements the sample flows for E5-01 and E5-04 through E5-09 plus browser-only keyword search. Secure native enrollment, agentic research, streaming, native media acquisition, durable notes, delegation and one-time decisions remain future work.
