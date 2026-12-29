"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import ThemeSwitcher from "@/components/theme-switcher";

const LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  profile: "Your Profile",
  organizations: "Organizations",
  organization: "Organization",
  usage: "Usage",
  logs: "Request Logs",
  workspace: "AI Workspace",
  cloud: "Cloud",
  agent: "Cloud Agent",
  sessions: "Agent Sessions",
  projects: "Projects",
  code: "Repository",
  studio: "Code Studio",
  terminal: "Terminal",
  files: "Files",
  browser: "Browser",
  reviewer: "Code Reviewer",
  security: "Security Agent",
  models: "Model Hub",
  mcp: "MCP Servers",
  integrations: "Integrations",
  github: "GitHub",
  gitlab: "GitLab",
  webhooks: "Webhooks",
  "api-keys": "API Keys",
  environments: "Environments",
  executions: "Executions",
  members: "Team Members",
  roles: "Roles",
  activity: "Activity",
  settings: "Settings",
  notifications: "Notifications",
  billing: "Billing",
};

function useBreadcrumbs() {
  const pathname = usePathname() ?? "";
  const segments = pathname.split("/").filter(Boolean);
  return segments.map((segment, index) => ({
    label: LABELS[segment] ?? segment,
    href: "/" + segments.slice(0, index + 1).join("/"),
    isLast: index === segments.length - 1,
  }));
}

export default function DashboardHeader() {
  const breadcrumbs = useBreadcrumbs();

  return (
    <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background px-3 sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <SidebarTrigger />
        <span className="h-4 w-px bg-border" aria-hidden="true" />
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1.5 text-[13px]">
            {breadcrumbs.map((crumb, index) => (
              <li key={crumb.href} className="flex items-center gap-1.5">
                {index > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 text-ink-muted" />
                )}
                {crumb.isLast ? (
                  <span className="truncate font-medium text-ink">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="truncate text-ink-secondary transition-colors hover:text-ink"
                  >
                    {crumb.label}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <ThemeSwitcher />
      </div>
    </div>
  );
}
