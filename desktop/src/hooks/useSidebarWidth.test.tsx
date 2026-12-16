import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useSidebarWidth } from "./useSidebarWidth";

it("preserves separate widths, clamps each drag and releases it on blur or layout switch", () => {
  localStorage.setItem("cd-sidebar-w", "150");
  localStorage.setItem("cd-studio-sidebar-w", "5000");
  const { result, rerender } = renderHook((studio: boolean) => useSidebarWidth(studio), { initialProps: true });
  const move = (clientX: number) => act(() => {
    window.dispatchEvent(new MouseEvent("mousemove", { clientX }));
  });
  expect(result.current.sidebarW).toBe(222);
  result.current.sidebarDragging.current = true;
  move(175);
  expect(result.current.sidebarW).toBe(196);
  move(237);
  expect(document.documentElement.style.getPropertyValue("--sidebar-w")).toBe("237px");
  rerender(false);
  move(270);
  expect(result.current.sidebarW).toBe(150);
  result.current.sidebarDragging.current = true;
  move(440);
  expect(result.current.sidebarW).toBe(420);
  window.dispatchEvent(new Event("blur"));
  move(219);
  rerender(true);
  expect(result.current.sidebarW).toBe(237);
  expect(localStorage.getItem("cd-sidebar-w")).toBe("420");
});
