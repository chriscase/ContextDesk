import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SampleHome } from "./SampleHome";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.theme;
});

const button = (name: string | RegExp) => screen.getByRole("button", { name });

it("runs the real reader without entering desktop setup, accessing storage or sending a search", () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  const write = vi.spyOn(Storage.prototype, "setItem");
  const read = vi.spyOn(Storage.prototype, "getItem");
  render(<SampleHome productName="Reader" />);
  expect(screen.queryByRole("button", { name: /Set up my workspace|Back/ })).toBeNull();
  fireEvent.click(button("What changed at 14:04?"));
  fireEvent.click(button(/releases.log · Line 2/));
  expect(
    screen.getByRole("region", { name: "releases.log, line 2" }).querySelector("mark")
      ?.textContent,
  ).toContain("pool changed from 40 to 10");
  fireEvent.click(button("Show latency chart"));
  expect(screen.getByRole("region", { name: "Sample metrics" })).toBeTruthy();
  fireEvent.click(button("Light theme"));
  fireEvent.click(button("Reset sample"));
  expect(screen.getByRole("heading", { name: "Sample sources" })).toBeTruthy();
  expect(screen.queryByDisplayValue("What changed at 14:04?")).toBeNull();
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(fetch).not.toHaveBeenCalled();
  expect(read).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});

it("opens each milestone on its actual timestamped line", () => {
  render(<SampleHome productName="Reader" />);
  for (const [event, body] of [
    ["14:04 UTC Deployment", "pool changed from 40 to 10"],
    ["14:07 UTC Peak latency", "1860 ms at 14:07 UTC"],
    ["14:10 UTC Rollback", "Pool restored to 40"],
    ["14:12 UTC Recovery", "recovered by 14:12 UTC"],
  ]) {
    fireEvent.click(button(event));
    const panel = screen.getByRole("region", { name: /, line \d+/ });
    expect(document.activeElement).toBe(panel);
    expect(panel.querySelector("mark")?.textContent).toContain(body);
  }
});
