import { useCallback, useEffect, useState } from "react";

/**
 * Theme management: a single string ("light" | "dark") applied to the document
 * as a `data-theme` attribute, which tokens.css keys off to swap the palette.
 *
 * The initial value is set BEFORE React mounts by an inline script in
 * index.html (see the no-FOUC note there). This hook adopts that value, then
 * owns all subsequent changes: it writes the attribute and persists the choice.
 */

export type Theme = "light" | "dark";

/** localStorage key. Must match the inline script in index.html. */
export const THEME_STORAGE_KEY = "get-gud:theme";

const isTheme = (value: unknown): value is Theme => {
  return value === "light" || value === "dark";
};

/**
 * Decide the starting theme when no value has been applied to the DOM yet.
 *
 * Policy (this is the one real UX decision here — adjust to taste):
 *   1. A previously saved choice always wins (the user opted in explicitly).
 *   2. Otherwise, respect the OS-level `prefers-color-scheme`.
 *   3. If neither is available, fall back to "dark" — the app's original,
 *      designed-first "arcade cabinet" look.
 *
 * Kept as a standalone pure function so it is easy to read, test, and change
 * without touching the hook's wiring.
 */
export function resolveInitialTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(stored)) {
      return stored;
    }
    if (window.matchMedia("(prefers-color-scheme: light)").matches) {
      return "light";
    }
  } catch {
    // localStorage / matchMedia can throw in locked-down privacy modes.
    // Silently fall through to the default rather than crashing the app.
  }
  return "dark";
}

/** Read whatever the inline script already applied; fall back if absent. */
function readAppliedTheme(): Theme {
  const applied = document.documentElement.getAttribute("data-theme");
  return isTheme(applied) ? applied : resolveInitialTheme();
}

export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  const [theme, setTheme] = useState<Theme>(readAppliedTheme);

  // Keep the DOM and persisted choice in sync whenever the theme changes.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Persistence is a nice-to-have; ignore if storage is unavailable.
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  return { theme, toggleTheme };
}
