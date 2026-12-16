import type { PaneId } from "./session";
import type { PaletteItem } from "./commandPalette";

// Stable IDs are shared by persisted preferences, the palette and both shells.
// Titles can change independently without migrating a saved pane or a shortcut.
export const workspacePanes = {
  chat: { label: "Chat", title: "Ask", group: "Workspace" },
  archive: { label: "Archive", title: "History", group: "Workspace" },
  memory: { label: "Memory", title: "Memory", group: "Library" },
  compose: { label: "Compose", title: "Compose", group: "Library" },
  source: { label: "Source", title: "Source preview", group: "Library" },
  todos: { label: "Todos", title: "Tasks", group: "Workspace" },
  logs: { label: "Logs", title: "Log Explorer", group: "Workspace" },
  investigations: { label: "Investigations", title: "Investigations", group: "Workspace" },
  harvest: { label: "Harvest", title: "Harvest", group: "Library" },
  help: { label: "Help", title: "Help", group: "Library" },
} as const satisfies Record<PaneId, { label: string; title: string; group: string }>;

export const paneOrder = Object.keys(workspacePanes) as PaneId[];
export const groupedPaneOrder = ["Workspace", "Library"].flatMap((group) =>
  paneOrder.filter((id) => workspacePanes[id].group === group),
);

export function isPane(value: string | null): value is PaneId {
  return value !== null && Object.prototype.hasOwnProperty.call(workspacePanes, value);
}

// Existing palette commands already own archive and help.
export const paneCommands: PaletteItem[] = groupedPaneOrder
  .filter((id) => id !== "archive" && id !== "help")
  .map((id) => ({
    id: "pane:" + id,
    label: "Open " + workspacePanes[id].title,
    keywords: [id, workspacePanes[id].label, workspacePanes[id].group],
    group: "action",
  }));
