/**
 * Command palette (#154): fuzzy actions + sessions; arrows/Enter/Escape; focus trap.
 */
import {
  useEffect,
  useLayoutEffect,
  type KeyboardEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { trapTabKey } from "../lib/a11y";
import { filterPaletteItems, type PaletteItem } from "../lib/commandPalette";

export type CommandPaletteProps = {
  open: boolean;
  items: PaletteItem[];
  onClose: () => void;
  onSelect: (id: string) => void;
};

export function CommandPalette(props: CommandPaletteProps) {
  return props.open ? <PaletteDialog {...props} /> : null;
}

function PaletteDialog({
  items,
  onClose,
  onSelect,
}: Omit<CommandPaletteProps, "open">) {
  const [query, setQuery] = useState("");
  // A fresh search starts at the first match. A removed choice (null) needs
  // an explicit new selection so Enter never runs a replacement at that rank.
  const [activeId, setActiveId] = useState<string | null>();
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const titleId = useId();
  const listId = useId();

  const filtered = useMemo(
    () => filterPaletteItems(items, query),
    [items, query],
  );

  const selected =
    activeId === undefined
      ? 0
      : filtered.findIndex((item) => item.id === activeId);
  const current = filtered[selected];
  const currentId = current?.id ?? null;
  // Use unfiltered positions for DOM IDs. Filtering can replace the first
  // option without changing its rank. Keep session IDs out of the markup.
  const optionIds = useMemo(
    () => new Map(items.map((item, i) => [item.id, listId + "-" + i])),
    [items, listId],
  );
  const selectedId = current && optionIds.get(current.id);
  const count = filtered.length;
  const summary = count === 1 ? "1 result" : count + " results";

  useLayoutEffect(() => {
    if (activeId !== currentId) setActiveId(currentId);
  }, [activeId, currentId]);

  // A selection change or an incoming chat must never reinitialize the dialog.
  useLayoutEffect(() => {
    const previous = document.activeElement;
    inputRef.current?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, []);

  useEffect(() => {
    if (selectedId) {
      document
        .getElementById(selectedId)
        ?.scrollIntoView?.({ block: "nearest" });
    }
  }, [selectedId, selected, query]);

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!count) return;
      const target =
        e.key === "ArrowDown"
          ? Math.min(selected + 1, count - 1)
          : Math.max((selected < 0 ? count : selected) - 1, 0);
      setActiveId(filtered[target]?.id ?? null);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (current && !e.repeat) onSelect(current.id);
    } else if (panelRef.current) {
      trapTabKey(e, panelRef.current, document.activeElement);
    }
  }

  return (
    <div
      className="cmd-palette-overlay"
      role="presentation"
      onMouseDown={(e) => {
        // Keep focus in the combobox when clicking labels or options. The
        // backdrop's default action also steals focus after close.
        if (e.target === inputRef.current) return;
        e.preventDefault();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="cmd-palette"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKey}
        ref={panelRef}
      >
        <div className="cmd-palette__head">
          <div className="cmd-palette__summary">
            <h2 id={titleId} className="cmd-palette__title">
              Command palette
            </h2>
            <span role="status" aria-atomic="true">
              {count === 0 ? "No matches" : summary}
              {count > 0 && !current ? ". Choose a result" : ""}
            </span>
          </div>
          <input
            ref={inputRef}
            className="cmd-palette__input"
            type="text"
            role="combobox"
            aria-label="Find a command or chat"
            aria-expanded={count > 0}
            aria-activedescendant={selectedId}
            placeholder="Type a command or chat…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveId(undefined);
            }}
            aria-controls={listId}
            aria-autocomplete="list"
            autoComplete="off"
          />
        </div>
        <ul
          id={listId}
          className="cmd-palette__list"
          role="listbox"
          aria-label="Commands and chats"
          hidden={count === 0}
        >
          {filtered.map((item, i) => (
            <li
              key={item.id}
              id={optionIds.get(item.id)}
              role="option"
              aria-selected={i === selected}
              className="cmd-palette__item"
              data-active={i === selected ? "true" : "false"}
              data-group={item.group}
              onMouseMove={() => setActiveId(item.id)}
              onClick={() => onSelect(item.id)}
            >
              <span className="cmd-palette__label">{item.label}</span>
              {item.group === "session" || item.detail ? (
                <span className="cmd-palette__detail">
                  {item.group === "session" && "Resume chat"}
                  {item.group === "session" && item.detail && " · "}
                  {item.detail}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="cmd-palette__foot">
          <span>{count ? "↑↓ navigate" : "Try another search"}</span>
          {current && <span>↵ run</span>}
          <span>esc close</span>
        </div>
      </div>
    </div>
  );
}
