# Implementing the design family

Use the [screen index](references/README.md) to find a visual target. It links the dark and light captures to the exact layout notes and implementation stories. The [epic register](plan/README.md#github-tracking) is the record of work. The Storybook is a working example with synthetic data. A screenshot or simulated control is never proof that a production feature or permission exists.

| Start here | Visual target | Engineering work |
| --- | --- | --- |
| Shared foundations | [Visual system](specs/contextdesk.md#foundations) · [Style sources](src/styles/tokens.css) | [E1 · #1229](https://github.com/chriscase/ContextDesk/issues/1229) · [Token specification](design/TOKENS.md) |
| Desktop, CLI, investigations, War Room | [Home](specs/contextdesk.md#home) · [Log Explorer](specs/contextdesk.md#logs) · [War Room](specs/contextdesk.md#war) | [E2 · #1230](https://github.com/chriscase/ContextDesk/issues/1230) · [Stories](plan/02-contextdesk.md) |
| Setup, private and shared Spaces | [First launch](specs/contextdesk.md#setup) · [Space selection](specs/contextdesk.md#spaces) · [Browser](specs/contextdesk.md#web) | [E3 · #1231](https://github.com/chriscase/ContextDesk/issues/1231) · [Stories](plan/03-spaces.md) |
| Independent agent workspace | [Command Center](specs/grokptah.md#command) · [Builder](specs/grokptah.md#builder) | [E4 · GrokPtah #633](https://github.com/chriscase/GrokPtah/issues/633) · [Stories](plan/04-grokptah.md) |
| Mobile companion | [Phone home](specs/mobile.md#mobile) · [Pairing](specs/mobile.md#pair) · [Decisions](specs/mobile.md#approval) | [E5 · #1232](https://github.com/chriscase/ContextDesk/issues/1232) · [Stories](plan/05-mobile.md) |
| Mobile app | [Verify host](specs/mobile-app.md#app-verify) · [Cited answer](specs/mobile-app.md#app-ask) · [Decision](specs/mobile-app.md#app-request) · [All 33 screens](references/README.md#mobile-app) | [E6 · 17 stories](plan/06-mobile-app.md) · [Server prerequisites](plan/mobile-app/SCOPE.md#5-server-prerequisites) · [Review paths](plan/mobile-app/SCREENS.md#guided-reviews) · No tracking issue |

## From a story to a patch

1. Locate the story ID, owner, dependencies and existing issue. Recheck current host APIs and permissions. Follow the existing issue when it already describes the work. Record any mismatch with the prototype and the smallest compatible adjustment.
2. Open the screen in [the gallery](README.md#open-it) with its hash. Try the listed interaction, keyboard traversal and back path. Read the corresponding section under `specs/`, then follow its links into the component and stylesheet. Inspect `src/model.ts` for prototype types and `src/main.tsx` for shell selection. A mock state store is only a scenario description.
3. Start with a reversible change on the owning production surface. Import the scoped desktop tokens where applicable. Reuse real host state and existing navigation. Preserve user themes, drafts, shortcuts, history, accessibility names and focus. Keep the Storybook outside the production import graph.
4. For each visible value record its owner, identity, freshness, absent state and retry path. For each action identify the grant, confirmation point, cancellation behavior and result receipt. Never translate a display label into an execution target. Verify changing the active host or workspace invalidates stale requests.
5. Include a before and after capture with synthetic data and a reproducible interaction test. Check constrained widths, light and dark, keyboard-only operation, reduced motion and zoom. Attach test results and list any residual acceptance criteria. Leave the story open until its real behavior is proved.

## Visual contract

Use the [versioned JSON](design/tokens.json) for exact values, including spacing, motion, radii, focus, elevation and native units. [Token generation](design/TOKENS.md) maps it to a local desktop scope in either product. The small table below is a quick check for a swapped theme or brand. Colors are sRGB.

| Role | ContextDesk dark | ContextDesk light | GrokPtah dark | GrokPtah light |
| --- | --- | --- | --- | --- |
| Canvas | `#0d1018` | `#f6f7fc` | `#0a1018` | `#f4f8fa` |
| Panel | `#151924` | `#ffffff` | `#121c27` | `#ffffff` |
| Raised control | `#1c2130` | `#f0f2f8` | `#192635` | `#edf4f6` |
| Border | `#292f3e` | `#d7dbea` | `#273647` | `#d2e1e5` |
| Primary text | `#eff2fb` | `#181932` | `#eff2fb` | `#181932` |
| Secondary text | `#a5adc1` | `#515976` | `#a5adc1` | `#515976` |
| Accent text | `#b09bff` | `#6541cd` | `#63dfd1` | `#006e69` |
| Solid primary | `#7557e8` | `#6445ce` | `#147975` | `#106866` |

- **Intent and contrast.** Use the accent for emphasis and selection. Pair solid primaries with on-primary text. The [GrokPtah prototype](src/styles/ptah.css) also uses a 115° gradient from `#75ebd5` to `#50d4cd` with `#0a302e` type on key actions. Keep the dark lettering on this gradient in both modes. Status colors accompany text or a symbol. Measure the composited result, including focus, disabled and hover states.
- **Typography.** The prototype bundles Inter variable and JetBrains Mono variable via Fontsource. See [font declarations](src/styles/tokens.css) and [licenses](scripts/notices.mjs). Keep production's local font aliases during migration. Compare line wrapping, variable weights and baseline alignment before changing a host font. Never depend on a remote font download. Body 14/21, title 26 at 600, heading 17 at 590 and compact labels 13 at 520 are the baseline. Larger display type is specified per screen.
- **Geometry.** Use the 4, 8, 12, 16, 24, 32 and 48 spacing steps. The standard surface is a 1 px outline with 14 px corners. Use 8 px for controls and 18 px for modal surfaces. Desktop production targets start at 36 px and coarse-pointer targets at 44 px. Increase the hit area for tiny prototype affordances. Use a 2 px focus ring outside a 3 px offset. Motion defaults to 140 ms and drops to zero with reduced motion.
- **Responsive layout.** Compare desktop at 1440 × 900 and a phone at 390 × 844. Check either side of the 760 and 1120 px shell transitions, then 320 px, 200% zoom and a wide display. Reflow content using available panel width. Confine horizontal scrolling to code panes, dense tables and timelines. Anchor status and composer actions outside those scrollers. Mobile production must also handle safe areas, text scale and the keyboard.
- **Brand and artwork.** Start with the [asset inventory and reproduction instructions](art/README.md). Use the [ContextDesk mark](art/marks/contextdesk.svg) and [GrokPtah mark](art/marks/grokptah.svg) as separate identities. Keep brand strings in the host branding module. Use the component sources for inline SVG instances with unique IDs. Decorative artwork is hidden from accessibility APIs and cannot intercept input. Use local vector assets or draw the seeded Canvas artwork. Never use a screen capture as UI.

## Host boundaries

The [offline discovery proposal](contracts/README.md) includes executable examples for selecting either service, matching a known installation and handling host changes before authentication.

| Surface | Source of truth | Preserve |
| --- | --- | --- |
| ContextDesk Tauri | Rust host, validated workspace scope and current preflight | No extra remote probes on empty chat. The initial Home treatment stays opt-in. Host policy controls every write. |
| Hosted web and Spaces | Authenticated server memberships and server-authoritative workspace revisions | Existing device-only personal memory remains local. Private hosting is a deliberate separate workspace. Reject unauthorized citations on access and on export. |
| Console and War Room | Canonical event IDs, original timestamps and reviewed case snapshots | Inspectable links, redaction, dissent and human decisions. Similar times alone never establish cause. |
| GrokPtah | Agent, Lane, Work, Run and runtime IDs from the owning service | Distinguish reading, selecting, retrying and executing. Reconnecting or merely opening a card cannot start work. Preserve existing expert tools. |
| Phone | Independent grants for each paired host | No provider keys or operator-wide credentials. A stale or offline decision cannot be saved to execute later. |

## Refresh the reference set

From `storybook/`, use Node 22.12+ or Node 24 and the [browser setup](README.md#extend-or-verify-the-collection). All artwork and screenshots must come from the offline synthetic examples.

```sh
npm ci
npm run previews
npm run references
node art/extract.mjs
npm run handoff:check
npm run lint
npm test
```

The small WebP thumbnails live in `src/previews/`. The [full-size manifest](references/screens.json) records the initial viewport, prompt, route and paired files. `npm run references` renders those viewports with motion reduced and the browser offline. Only deliberately reviewed changes should replace them. Rebuilding the Markdown index alone uses `npm run index:references`. The asset extraction command checks the actual components and keeps the included notices.

ContextDesk owns the interactive gallery and shared design source. GrokPtah carries a pinned local reference set for agent and phone work, with independent desktop tokens. Refresh the downstream snapshot only from a reviewed commit. No production build requires another repository.
