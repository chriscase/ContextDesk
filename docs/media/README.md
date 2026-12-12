# Public product media

## Studio captures in the project README

The [project README](../../README.md) uses four source-built interfaces in dark mode. All names, messages, measurements and case records are examples. The screenshots show visible interactions. They cannot establish model quality or native packaging support.

| Open full size | Surface | Dimensions | App-source SHA |
| --- | --- | --- | --- |
| [studio-home.png](gallery/studio-home.png) | Studio Home with recent chats and a generic local model label | 1440 × 1080 PNG | `aa8bb5ecb2ce450d34c75394c7341f3c5723c234` |
| [studio-logs.png](gallery/studio-logs.png) | Merged Log Explorer comparison with matching trace IDs and a clock warning | 1440 × 956 PNG | `aa8bb5ecb2ce450d34c75394c7341f3c5723c234` |
| [studio-sample.png](gallery/studio-sample.png) | Keyword matches and the latency chart in the loopback reader | 1440 × 900 PNG | `aa8bb5ecb2ce450d34c75394c7341f3c5723c234` |
| [studio-war-room.png](gallery/studio-war-room.png) | Studio Situation tab with recorded case activity and open questions | 1440 × 980 PNG | `02b26ce5b35ca155aa8eafa2bc8cad8e976c6a7f` |

To reproduce the first three images, run the following from a checkout of the recorded desktop source with Node 24 and Playwright Chromium installed. Set `CHROMIUM_PATH` to use another Chromium executable. Review each output before copying it into the gallery.

```sh
cd desktop
npm ci
README_SCREENSHOT_DIR=/tmp/contextdesk-captures node --test --test-concurrency=1 scripts/demo-browser.mjs scripts/log-comparison-browser.mjs scripts/studio-browser.mjs
```

- **Home** renders the desktop React shell against synthetic host reads. The local model label is generic and the Copilot question remains unsent.
- **Log Explorer** uses two synthetic lanes with 120 events. The test checks the matching trace ID, the interval and the clock warning before capture.
- **Sample** runs the loopback demo and searches the bundled checkout records without a model or native bridge.
- **War Room** reuses the exact [Studio gallery image](../../storybook/implementation/case.png) from the public synthetic case. From `collab/`, run `npm ci` and `npm run demo`. Sign in as `demo` with password `demo`, choose Studio and open the checkout investigation on Situation at 1440 × 980. Timestamps reflect the local run. The activity chart counts recorded case events, independently of the log timestamps.

## Earlier packaged desktop captures

[Logs library](gallery/logs-library-demo.png) · [Investigation](gallery/log-explorer-investigation.png) · [Appearance](gallery/help-appearance.png)

### Exact app-build capture template

`docs/media/public-assets.json` is the authority for which app-source SHA each
published frame came from, so this document states it **per file** rather than
in aggregate. The three native packaged-application frames were not captured
from one build — that subset spans the two app-source SHAs recorded below. The
War Room table separately records its loopback web-demo source SHAs. Later
documentation-only commits may advance repository `HEAD` without changing a
captured application surface.

| Property | Required value |
| --- | --- |
| App | Packaged macOS `.app` from `desktop/src-tauri/target/release/bundle/macos/ContextDesk.app` |
| Capture method | Native packaged-app window capture, cropped to the application window |
| Updater signing | Public key present; private key intentionally unset for the local unsigned bundle |

| File | Surface | Dimensions | App-source SHA |
| --- | --- | --- | --- |
| `gallery/logs-library-demo.png` | Synthetic 25,000-event corpus in the Logs library | 1100 × 760 PNG | `4cbdf664a794af3f424cd5bba8a4c621c3df3bae` |
| `gallery/log-explorer-investigation.png` | Synthetic Log Explorer investigation with aligned CPU/heap/client tracks, two lanes, payload-focused rows, and the chat rail collapsed | 1195 × 768 PNG | `fb30c99638a7c443c0d6acd23f914f865b9577eb` |
| `gallery/help-appearance.png` | Demo-datasets Help article with the public Appearance picker open | 1100 × 760 PNG | `4cbdf664a794af3f424cd5bba8a4c621c3df3bae` |

`scripts/check_public_media.mjs` requires every `sourceSha` recorded in the
ledger to appear in this file, so a recapture cannot silently leave this table
naming a build that no longer produced the frame.

It also requires every image the top-level `README.md` publishes to be a ledger
entry. Enforcement covers the three forms GitHub renders — inline
`![alt](path)`, reference style (`![alt][label]` with its `[label]:`
definition, including the collapsed and shortcut spellings), and raw
`<img src="path">`. Remote `http(s)`/`data:` sources are skipped as
non-repository media. Local raster syntax the checker cannot resolve — an
`<img>` whose `src` is not a quoted literal, or a reference image naming a
raster with no definition — is rejected rather than ignored.

The exact Git blob identities and completed byte-level publication review are
recorded in `docs/media/public-assets.json`.

## War Room web capture set

The War Room frames are captured from the loopback synthetic web demo, not
from a live provider or a customer installation. Each frame records its exact
source SHA below and uses the deterministic, memory-backed checkout-timeout
fixture. The browser viewport is 1440 × 1000; no provider/model inventory,
credential, private path, or non-synthetic corpus is visible.

