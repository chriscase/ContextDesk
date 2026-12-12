# Mobile companion

A React Native app for iOS, Android and web built with Expo SDK 58. Service data is read-only. Choose ContextDesk, GrokPtah or both. The fictional examples and Inter fonts are bundled, so you can explore the app offline once it loads. Sessions reset on reload.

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

GrokPtah remote probes require service authorization. The app does not contact that service. Live data requires separately scoped, revocable mobile grants for each product. No persistent storage, background subscriptions, push delivery, model calls or capture permissions are used.

## Verification

```sh
npm run typecheck
npm test
npm run build
npm run test:web
```

The Node tests cover source selection, unsupported projections, cross-space isolation, duplicate records, answer lookup, private note confirmation, destination checks and the public probe contract. The browser test needs Chromium at `/usr/bin/chromium`, a `CHROMIUM_PATH` override or a Playwright browser installed with `npx playwright install chromium`. It loads the web export in an offline browser, fulfills the health response in memory, and checks navigation at 320, 390 and 430 px. Set `SCREENSHOTS=artifacts/screens` to save captures.

The following command generates Hermes bundles for both native platforms. Signing, installation and device testing are separate checks.

```sh
npx expo export --platform android --platform ios --output-dir artifacts/native
```

See the [design references](../storybook/specs/mobile.md) and [rollout plan](../storybook/plan/05-mobile.md). This package implements the sample flows for E5-01 and E5-04 through E5-09. Secure enrollment, live research, streaming, native media acquisition, durable notes, delegation and one-time decisions remain future work.
