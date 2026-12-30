"use client";

import { useEffect } from "react";

export const DASHBOARD_THEME_KEY = "cortex-dashboard-theme";
export type DashboardTheme = "dark" | "light";

export function applyDashboardTheme(theme: DashboardTheme) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-dashboard-theme", theme);
  document.documentElement.style.colorScheme = theme;
}

export function getSavedDashboardTheme(): DashboardTheme {
  if (typeof window === "undefined") return "dark";
  const saved = window.localStorage.getItem(DASHBOARD_THEME_KEY);
  return saved === "light" ? "light" : "dark";
}

/**
 * Syncs the dashboard theme attribute on <html> so Radix portals (mobile sheet,
 * dropdown menus, popovers, dialogs, command palette) always inherit the exact
 * same monochrome starter tokens as the dashboard shell. Cleans up on unmount.
 */
export default function DashboardThemeScope() {
  useEffect(() => {
    const theme = getSavedDashboardTheme();
    applyDashboardTheme(theme);

    const onStorage = (event: StorageEvent) => {
      if (event.key === DASHBOARD_THEME_KEY) {
        applyDashboardTheme(event.newValue === "light" ? "light" : "dark");
      }
    };

    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      document.documentElement.removeAttribute("data-dashboard-theme");
      document.documentElement.style.colorScheme = "";
    };
  }, []);

  return null;
}
