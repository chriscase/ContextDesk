import { studioMinWidth } from "../../hooks/useSidebarWidth";
import { useRef } from "react";
import { useDismissibleLayer } from "../../hooks/useDismissibleLayer";
import { PaneTabs } from "./PaneTabs";
import type { ChatSession, PaneId } from "../../lib/session";
import type { MouseEvent as ReactMouseEvent } from "react";
import {
  IconArchive,
  IconConnectors,
  IconSettings,
  IconSkills,
  IconChat,
  IconChevronLeft,
  IconChevronRight,
  IconPin,
} from "../icons";

type Props = {
  studio?: {
    pane: PaneId;
    home: boolean;
    narrow: boolean;
    onDismiss: () => void;
    onPaneChange: (pane: PaneId) => void;
    onSettings: (section: "connectors" | "skills" | "appearance") => void;
  };
  sessionsReady: boolean;
  openChatSessions: ChatSession[];
  activeSessionId: string;
  sidebarW: number;
  collapsed: boolean;
  onCreate: () => void;
  onSelect: (id: string) => void;
  onContextMenu: (e: ReactMouseEvent, id: string) => void;
  onResizeStart: (e: React.MouseEvent) => void;
  onResizeKey: (e: React.KeyboardEvent) => void;
  onOpenArchive: () => void;
  onToggleCollapsed: () => void;
  archiveActive: boolean;
};

/** Left chat list + resize handle (#146). */
export function SessionSidebar({
  studio,
  sessionsReady,
  openChatSessions,
  activeSessionId,
  sidebarW,
  collapsed,
  onCreate,
  onSelect,
  onContextMenu,
  onResizeStart,
  onResizeKey,
  onOpenArchive,
  onToggleCollapsed,
  archiveActive,
}: Props) {
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  function dismiss(restoreFocus: boolean) {
    studio?.onDismiss();
    if (restoreFocus) toggle.current?.focus();
  }
  useDismissibleLayer({
    layerId: "workspace-navigation",
    open: Boolean(studio?.narrow && !collapsed),
    rootRef: nav,
    onDismiss: dismiss,
  });
  return (
    <aside
      ref={nav}
      className={studio ? "sidebar studio-navigation" : "sidebar"}
      data-collapsed={collapsed ? "true" : undefined}
      aria-label="Chat navigation"
    >
      {!collapsed && !studio?.narrow ? (
        <div
          className="sidebar-resize"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize chat navigation"
          aria-valuenow={sidebarW}
          aria-valuemin={studio ? studioMinWidth : 140}
          aria-valuemax={420}
          tabIndex={0}
          onMouseDown={onResizeStart}
          onKeyDown={onResizeKey}
        />
      ) : null}
      <div className="sidebar__header">
        {studio && !collapsed ? (
          <button type="button" className="sidebar__new" onClick={onCreate}>
            <span aria-hidden>+</span>New chat
          </button>
        ) : null}
        {!collapsed && !studio ? <div className="sidebar__label">Chats</div> : null}
        <button
          type="button"
          ref={toggle}
          className="sidebar__collapse"
          title={collapsed ? "Expand chats" : "Collapse chats"}
          aria-label={collapsed ? "Expand chat navigation" : "Collapse chat navigation"}
          aria-expanded={!collapsed}
          onClick={onToggleCollapsed}
        >
          {collapsed ? <IconChevronRight /> : <IconChevronLeft />}
        </button>
      </div>
      {studio ? (
        <>
          {collapsed && (
            <button type="button" className="sidebar__new" aria-label="New chat" title="New chat" onClick={onCreate}>
              <span aria-hidden>+</span>
            </button>
          )}
          <PaneTabs
            vertical
            compact={collapsed}
            pane={studio.pane}
            home={studio.home}
            onChange={(id) => {
              studio.onPaneChange(id);
              if (studio.narrow) studio.onDismiss();
            }}
          />
          <div className="studio-navigation__settings">
            <button type="button" title="Sources" aria-label="Sources" onClick={() => studio.onSettings("connectors")}>
              <IconConnectors />{!collapsed && "Sources"}
            </button>
            <button type="button" title="Skills" aria-label="Skills" onClick={() => studio.onSettings("skills")}>
              <IconSkills />{!collapsed && "Skills"}
            </button>
          </div>
        </>
      ) : null}
      {collapsed && !studio ? (
        <div className="sidebar__rail">
          <button
            type="button"
            className="sidebar__rail-action"
            aria-label="New chat"
            title="New chat"
            onClick={onCreate}
          >
            <span aria-hidden>+</span>
          </button>
          <button
            type="button"
            className="sidebar__rail-action"
            aria-label="Expand chats to switch conversation"
            title="Chats"
            onClick={onToggleCollapsed}
          >
            <IconChat />
          </button>
          <button
            type="button"
            className="sidebar__rail-action sidebar__rail-action--bottom"
            data-active={archiveActive ? "true" : undefined}
            aria-label="Archive and trash"
            title="Archive & trash"
            onClick={onOpenArchive}
          >
            <IconArchive />
          </button>
        </div>
      ) : !collapsed ? (
        <>
          {studio ? <div className="sidebar__label">Conversations</div> : (
          <button
            type="button"
            className="sidebar__new"
            onClick={onCreate}
          >
            <span aria-hidden>+</span>
            New chat
          </button>
          )}
          <ul className="session-list">
            {!sessionsReady ? (
              <li className="field__hint session-list__loading">Loading…</li>
            ) : openChatSessions.length === 0 ? (
              <li className="field__hint session-list__loading">
                No open chats — start a new conversation
              </li>
            ) : (
              openChatSessions.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className="session-list__item"
                    data-active={s.id === activeSessionId ? "true" : undefined}
                    // data-active is a styling hook only; aria-current is what
                    // tells assistive tech which conversation is open.
                    aria-current={s.id === activeSessionId ? "true" : undefined}
                    title={`${s.title} — right-click for options`}
                    onClick={() => onSelect(s.id)}
                    onContextMenu={(e) => onContextMenu(e, s.id)}
                  >
                    {studio && !s.pinned ? <IconChat /> : null}
                    {s.pinned ? (
                      <span className="session-tab__pin" aria-hidden title="Pinned">
                        <IconPin />
                      </span>
                    ) : null}
                    <span className="session-list__title">{s.title}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
          {!studio && <button
            type="button"
            className="session-list__item sidebar__archive"
            data-active={archiveActive ? "true" : undefined}
            onClick={onOpenArchive}
          >
            <IconArchive />
            <span>Archive & trash</span>
          </button>}
        </>
      ) : null}
      {studio && (
        <button type="button" className="studio-navigation__preferences"
          aria-label="Appearance settings" title="Appearance settings" onClick={() => studio.onSettings("appearance")}>
          <IconSettings />{!collapsed && "Settings"}
        </button>
      )}
    </aside>
  );
}
