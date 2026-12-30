"use client";

import * as React from "react";
import { Check, Moon, Sun } from "lucide-react";
import {
  applyDashboardTheme,
  DASHBOARD_THEME_KEY,
  getSavedDashboardTheme,
  type DashboardTheme,
} from "@/components/dashboard/dashboard-theme-scope";
import { cn } from "@/lib/utils";

export default function AppearanceForm() {
  const [theme, setTheme] = React.useState<DashboardTheme>("dark");

  React.useEffect(() => {
    setTheme(getSavedDashboardTheme());
  }, []);

  const selectTheme = (next: DashboardTheme) => {
    setTheme(next);
    window.localStorage.setItem(DASHBOARD_THEME_KEY, next);
    applyDashboardTheme(next);
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <button
        type="button"
        onClick={() => selectTheme("dark")}
        className={cn(
          "dash-card flex flex-col gap-3 p-4 text-left transition-all",
          theme === "dark" && "ring-2 ring-ring",
        )}
      >
        <div className="flex h-24 w-full flex-col gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="h-2 w-20 rounded bg-zinc-800" />
          </div>
          <div className="grid flex-1 grid-cols-3 gap-2">
            <span className="rounded bg-zinc-900" />
            <span className="col-span-2 rounded bg-zinc-900" />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Moon className="h-4 w-4 text-muted-foreground" />
            Dark
          </span>
          {theme === "dark" && <Check className="h-4 w-4 text-foreground" />}
        </div>
      </button>

      <button
        type="button"
        onClick={() => selectTheme("light")}
        className={cn(
          "dash-card flex flex-col gap-3 p-4 text-left transition-all",
          theme === "light" && "ring-2 ring-ring",
        )}
      >
        <div className="flex h-24 w-full flex-col gap-2 rounded-lg border border-zinc-200 bg-[#ffffff] p-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
            <span className="h-2 w-20 rounded bg-zinc-200" />
          </div>
          <div className="grid flex-1 grid-cols-3 gap-2">
            <span className="rounded bg-zinc-100" />
            <span className="col-span-2 rounded bg-zinc-100" />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Sun className="h-4 w-4 text-muted-foreground" />
            Light
          </span>
          {theme === "light" && <Check className="h-4 w-4 text-foreground" />}
        </div>
      </button>
    </div>
  );
}
