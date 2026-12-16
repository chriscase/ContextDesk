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

export function CommandPalette({
  open,
  items,
  onClose,
  onSelect,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const titleId = useId();
  const listId = useId();

  const filtered = useMemo(
    () => filterPaletteItems(items, query),
    [items, query],
  );

  const selected = Math.min(active, filtered.length - 1);
  const selectedId = selected >= 0 ? listId + "-" + selected : undefined;

  // A selection change or an incoming chat must never reinitialize the dialog.
  useLayoutEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    setQuery("");
    setActive(0);
    inputRef.current?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, [open]);

  useEffect(() => {
    if (open && selectedId) {
      document
        .getElementById(selectedId)
        ?.scrollIntoView?.({ block: "nearest" });
    }
  }, [open, selectedId, query]);

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const target = selected + (e.key === "ArrowDown" ? 1 : -1);
      setActive(Math.max(0, Math.min(filtered.length - 1, target)));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = filtered[selected];
      if (item && !e.repeat) onSelect(item.id);
    } else if (panelRef.current) {
      trapTabKey(e, panelRef.current, document.activeElement);
    }
  }

  if (!open) return null;

  return (
    <div
      className="cmd-palette-overlay"
      role="presentation"
      onMouseDown={(e) => {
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
          <h2 id={titleId} className="cmd-palette__title">
            Command palette
          </h2>
          <input
            ref={inputRef}
            className="cmd-palette__input"
            type="text"
            role="combobox"
            aria-label="Find a command or chat"
            aria-expanded="true"
            aria-activedescendant={selectedId}
            placeholder="Type a command or chat…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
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
          aria-label="Commands"
        >
          {filtered.length === 0 ? (
            <li
              className="cmd-palette__empty"
              role="option"
              aria-selected="false"
              aria-disabled="true"
            >
              No matches
            </li>
          ) : (
            filtered.map((item, i) => (
              <li
                key={item.id}
                id={listId + "-" + i}
                role="option"
                aria-selected={i === selected}
                className="cmd-palette__item"
                data-active={i === selected ? "true" : "false"}
                data-group={item.group}
                onMouseMove={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onSelect(item.id)}
              >
                <span className="cmd-palette__label">{item.label}</span>
                {item.detail ? (
                  <span className="cmd-palette__detail">{item.detail}</span>
                ) : null}
              </li>
            ))
          )}
        </ul>
        <footer className="cmd-palette__foot">
          <span>↑↓ navigate</span>
          <span>↵ run</span>
          <span>esc close</span>
        </footer>
      </div>
    </div>
  );
}
