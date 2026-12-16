import type { MouseEvent as ReactMouseEvent } from "react";
import { IconSettings, IconSpark } from "../icons";
import type { SkinId } from "../../lib/skins";
import mark from "../../assets/studio/contextdesk.svg";
import { ThemePicker } from "../ThemePicker";

type Props = {
  productName: string;
  workspaceName?: string;
  onOpenPalette?: () => void;
  scopeLabel: string;
  egressLabel: string;
  localOnly: boolean;
  hasWorkspace: boolean;
  theme: SkinId;
  onOpenWorkspace: () => void;
  onOpenAi: () => void;
  onOpenSettings: () => void;
  onThemeChange: (theme: SkinId) => void;
};

/**
 * Start OS window drag from a titlebar drag region (Magic Trackpad–friendly).
 * Needs capability `core:window:allow-start-dragging` + remote localhost in
 * capabilities/default.json for `tauri dev` (devUrl is remote from ACL's view).
 * Failures are always swallowed; CSS `-webkit-app-region: drag` is fallback.
 */
function startWindowDrag(e: ReactMouseEvent): void {
  if (e.button !== 0) return;
  const t = e.target;
  if (!(t instanceof Element)) return;
  if (t.closest("button, a, input, select, textarea, [data-no-drag]")) return;
  if (!t.closest("[data-tauri-drag-region]")) return;
  e.preventDefault();
  void import("@tauri-apps/api/window")
    .then(({ getCurrentWindow }) => getCurrentWindow().startDragging())
    .catch(() => {
      /* ACL / browser — CSS app-region still applies */
    });
}

/** App chrome titlebar (#146 / #153). */
export function Titlebar({
  productName,
  workspaceName,
  onOpenPalette,
  scopeLabel,
  egressLabel,
  localOnly,
  hasWorkspace,
  theme,
  onOpenWorkspace,
  onOpenAi,
  onOpenSettings,
  onThemeChange,
}: Props) {
  const shortcut = typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
      ? "⌘K" : "Ctrl+K";
  return (
    <header
      className="titlebar"
      data-tauri-drag-region
      onMouseDown={startWindowDrag}
    >
      <div className="titlebar__brand" data-tauri-drag-region>
        <span className="titlebar__brand-chip" data-tauri-drag-region>
          {onOpenPalette ? <img src={mark} width="32" height="32" alt="" draggable={false} /> : <IconSpark title={productName} />}
        </span>
        <span className="titlebar__name" data-tauri-drag-region>{productName}</span>
        <button
          type="button"
          className="chip titlebar__no-drag"
          data-no-drag
          data-tone={hasWorkspace ? "ok" : "warn"}
          onClick={onOpenWorkspace}
          title={workspaceName ? workspaceName + " · " + scopeLabel : "Workspace scope"}
        >
          {workspaceName || scopeLabel}
        </button>
        <button
          type="button"
          className="chip titlebar__no-drag"
          data-no-drag
          data-tone={localOnly ? "ok" : "warn"}
          onClick={onOpenAi}
          title={
            localOnly
              ? "Local-only profile — remote bases refused"
              : "Remote provider may send prompts off-machine"
          }
        >
          {egressLabel}
        </button>
      </div>
      {/* Dedicated empty drag surface — chips/actions otherwise leave almost none. */}
      <div className="titlebar__drag" data-tauri-drag-region aria-hidden />
      <div className="titlebar__actions" data-no-drag>
        {onOpenPalette ? (
          <button
            type="button"
            className="studio-search"
            aria-label="Search commands and chats"
            title="Search commands and chats"
            onClick={onOpenPalette}
          >
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="6" /><path d="m13 13 4 4" />
            </svg>
            <span>Search commands and chats</span>
            <kbd>{shortcut}</kbd>
          </button>
        ) : (
          <span className="titlebar__kbd-hint titlebar__no-drag" title="Command palette" aria-hidden>
            {shortcut}
          </span>
        )}
        <button
          type="button"
          className="icon-btn titlebar__no-drag"
          data-no-drag
          title="Settings & preflight"
          onClick={onOpenSettings}
        >
          <IconSettings />
        </button>
        <ThemePicker
          variant="toolbar"
          theme={theme}
          onThemeChange={onThemeChange}
        />
      </div>
    </header>
  );
}
