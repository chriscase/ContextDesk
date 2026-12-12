# ContextDesk design Storybook

Browse **29 interactive studies** for the desktop, War Room, CLI, GrokPtah and a proposed phone companion. This is a standalone React gallery with a search box, review paths and permanent hash routes. The production apps do not import it.

![Home screen with a scoped question composer, recent work and connected sources](src/previews/home.webp)

## Open it

From the repository root, with Node 22.12+ or Node 24 and npm installed, run the following commands.

```sh
cd storybook
npm ci
npm run dev
```

Open the URL printed by Vite. Choose **Storybook** in the lower left or append `#catalog` to the URL. Press **/** in the gallery to search, then **Enter** to open the first match. In a review, use the arrows to change screens, **Focus view** to hide the controls, or **Storybook** to return. The sun and moon controls switch themes. In the desktop shell, **Ctrl/⌘ K** opens workspace search.

For a portable copy, run `npm run build` and open **dist/index.html**. This generated file includes the code, previews, fonts, icons and license notices. The source `index.html` is the Vite entry and needs the dev server. Build output stays out of Git.

The examples are synthetic. Supply only fictional data. The demo never calls a model, opens a database, reads a local folder, issues a command, schedules a reminder or approves a real run. The composer matches sample topics. Unrecognized questions offer examples. Some settings reset on navigation. A refresh resets the entire preview.

## Three guided reviews

| Start in the gallery | What to try | Decision to evaluate |
| --- | --- | --- |
| From question to memory | In Ask, open citation 2. Save an edited draft, accept it in Memory, then choose **Recall in chat**. | Can a person tell a saved fact from an unreviewed suggestion? |
| Investigate a timeout | In Log Explorer isolate trace `8fa21d`. Choose **Evidence map** and **Shared trace**. Compare findings in the War Room, record a next action and preview the build handoff. | Would a reviewer mistake a nearby deployment for a proven cause? |
| Review a remote run | Open Atlas’s request. Switch the phone offline from its status menu, reconnect and grant one test. Check the desktop receipt. | Can the reviewer see which command, host and run the approval covers? |

For a different pace, switch **Engineering → Personal**. The train example combines a local reservation with a saved preference. Turn off the boarding buffer to see the recommendation change. Work sources stay out of that example.

## Screen index

| Chapter | Direct routes |
| --- | --- |
| Workspace | `#home` · `#ask` · `#archive` · `#research` · `#memory` · `#skills` · `#personal` |
| Connections | `#welcome` · `#sources` · `#connect` · `#models` · `#access` |
| Investigations | `#import` · `#logs` · `#map` · `#quality` · `#console` |
| War Room | `#team` · `#war` · `#review` |
| GrokPtah | `#agents` · `#run` · `#build` · `#service` |
| Mobile | `#mobile` · `#answer` · `#alert` · `#watch` · `#approval` |

| One trace, two services | A private agent host | Mobile review |
| --- | --- | --- |
| ![Aligned event timeline](src/previews/logs.webp) | ![Agent overview](src/previews/agents.webp) | ![Approval on mobile](src/previews/approval.webp) |

See [Product direction and integration notes](DIRECTION.md) for the current implementation, proposed changes, provider constraints and a suggested build sequence.

## Extend or verify the collection

1. Add a route in [model.ts](src/model.ts), its title and review prompt in [stories.ts](src/stories.ts), and the screen in [main.tsx](src/main.tsx). Keep synthetic data independent of the application hosts.
2. Use semantic colors from [tokens.css](src/styles/tokens.css) and a scoped stylesheet under `src/styles`. The product name comes from [branding.toml](../branding.toml). The gallery artwork uses local Canvas and SVG rendering.
3. Run `npm run previews` after a visual change to regenerate the small WebP thumbnails from the compiled demo. Inspect changes before committing. Review paths live in [Catalog.tsx](src/Catalog.tsx).
4. Run `npm run lint` for formatting and `npm test` for strict TypeScript, production build and browser checks. The tests serve the generated HTML from memory in an offline browser, then check layouts and linked workflows. Use `npm run format` to apply formatting.

For browser checks and thumbnail generation, set `CHROMIUM_PATH` to an installed Chromium executable, use the detected Linux system Chromium, or install the Playwright browser with `npx playwright install chromium`. No app backend, Tauri installation, account, model download or API key is needed.
