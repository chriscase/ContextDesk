import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CommandPalette } from "./CommandPalette";
import { paneCommands } from "../lib/workspacePanes";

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
