# Workspace Home in the desktop app

First delivery for [E2-01](../plan/02-contextdesk.md#e2-01-open-a-useful-local-workspace-immediately) in [#1230](https://github.com/chriscase/ContextDesk/issues/1230). Compare the [design target](../specs/contextdesk.md#home) with the current implementation below. These captures show the desktop React app in Chromium. Populated states use synthetic host replies. The unconfigured state uses the browser fallback. None establishes native Tauri behavior.

## Try it

1. In the desktop app, open **Settings → Appearance → Show workspace Home in new chats**. The preview starts off. It is a device preference.
2. Return to **Chat** and choose **New**. If setup is incomplete, follow the setup action or browse local logs. A provider warning offers a connection check. The page never runs a model request to decide what to display.
3. With setup complete, choose a prompt. Verify the composer receives focus and leaves the text for review. Try an existing draft and check that it survives. Open a recent chat and a log-linked chat. The latter keeps its triage experience.
4. Turn the switch off. Create a fresh chat to verify the original view. No data conversion or service restart is needed.

## Current scope

[StudioHome](../../desktop/src/components/shell/StudioHome.tsx) uses the existing [chat pane](../../desktop/src/components/shell/ChatPane.tsx), host-authorized index status, recent open conversations, log library count and existing preflight checks. During indexing it rechecks the local snapshot every two seconds, one request at a time. It stops on completion, loss of authorization or unmount. The drawing is an inline theme-aware SVG. The existing shell, composer and theme remain in place.

The pane registry migration, per-source freshness and retry state, complete startup and keyboard checks on native hosts, and the full navigation redesign remain open. Keep hidden or stale sources out of the data layer.

From `desktop/`, after `npm ci`, run `npm test`, `npm run lint` and `npm run build`. Focused cases cover [empty and linked chats](../../desktop/src/components/shell/ChatPane.empty.test.tsx), [preference behavior](../../desktop/src/components/settings/AppearanceSection.test.tsx) and [keyboard focus](../../desktop/src/styles/focusAndTargets.test.ts).

## Captures

**Dark · 1440 × 920** · Engineering workspace, 1,082 scanned entries, two imported collections and three recent conversations.

![Dark layout with prompt starters, workspace status, logs and recent chats](home-dark.png)

**Light · 1060 × 820** · No configured workspace or provider. No fictional recent chats are inserted.

![Light layout offering workspace setup, logs and Preflight](home-light.png)

**Forest · 740 × 860** · Configured workspace with an unverified provider.

![Narrow view with the existing Forest theme and a test connection action](home-forest.png)
