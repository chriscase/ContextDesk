import { expect, it } from "vitest";
import { groupedPaneOrder, isPane, paneCommands, paneOrder } from "./workspacePanes";

it("keeps a single stable route for each saved and keyboard destination", () => {
  expect([...groupedPaneOrder].sort()).toEqual([...paneOrder].sort());
  expect(new Set(groupedPaneOrder).size).toBe(paneOrder.length);
  expect(paneOrder.every(isPane)).toBe(true);
  for (const key of ["toString", "__proto__", "constructor", "retired", null]) {
    expect(isPane(key)).toBe(false);
  }
  const destinations = paneCommands.map((item) => item.id.slice("pane:".length));
  expect([...destinations, "help", "archive"].sort()).toEqual([...paneOrder].sort());
});
