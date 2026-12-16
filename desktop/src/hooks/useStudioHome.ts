import { useEffect, useState } from "react";

const RAIL_KEY = "cd-studio-rail";
const HOME_KEY = "cd-studio-home";

/** An independent opt-in, never a theme migration or a new startup route. */
export function useStudioHome() {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem(HOME_KEY) === "1";
    } catch {
      return false;
    }
  });

  // Keep a separate layout preference so trying Home never changes the old rail.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(RAIL_KEY) === "1";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!enabled) return;
    try {
      localStorage.setItem(RAIL_KEY, collapsed ? "1" : "0");
    } catch {
      // Read-only profiles can still resize this window.
    }
  }, [collapsed, enabled]);

  function onChange(next: boolean) {
    setEnabled(next);
    try {
      localStorage.setItem(HOME_KEY, next ? "1" : "0");
    } catch {
      // Keep the choice for this window when preferences are read-only.
    }
  }

  return { enabled, onChange, collapsed, setCollapsed };
}
