"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Palette, Settings, Shield, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

export const SETTINGS_SECTIONS = [
  { title: "Profile", url: "/dashboard/settings/profile", icon: UserRound },
  { title: "Account", url: "/dashboard/settings/account", icon: Settings },
  { title: "Security", url: "/dashboard/settings/security", icon: Shield },
  { title: "Appearance", url: "/dashboard/settings/appearance", icon: Palette },
  {
    title: "Notifications",
    url: "/dashboard/settings/notifications",
    icon: Bell,
  },
] as const;

export function SettingsNav() {
  const pathname = usePathname() ?? "";

  return (
    <nav
      aria-label="Settings"
      className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 lg:mx-0 lg:flex-col lg:px-0"
    >
      {SETTINGS_SECTIONS.map(({ title, url, icon: Icon }) => {
        const active =
          pathname === url ||
          (url === "/dashboard/settings/profile" &&
            pathname === "/dashboard/settings");
        return (
          <Link
            key={url}
            href={url}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-9 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 text-sm transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{title}</span>
          </Link>
        );
      })}
    </nav>
  );
}
