"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  ChevronRight,
  Database,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  time: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
};

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "workspace-ready",
    title: "Dashboard updated",
    body: "The new Cortex dashboard shell, navigation, and settings are ready.",
    time: "Now",
    href: "/dashboard",
    icon: Sparkles,
  },
  {
    id: "db-check",
    title: "Database setup check",
    body: "Review multi-tenant table status for organizations, logs, and projects.",
    time: "System",
    href: "/dashboard/setup",
    icon: Database,
  },
  {
    id: "security-review",
    title: "Account security",
    body: "Verify your sign-in method and password settings in Security.",
    time: "Account",
    href: "/dashboard/settings/security",
    icon: ShieldCheck,
  },
];

export function NotificationCenter() {
  const [readIds, setReadIds] = React.useState<string[]>([]);
  const unreadCount = INITIAL_NOTIFICATIONS.filter(
    (n) => !readIds.includes(n.id),
  ).length;

  const markRead = (id: string) =>
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));

  const markAllRead = () => setReadIds(INITIAL_NOTIFICATIONS.map((n) => n.id));

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Notifications"
          className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive ring-2 ring-background" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        data-dashboard-portal=""
        align="end"
        sideOffset={8}
        collisionPadding={12}
        className="w-[calc(100vw-2rem)] rounded-xl border-border bg-popover p-0 text-popover-foreground shadow-xl sm:w-[360px]"
      >
        <div className="flex h-11 items-center justify-between border-b border-border px-3.5">
          <Link
            href="/dashboard/notifications"
            className="group flex items-center gap-1 text-sm font-semibold text-foreground"
          >
            <span>Notifications</span>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark read
            </button>
          )}
        </div>
        <div className="divide-y divide-border/60">
          {INITIAL_NOTIFICATIONS.map((item) => {
            const Icon = item.icon;
            const unread = !readIds.includes(item.id);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => markRead(item.id)}
                className={cn(
                  "flex items-start gap-3 px-3.5 py-3 transition-colors hover:bg-accent/50",
                  unread && "bg-muted/30",
                )}
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {item.title}
                    </p>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {item.time}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </div>
                {unread && (
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </div>
        <div className="border-t border-border p-2">
          <Link
            href="/dashboard/notifications"
            className="flex h-8 w-full items-center justify-center rounded-md text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            View all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
