import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CommandPalette } from "./CommandPalette";
import type { PaletteItem } from "../lib/commandPalette";
import { paneCommands } from "../lib/workspacePanes";

const entry = (id: string, label: string): PaletteItem => ({
  id: "session:" + id,
  label,
  group: "session",
});

function openPalette(items: PaletteItem[]) {
  const choose = vi.fn();
  const view = (next: PaletteItem[], open = true) => (
    <CommandPalette
      open={open}
      items={next}
      onClose={vi.fn()}
      onSelect={choose}
    />
  );
  const { rerender } = render(view(items));
  const input = screen.getByRole("combobox");
  const key = (key: string) => fireEvent.keyDown(input, { key });
  const search = (value: string) =>
    fireEvent.change(input, { target: { value } });
  const refresh = (next: PaletteItem[], open = true) =>
    rerender(view(next, open));
  return { choose, input, key, search, refresh };
}

it("keeps a query and keyboard choice across refresh, then restores focus only on close", () => {
  const before = document.createElement("button");
  document.body.appendChild(before);
  before.focus();
  const choose = vi.fn();
  const view = (open: boolean) => (
    <CommandPalette
      open={open}
      onClose={vi.fn()}
      onSelect={choose}
      items={[...paneCommands]}
    />
  );
  const { rerender } = render(view(true));
  const input = screen.getByRole("combobox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "Open" } });
  fireEvent.keyDown(input, { key: "ArrowDown" });
  const option = screen.getAllByRole("option")[1]!;
  rerender(view(true));
  expect(input.value).toBe("Open");
  expect(document.activeElement).toBe(input);
  expect(input.getAttribute("aria-activedescendant")).toBe(option.id);
  fireEvent.change(input, { target: { value: "Open Tasks" } });
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  expect(choose).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "Enter" });
  expect(choose).toHaveBeenCalledWith("pane:todos");
  rerender(view(false));
  expect(document.activeElement).toBe(before);
  before.remove();
});

it("never dispatches an unrelated command when no results match", () => {
  const choose = vi.fn();
  render(
    <CommandPalette
      open
      onClose={vi.fn()}
      onSelect={choose}
      items={paneCommands}
    />,
  );
  const input = screen.getByRole("combobox");
  fireEvent.change(input, { target: { value: "xyzxyzxyz" } });
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(choose).not.toHaveBeenCalled();
  expect(input.hasAttribute("aria-activedescendant")).toBe(false);
});

it("keeps the highlighted chat by ID when a refresh moves two identically named chats", () => {
  const first = entry("a", "Notes");
  const second = entry("b", "Notes");
  const { choose, input, key, refresh } = openPalette([first, second]);
  key("ArrowDown");
  refresh([{ ...second, detail: "pinned" }, first]);
  key("Enter");
  expect(choose).toHaveBeenCalledExactlyOnceWith(second.id);
  const selected = screen.getByRole("option", { selected: true });
  expect(selected.textContent).toContain("pinned");
  expect(input.getAttribute("aria-activedescendant")).toBe(selected.id);
  expect(document.activeElement).toBe(input);
});

it("distinguishes an open chat from a command with the same title", () => {
  const command: PaletteItem = {
    id: "action:new",
    label: "New chat",
    group: "action",
  };
  const { choose, key, search } = openPalette([command, entry("a", "New chat")]);
  search("New chat");
  expect(screen.getByRole("option", { name: "New chat", selected: true })).toBeTruthy();
  key("ArrowDown");
  expect(
    screen.getByRole("option", { name: "New chat Resume chat", selected: true }),
  ).toBeTruthy();
  key("Enter");
  expect(choose).toHaveBeenCalledExactlyOnceWith("session:a");
});

it("preserves the first search match when another chat ranks ahead of it", () => {
  const notes = entry("notes", "Notes draft");
  const { choose, key, search, refresh } = openPalette([notes]);
  search("note");
  refresh([entry("new", "Note"), notes]);
  key("Enter");
  expect(choose).toHaveBeenCalledExactlyOnceWith(notes.id);
});

it("requires a new choice when a selected chat disappears, even if its ID later returns", () => {
  const a = entry("a", "Alpha");
  const b = entry("b", "Beta");
  const { choose, input, key, refresh } = openPalette([a, b]);
  fireEvent.mouseMove(screen.getByRole("option", { name: "Beta Resume chat" }));
  refresh([a]);
  key("Enter");
  expect(choose).not.toHaveBeenCalled();
  expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  expect(screen.queryByRole("option", { selected: true })).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("Choose a result");
  refresh([a, b]);
  key("Enter");
  expect(choose).not.toHaveBeenCalled();
  key("ArrowDown");
  fireEvent.keyDown(input, { key: "Enter", repeat: true });
  expect(choose).not.toHaveBeenCalled();
  key("Enter");
  expect(choose).toHaveBeenCalledExactlyOnceWith(a.id);
});

it("does not silently select a replacement after an empty refresh", () => {
  const { choose, input, key, refresh } = openPalette([entry("old", "Notes")]);
  refresh([]);
  refresh([entry("first", "Notes"), entry("last", "Notes")]);
  key("Enter");
  expect(choose).not.toHaveBeenCalled();
  expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  key("ArrowUp");
  key("Enter");
  expect(choose).toHaveBeenCalledExactlyOnceWith("session:last");
});

it("announces counts and empty results outside the choices, then recovers on search and reopen", () => {
  const items = [entry("a", "Alpha"), entry("b", "Beta")];
  const { choose, input, key, search, refresh } = openPalette(items);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("2 results");
  const initial = input.getAttribute("aria-activedescendant");
  search("Beta");
  expect(status.textContent).toBe("1 result");
  expect(input.getAttribute("aria-activedescendant")).not.toBe(initial);
  search("xyzxyz");
  expect(status.textContent).toBe("No matches");
  expect(screen.queryByRole("option")).toBeNull();
  expect(input.getAttribute("aria-expanded")).toBe("false");
  expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  key("ArrowUp");
  key("Enter");
  expect(choose).not.toHaveBeenCalled();
  search("Alpha");
  expect(screen.getByRole("status")).toBe(status);
  expect(input.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByRole("listbox").id).toBe(
    input.getAttribute("aria-controls"),
  );
  expect(
    screen.getByRole("option", { selected: true, name: "Alpha Resume chat" }).id,
  ).toBe(input.getAttribute("aria-activedescendant"));
  refresh(items, false);
  refresh([items[1]!, items[0]!]);
  expect((screen.getByRole("combobox") as HTMLInputElement).value).toBe("");
  fireEvent.click(screen.getByRole("option", { name: "Beta Resume chat" }));
  expect(choose).toHaveBeenCalledExactlyOnceWith("session:b");
});
