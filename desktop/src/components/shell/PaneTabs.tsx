import { nextRovingIndex } from "../../lib/a11y";
import type { PaneId } from "../../lib/session";
import { groupedPaneOrder, paneOrder, workspacePanes } from "../../lib/workspacePanes";
import {
  IconArchive, IconChat, IconCheck, IconFile, IconHelp, IconLink,
  IconLogExplorer, IconModules, IconSkills, IconWorkspace,
} from "../icons";

const icons = {
  chat: IconChat,
  archive: IconArchive,
  memory: IconModules,
  compose: IconFile,
  source: IconLink,
  todos: IconCheck,
  logs: IconLogExplorer,
  investigations: IconWorkspace,
  harvest: IconSkills,
  help: IconHelp,
};

type Props = {
  pane: PaneId;
  onChange: (p: PaneId) => void;
  vertical?: boolean;
  home?: boolean;
  compact?: boolean;
};

/** One tablist owns the active panel, including in the compact rail. */
export function PaneTabs({ pane, onChange, vertical, home, compact }: Props) {
  const order = vertical ? groupedPaneOrder : paneOrder;
  return (
    <div
      className={vertical ? "studio-tabs" : "pane-tabs"}
      role="tablist"
      aria-orientation={vertical ? "vertical" : "horizontal"}
      aria-label="Main panes"
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
        const idx = order.indexOf(pane);
        const next = nextRovingIndex(idx < 0 ? 0 : idx, order.length, e.key);
        if (next == null) return;
        e.preventDefault();
        const id = order[next]!;
        onChange(id);
        window.requestAnimationFrame(() => {
          document.getElementById("pane-tab-" + id)?.focus();
        });
      }}
    >
      {order.map((id, index) => {
        const { label, title, group } = workspacePanes[id];
        const text = vertical ? (id === "chat" && home ? "Home" : title) : label;
        const Icon = icons[id];
        const groupStart = index === 0 || workspacePanes[order[index - 1]!].group !== group;
        return (
          <button
            key={id}
            id={`pane-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={pane === id}
            aria-controls={pane === id ? `pane-panel-${id}` : undefined}
            tabIndex={pane === id ? 0 : -1}
            data-active={pane === id ? "true" : "false"}
            data-group={vertical && groupStart ? group : undefined}
            title={compact ? text : undefined}
            aria-label={vertical ? text : undefined}
            onClick={() => onChange(id)}
          >
            {vertical && (id === "chat" && home ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M3 10 12 3l9 7v10H15v-6H9v6H3Z" strokeLinejoin="round" />
              </svg>
            ) : <Icon />)}
            {!compact && text}
          </button>
        );
      })}
    </div>
  );
}
