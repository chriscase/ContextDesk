# ContextDesk implementation gallery

The [design gallery](../references/README.md) shows the target. These screenshots show the current applications on `integrate/design-studio`. The [story status](STATUS.md) records what still needs engineering and verification. The [GrokPtah gallery](https://github.com/chriscase/GrokPtah/blob/integrate/design-studio/storybook/implementation/README.md) covers the independent agent app.

## Desktop

To explore the checkout incident without installing the desktop host, follow the [browser walkthrough](../../README.md#try-the-demo). Use `npm run demo` in `desktop/` for loopback or `npm run demo:static` for one HTML file. Both use the first-run sample reader and add four direct links to the relevant lines. Run `npm run test:demo` with Chromium to exercise the demo. [Capture instructions](../../docs/media/README.md) cover the sample, Home, the merged timeline and War Room.

On a clean profile choose **Try sample data** to search a checkout incident offline. Follow a citation to the original lines. The sample stays separate from real folders, models, transcripts and memory. **Start on this computer** opens the existing local setup. Configured profiles retain their startup flow.

| First run | Offline passage |
| --- | --- |
| [![First run with local and sample choices](first-run.png)](first-run.png) | [![Cited local sample](offline.png)](offline.png) |

Select **Settings → Appearance → Show workspace Home in new chats**, then **New chat**. The switch starts off. It applies to the sidebar, Home, conversations and settings on this device. A previous chat linked to a log corpus still opens its triage view. Turn off the switch to restore the original layout. The two layouts remember independent rail choices and widths.

![Desktop Home with a local workspace, three conversations and the prompt composer](home-dark.png)

- A prompt starter fills the composer for review. Selecting a recent conversation opens the existing session. Neither action sends a request to a model.
- Use Ctrl+K or Cmd+K, type **Open Tasks** and press Enter. Return to chat after resizing. The draft stays attached to the session. The compact rail opens a drawer. Escape returns focus to its toggle.
- Home uses host-authorized workspace information. During active indexing it polls a single snapshot at a time. Missing, partial and unverified states remain visible. **Sources** opens the existing connection settings. Confluence checks that persist settings ask before saving. An empty space filter can include every upstream space the credential can access.
- **AI / Models** shows scope and credential status for the draft. Use the existing checks to test a provider. Settings previews do not validate access or guarantee a billing route.
- Open a numbered citation to inspect the title and location. File and log actions use the original authorized host paths. A missing or ambiguous identifier cannot silently select another corpus.

| Light, incomplete setup | Forest, unverified provider | Compact desktop |
| --- | --- | --- |
| [![Setup recovery](home-light.png)](home-light.png) | [![Existing theme](home-forest.png)](home-forest.png) | [![Compact layout](home-compact.png)](home-compact.png) |

| Connector scope | Model routing | Chat citations |
| --- | --- | --- |
| [![Sources](settings-sources.png)](settings-sources.png) | [![Model](settings-model.png)](settings-model.png) | [![Inline inspector](citation.png)](citation.png) |

## Review an answer and resume a conversation

In Studio, choose **Review for memory** on a completed answer from the current workspace. Check the note, edit it and approve it for future use. Editing clears approval. The new project note uses the existing host redaction path. Open **Memory** to inspect the recorded text. A missing receipt is uncertain, so check the store before trying to save again. Historical conversations without a verified workspace can open the review inbox. Log-linked answers cannot use this shortcut.

In **History**, search across chats and open the record first. Check the saved skill and any linked log corpus, then resume. Restore archived or trashed chats before resuming. **Skills** opens the library, where module access is reviewed separately from enabling a playbook. The current catalog cannot prove which historical version ran.

| Answer review | Session history | Skill library |
| --- | --- | --- |
| [![Review before saving](memory-review.png)](memory-review.png) | [![Session and linked evidence](history.png)](history.png) | [![Skill availability](skills.png)](skills.png) |

[Compact light editor](memory-review-light.png) · [Review rules](../../desktop/src/lib/engine/answerMemory.ts) · [History checks](../../desktop/src/components/panes/ChatArchivePane.studio.test.tsx)

## Investigations

Review an import before publication. Changing the preview, path, corpus name or selection requires fresh confirmation. Inspect omissions and parsing information. Log Explorer can merge the loaded records, move between errors and compare events on a shared trace. Timestamps are observations from different clocks. A short interval is a lead to investigate.

| Import review | Merged records |
| --- | --- |
| [![Import scope and exclusions](import.png)](import.png) | [![Different logs with a shared trace](logs.png)](logs.png) |

In War Room, select **Interface theme → Studio** in the account menu. Other themes and the default remain available. Open an investigation and inspect **Recorded activity**. The chart summarizes the loaded case activity. It counts case actions, independently of log event volume. Use the timeline and filtered views to inspect evidence, tasks and discussion. Leaving an unsent discussion draft asks before discarding it.

[![War Room recorded activity in Studio](case.png)](case.png)

[Compact investigation](case-compact.png) · [War Room implementation](../../collab/web/src/investigations/war-room/IncidentActivity.tsx)

### Pass a question to GrokPtah

In **Decide → Case export tools → Write a summary**, enter a non-identifying alias, a question, an observation, uncertainty and an expected check. The fields start empty. **Review JSON** shows the exact unsigned file. Editing starts a new review. Read every field for sensitive material before approving a download. Follow your organization's information-sharing rules. Checks for common secrets and copied text cannot detect every disclosure.

Open **Command Center → Build an agent → Import JSON** in GrokPtah. [Inspect the evidence](https://github.com/chriscase/GrokPtah/blob/integrate/design-studio/storybook/implementation/README.md#import-a-reviewed-summary) before choosing a Lane and defining instructions. The file cannot run a job, grant a read or send anything back to the case.

[![Manually authored summary with exact download preview](handoff.png)](handoff.png)

[Narrow layout](handoff-compact.png) · [Synthetic exchange file](../../collab/web/src/investigations/war-room/fixtures/reviewed-evidence.json) · [Export checks](../../collab/web/src/investigations/war-room/reviewed-evidence.ts)

## Browser search and mobile

The [single-operator gateway](../../web/README.md) searches authorized server indexes and shows cited lines. A comparison is explicit and stays on one server. [Local setup](../../web/SETUP.md) starts with a review of the folder and a private server configuration. The [React Native companion](../../mobile/README.md) has offline examples for either product, a public compatibility check and private session-only notes. The optional [phone browser layout](../../web/README.md#phone-layout) connects to the same gateway for live keyword search, workspace comparison and source inspection. Both clients clear the view when access changes. Native builds remain offline examples without device grants.

| Browser comparison | Narrow browser | Companion |
| --- | --- | --- |
| [![Two approved spaces](compare.png)](compare.png) | [![Phone browser](web-compact.png)](web-compact.png) | [![Shared mobile brief](../../mobile/docs/home.png)](../../mobile/README.md) |

| Phone browser | Light layout |
| --- | --- |
| [![Search with line references](phone-search.png)](phone-search.png) | [![Phone browser in light theme](phone-light.png)](phone-light.png) |

## Reproduction and evidence

All captures use synthetic records. Desktop Chromium exercises React with fixture host reads or a browser fallback. Component captures isolate specific settings, citation and import states. War Room uses the synthetic build. Browser captures use a loopback gateway with a synthetic upstream. A [separate test](../../web/live-server.mjs) uses a disposable Rust server and a real keyword index for both browser layouts. These do not certify an installed Tauri app, a live team service or a signed phone build.

- In `desktop/` run `npm ci`, `npm run typecheck`, `npm test`, `npm run lint` and `npm run build`. Run `STUDIO_SCREENSHOT_DIR=../storybook/implementation node --test scripts/studio-browser.mjs` to refresh Home captures. Set `CHROMIUM_PATH` if needed.
- In `storybook/` run `npm ci` and `npm run handoff:check`. [The asset exporter](../scripts/desktop-art.mjs) copies the SVGs and renders the seeded landscape to WebP for the app. Invoke it with `CHROMIUM_PATH=/path/to/chromium node scripts/desktop-art.mjs`. Keep [tokens](../design/TOKENS.md) and [artwork sources](../art/README.md) under review. No gallery code runs in the desktop shell.
- In `collab/` install dependencies with `npm ci`. In `collab/web/` run `npm test -- --maxWorkers=2`, `npm run lint`, `npm run build` and `npm run build:demo`. Run the [gateway tests](../../web/README.md#automated-verification) and [mobile checks](../../mobile/README.md#verification) separately.