| File | Surface | Dimensions | Source SHA | Fixture |
| --- | --- | --- | --- | --- |
| `gallery/war-room-overview.png` | Overview activity feed and active investigation | 1440 × 1000 PNG | `5508e9e63b540d1ba5080fc7d70eecd74f08e332` | Synthetic checkout-timeout War Room demo |
| `gallery/war-room-capture-analyze.png` | Capture provenance, imported-output boundary, and corpus intake | 1440 × 1000 PNG | `5508e9e63b540d1ba5080fc7d70eecd74f08e332` | Synthetic checkout-timeout War Room demo |
| `gallery/war-room-analyze.png` | Workstreams and the beginning of the investigation-owned Log workbench, including its current open-pane count | 1440 × 1000 PNG | `cddc38fb0088f377b124fc30cf5c76c0c4234cb4` | Synthetic checkout-timeout War Room demo |
| `gallery/war-room-compare-decide.png` | Comparison lab, evidence, deep links, and lane focus | 1440 × 1000 PNG | `5508e9e63b540d1ba5080fc7d70eecd74f08e332` | Synthetic checkout-timeout War Room demo |
| `gallery/war-room-decide-export.png` | Human decision journal, recorded comparison context, and share-safe export boundary | 1440 × 1000 PNG | `c7d0ca8b364ff5336cc2a95dc4f2c22ce175cbcf` | Synthetic checkout-timeout War Room demo |
| `gallery/war-room-export.png` | Portable archive download and dry-run controls with exact-restore warning | 1440 × 1000 PNG | `c7d0ca8b364ff5336cc2a95dc4f2c22ce175cbcf` | Synthetic checkout-timeout War Room demo |

**Known residual — this is not a single-build gallery.** The Analyze frame was
refreshed at `cddc38fb0088f377b124fc30cf5c76c0c4234cb4`; the two Decide/export
frames were refreshed at `c7d0ca8b364ff5336cc2a95dc4f2c22ce175cbcf`;
and the Overview, Capture, and Compare frames remain exact captures of
`5508e9e63b540d1ba5080fc7d70eecd74f08e332`. The three native desktop frames
still span earlier packaged-app builds. `gallery/logs-library-demo.png`
predates the Logs toolbar regrouping. Closing that residual requires a full
recapture from one freshly built release; it cannot be discharged by editing
this file.

## Publication privacy gate

Native acceptance evidence and public product imagery are different artifacts.
Acceptance captures may remain outside Git when they contain useful but
owner-specific state. An image is publishable only after a human or agent
reviews the exact final bytes and records them in the public-media manifest.
The manifest is a review ledger, not an OCR or secret-scanning claim.

Before adding or replacing a public image, verify all of the following:

- no provider or model dropdown is open;
- no personally named provider profile, private model inventory, or
  owner-specific selected model is visible;
- no API key, token, credential prompt, account identifier, or notification
  dialog is visible;
- no absolute local path, private hostname, customer or company name, or
  non-synthetic corpus title is visible;
- no private chat content, evaluator truth, developer diagnostic payload, or
  tool trace exposes information that the ordinary product UI should withhold;
- the frame uses a deterministic synthetic fixture and contains no company
  data;
- the capture has no clipped controls, overlapping panes, accidental tooltip,
  hover card, popover, or content touching a window edge without intentional
  padding;
- its README caption and alt text claim only what the frame actually shows;
- its exact app-source SHA, fixture, dimensions, theme, and
  publishability review are recorded; and
- every raster under `docs/media/` appears exactly once in the complete
  `public-assets.json` ledger.

When the model control is not part of the story, collapse the chat rail or crop
the control out. When it is part of the story, use an intentionally generic
documentation profile created for public captures. Never rely on hiding a
choice in the UI as a security boundary, and never edit a screenshot to imply
that an untested model or provider was used.

## Recapture procedure

1. Build one packaged application and capture every frame from it, so the
   gallery stops spanning two builds (see the residual above). Record that one
   app-source SHA against every replaced frame in the ledger. A later
   repository `HEAD` is acceptable only when every intervening change is
   documentation-only and cannot alter the packaged application bytes.
2. Check out that exact app-source SHA in an isolated worktree and build it:

   ```sh
   cd desktop
   CARGO_TARGET_DIR="$PWD/src-tauri/target" \
     npm run tauri:build -- --bundles app
   ```

   A missing updater-signing private-key error after the `.app` is produced is
   expected. Do not request, create, expose, or simulate a release signing key.

3. Open
   `desktop/src-tauri/target/release/bundle/macos/ContextDesk.app` and capture
   only the application window using deterministic synthetic data.
4. Capture these final states:
   - Logs library: installed synthetic demo corpus, settled import summary, no
     menus, diagnostics, private paths, chat, or model controls.
   - Log Explorer: synthetic 25k corpus, two composed lanes, aligned time,
     optional synthetic CPU/heap/client tracks, payload-focused rows, timeline
     and investigation controls, chat rail fully collapsed, and no hover cards
     or popovers.
   - Help: demo-datasets article with only the public Appearance theme names,
     descriptions, and palettes visible.
5. Review the exact final pixels against the publication privacy gate.
6. Replace every pending dimensions marker with the measured width and height.
7. Calculate each final image's Git blob ID and create the complete
   `docs/media/public-assets.json` ledger using the exact app-source SHA above,
   not the later documentation commit SHA.
8. Validate before committing:

   ```sh
   node --test scripts/check_public_media.test.mjs
   node scripts/check_public_media.mjs
   git diff --check
   git status --short
   ```

   The media validator must report the complete checked-in ledger with every
   path, source record, and published reference valid. Render the README once
   more and visually inspect every referenced image and caption before
   publication.

If any crop is changed after review, repeat the pixel review, dimension
measurement, Git blob calculation, manifest update, and validation. The exact
final bytes—not an earlier capture—are the publication artifact.
