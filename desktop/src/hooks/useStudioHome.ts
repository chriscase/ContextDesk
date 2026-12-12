import { useState } from "react";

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

  function onChange(next: boolean) {
    setEnabled(next);
    try {
      localStorage.setItem(HOME_KEY, next ? "1" : "0");
    } catch {
      // Keep the choice for this window when preferences are read-only.
    }
  }

  return { enabled, onChange };
}
