# ContextDesk design Storybook

Browse **86 interactive studies** for ContextDesk desktop and web, setup, Spaces, War Room, CLI, the standalone GrokPtah app, the mobile companion and the ContextDesk-only **Mobile app**. The [implementation plan](plan/README.md) connects every study to one or more of **82 stories**. This standalone React gallery includes search, guided reviews and permanent hash routes. The production apps do not import it.

![Home screen with a scoped question composer, recent work and connected sources](src/previews/home.webp)

![GrokPtah Command Center with one decision, agent status and recent work](src/previews/command.webp)

## Implement a design

Start with the [engineering handoff](HANDOFF.md). Browse [full-size dark and light studies](references/README.md), [semantic colors and typography](design/TOKENS.md), [SVG and Canvas artwork](art/README.md) and [the five tracked epics](plan/README.md#github-tracking). The [Mobile app plan](plan/06-mobile-app.md) adds 17 E6 stories without a tracking issue. Each reference links to layout, behavior, source and acceptance criteria.

See [the desktop, War Room, browser and mobile implementations](implementation/README.md) for the opt-in switch, test paths, current screenshots and remaining work.

## Open it

**For a downloaded review copy**, extract the ZIP first and open the supplied Storybook HTML in a browser. The gallery includes its own scripts, styles, fonts, previews and license notices. No server or installation is required. If a file viewer blocks scripts, save the HTML and open it in a browser with JavaScript enabled.

**For a source checkout**, the top-level `storybook/index.html` is the Vite template. From the repository root, with Node 22.12+ or Node 24 and npm installed, run the following commands.

```sh
cd storybook
npm ci
npm run dev
```

Open the URL printed by Vite to start in the gallery. Press **/** in the gallery to search, then **Enter** to open the first match. In a review, use the arrows to change screens, **Focus view** to hide the controls, or **Storybook** to return. The sun and moon controls switch themes. In the desktop shell, **Ctrl/⌘ K** opens workspace search.

For the [33 Mobile app screens](references/README.md#mobile-app), append `#catalog/Mobile%20app` to the gallery URL or open `#app-welcome` directly. Use **Review settings** on the phone or the panel beside it to switch state and role. The panel distinguishes existing calls from [proposed server support](plan/mobile-app/SCOPE.md#5-server-prerequisites). **Reset this study** restores the sample. The **Mobile** chapter keeps the separate two-product companion.

To produce portable copies, run `npm run build` from `storybook/`. Share the self-contained files from `dist/`. Build output stays out of Git.

| File | Opens directly to |
| --- | --- |
| **dist/index.html** | The complete design gallery |
| **dist/ContextDesk.html** | ContextDesk Home |
| **dist/GrokPtah.html** | GrokPtah Command Center |

The examples are synthetic. Supply only fictional data. The demo never calls a model, opens a database, reads a local folder, issues a command, schedules a reminder or approves a real run. The composer matches sample topics. Unrecognized questions offer examples. Some settings reset on navigation. A refresh resets the entire preview.

## Find the work behind a screen

Open **Implementation plan** in the gallery or jump to `#plan`. Browse by epic, filter new capabilities, search for a file or issue, and follow prerequisites. Choose a screen in a story, then **Stories** in the review strip to see its related work. Try `#plan/E4-12` for the agent builder. Export the full plan as JSON or download one story as Markdown. See [delivery order and release checks](plan/README.md).

## Guided reviews

| Start in the gallery | What to try | Decision to evaluate |
| --- | --- | --- |
| Build your first agent | Open the builder. Try the CI investigator, then type “Read only and limit to 10 minutes”. Review the scope, save the agent and inspect the paused routine. Try a private planning brief next. | Can you predict which work requires approval, where results go and when the agent will stop? |
| Connect your spaces | Review a server plan, simulate a failed migration, recover, then pair a device. Search Engineering and Company together and switch to Personal. | Are the current host, members and offline limits obvious? |
| From question to memory | In Ask, open citation 2. Save an edited draft, accept it in Memory, then choose **Recall in chat**. | Can a person tell a saved fact from an unreviewed suggestion? |
| Investigate a timeout | In Log Explorer isolate trace `8fa21d`. Choose **Evidence map** and **Shared trace**. Compare findings in the War Room, record a next action and preview the build handoff. | Would a reviewer mistake a nearby deployment for a proven cause? |
| Review a remote run | Open Atlas’s request. Switch the phone offline from its status menu, reconnect and grant one test. Check the desktop receipt. | Can the reviewer see which command, host and run the approval covers? |
| Join and verify an answer | Try a changed fingerprint, then reset. Join Engineering, search for Copilot access and inspect a passage. Ask in the same workspace, open citation 2 and try a missing citation. | Can a member tell which server they joined, where the answer came from and when its evidence cannot be verified? |

For a shorter Mobile app review, choose **Review a shared note once**. In Activity, open **Shared seat checklist**. Compare a member with an admin who has a separate decision grant. Try **Offline** and **Unknown outcome**, then distinguish the decision receipt from confirmed publication in Memory. Both [walkthroughs](plan/mobile-app/SCREENS.md#guided-reviews) use the review strip to move between studies. Moving between studies never approves a request.

For a different pace, switch **Engineering → Personal**. The train example combines a local reservation with a saved preference. Turn off the boarding buffer to see the recommendation change. Work sources stay out of that example. This local memory stays on the device. The Personal space on a private host is an explicitly separate workspace.

## Screen index

| Chapter | Direct routes |
| --- | --- |
| Workspace | `#home` · `#ask` · `#archive` · `#research` · `#memory` · `#skills` · `#personal` |
| Connections | `#welcome` · `#sources` · `#connect` · `#models` · `#access` |
| Spaces | `#setup` · `#server` · `#join` · `#spaces` · `#scope` · `#members` · `#sync` · `#web` |
| Investigations | `#import` · `#logs` · `#map` · `#quality` · `#console` |
| War Room | `#team` · `#war` · `#review` |
| GrokPtah | `#command` · `#builder` · `#conversations` · `#queue` · `#routines` · `#projects` · `#knowledge` · `#tools` · `#approvals` · `#costs` · `#agents` · `#run` · `#build` · `#service` |
| Mobile | `#mobile` · `#answer` · `#alert` · `#watch` · `#approval` · `#inbox` · `#pocket` · `#pair` · `#capture` · `#assign` |
| Mobile app | `#app-welcome` · `#app-add-server` · `#app-verify` · `#app-sign-in` · `#app-browser` · `#app-spaces` · `#app-accounts` · `#app-devices` · `#app-access` · `#app-sign-out` · `#app-home` · `#app-search` · `#app-results` · `#app-passage` · `#app-ask` · `#app-history` · `#app-sources` · `#app-source` · `#app-skills` · `#app-memory` · `#app-note` · `#app-sync` · `#app-activity` · `#app-request` · `#app-watchers` · `#app-watcher` · `#app-incidents` · `#app-trace` · `#app-more` · `#app-status` · `#app-notify` · `#app-settings` · `#app-cache` |
| Foundation | `#foundations` |

| One trace, two services | A private agent host | Mobile review |
| --- | --- | --- |
| ![Aligned event timeline](src/previews/logs.webp) | ![Agent overview](src/previews/agents.webp) | ![Approval on mobile](src/previews/approval.webp) |

See [Product direction and integration notes](DIRECTION.md) for the current implementation, proposed changes, provider constraints and a suggested build sequence.

## Extend or verify the collection

1. Add a route in [model.ts](src/model.ts), its title and review prompt in [stories.ts](src/stories.ts), and the screen in [main.tsx](src/main.tsx). List the screen on a relevant [implementation story](plan/README.md). Keep synthetic data independent of the application hosts.
2. Use semantic colors from [tokens.css](src/styles/tokens.css) and a scoped stylesheet under `src/styles`. The product name comes from [branding.toml](../branding.toml). The gallery artwork uses local Canvas and SVG rendering.
3. Run `npm run previews` after a visual change to regenerate the small WebP thumbnails from the compiled demo. Inspect changes before committing. Review paths live in [Catalog.tsx](src/Catalog.tsx).
4. Run `npm run lint` for formatting and `npm test` for strict TypeScript, production build and browser checks. The tests check each launcher without a server, then exercise layouts and linked workflows. When managed Chromium blocks local file navigation, the launcher checks render the HTML from memory and report the fallback. Use `npm run format` to apply formatting. Run `npm run references` to refresh full-size captures and the index, keep only reviewed routes, then verify the manifest and story links with `npm run handoff:check`.

For browser checks and thumbnail generation, set `CHROMIUM_PATH` to an installed Chromium executable, use the detected Linux system Chromium, or install the Playwright browser with `npx playwright install chromium`. No app backend, Tauri installation, account, model download or API key is needed.
