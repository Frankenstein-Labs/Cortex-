"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Slash } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { SearchTrigger } from "./command-palette";
import { NotificationCenter } from "./notification-center";
import { BREADCRUMB_LABELS } from "./nav-config";

function useBreadcrumbs() {
  const pathname = usePathname() ?? "";
  const segments = pathname.split("/").filter(Boolean);
  return segments.map((segment, index) => ({
    label:
      BREADCRUMB_LABELS[segment] ??
      segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " "),
    href: "/" + segments.slice(0, index + 1).join("/"),
    isLast: index === segments.length - 1,
  }));
}

/**
 * Clean header matching Kiranism/next-shadcn-dashboard-starter:
 * Sidebar toggle + breadcrumbs on the left, Cmd+K search + notifications on the right.
 * No legacy black/white theme switcher or clutter in the top bar.
 */
export default function DashboardHeader() {
  const breadcrumbs = useBreadcrumbs();

  return (
    <header
      data-dashboard-header=""
      className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background px-3 md:px-4"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <SidebarTrigger />
        <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex flex-nowrap items-center gap-1.5 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <Fragment key={crumb.href}>
                {!crumb.isLast && (
                  <li className="hidden items-center md:flex">
                    <Link
                      href={crumb.href}
                      className="truncate text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {crumb.label}
                    </Link>
                  </li>
                )}
                {index < breadcrumbs.length - 1 && (
                  <li
                    aria-hidden="true"
                    className="hidden items-center text-muted-foreground/50 md:flex"
                  >
                    <Slash className="h-3 w-3 -rotate-12" />
                  </li>
                )}
                {crumb.isLast && (
                  <li className="min-w-0">
                    <span className="block truncate font-medium text-foreground">
                      {crumb.label}
                    </span>
                  </li>
                )}
              </Fragment>
            ))}
          </ol>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <SearchTrigger />
        <NotificationCenter />
      </div>
    </header>
  );
}
