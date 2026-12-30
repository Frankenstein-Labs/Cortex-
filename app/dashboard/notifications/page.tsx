import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  Database,
  Settings,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";

const NOTIFICATIONS = [
  {
    id: "dashboard-v2",
    title: "New dashboard design active",
    body: "Your Cortex dashboard now uses the clean inset sidebar layout, command search (⌘K), updated charts, and streamlined two-column settings.",
    category: "System",
    href: "/dashboard",
    icon: Sparkles,
  },
  {
    id: "db-migrations",
    title: "Verify database setup",
    body: "Check whether multi-tenant tables for organizations, team members, projects, and request logs are installed in Supabase.",
    category: "Infrastructure",
    href: "/dashboard/setup",
    icon: Database,
  },
  {
    id: "security-check",
    title: "Review account security",
    body: "Verify your sign-in provider, manage your password, or review your active browser session.",
    category: "Security",
    href: "/dashboard/settings/security",
    icon: ShieldCheck,
  },
];

export default function NotificationsPage() {
  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Notifications"
        description="System updates, workspace alerts, and security notices."
        className="mb-0"
        actions={
          <Link
            href="/dashboard/settings/notifications"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <Settings className="h-4 w-4 text-muted-foreground" />
            Preferences
          </Link>
        }
      />

      <div className="dash-card divide-y divide-border overflow-hidden">
        {NOTIFICATIONS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-foreground">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-foreground">
                    {item.title}
                  </h2>
                  <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {item.category}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
              <Link
                href={item.href}
                className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                Open
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          );
        })}
      </div>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Bell className="h-3.5 w-3.5" />
        Real-time email and Slack notification delivery can be wired when a
        notification provider is connected.
      </p>
    </div>
  );
}
