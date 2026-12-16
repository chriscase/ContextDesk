import { useEffect, useRef, useState } from "react";

const legacyKey = "cd-sidebar-w";
const studioKey = "cd-studio-sidebar-w";
export const studioMinWidth = 196;

function initialWidth(key: string, min: number, fallback: number) {
  try {
    const width = Number(localStorage.getItem(key));
    if (Number.isFinite(width) && width >= min && width <= 420) return width;
  } catch {
    // The default layout is also usable with preferences disabled.
  }
  return fallback;
}

/** Each layout restores its own actual separator position, in CSS pixels. */
export function useSidebarWidth(studio: boolean) {
  const [legacyWidth, setLegacyWidth] = useState(() => initialWidth(legacyKey, 140, 200));
  const [studioWidth, setStudioWidth] = useState(() => initialWidth(studioKey, studioMinWidth, 222));
  const sidebarDragging = useRef(false);
  const sidebarW = studio ? studioWidth : legacyWidth;
  const setSidebarW = studio ? setStudioWidth : setLegacyWidth;
  const sidebarMin = studio ? studioMinWidth : 140;

  useEffect(() => {
    document.documentElement.style.setProperty("--sidebar-w", sidebarW + "px");
    try {
      localStorage.setItem(studio ? studioKey : legacyKey, String(sidebarW));
    } catch {
      // Window-local resizing still works with storage disabled.
    }
  }, [studio, sidebarW]);

  useEffect(() => {
    function onMove(e: MouseEvent) {
      if (sidebarDragging.current) setSidebarW(Math.min(420, Math.max(sidebarMin, e.clientX)));
    }
    function stopDragging() {
      if (!sidebarDragging.current) return;
      sidebarDragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", stopDragging);
    window.addEventListener("blur", stopDragging);
    return () => {
      stopDragging();
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", stopDragging);
      window.removeEventListener("blur", stopDragging);
    };
  }, [setSidebarW, sidebarMin]);

  return { sidebarW, setSidebarW, sidebarMin, sidebarDragging };
}
