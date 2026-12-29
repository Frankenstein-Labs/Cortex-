"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight, LogOut } from "lucide-react";
import CortexLogo from "@/components/ui/CortexLogo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuLabel,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOut } from "@/app/dashboard/actions";
import { NAV_GROUPS, isNavItemActive, type NavStatus } from "./nav-config";

export type ShellUser = {
  name: string;
  email: string;
  avatarUrl?: string | null;
};

const STATUS_LABEL: Record<NavStatus, string> = {
  live: "Live",
  beta: "Beta",
  planned: "Backend not connected yet",
};

function StatusDot({ status }: { status: NavStatus }) {
  if (status === "live") return null;
  return (
    <span
      title={STATUS_LABEL[status]}
      aria-label={STATUS_LABEL[status]}
      className={
        status === "beta"
          ? "ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400"
          : "bg-ink-tertiary/50 ml-auto h-1.5 w-1.5 shrink-0 rounded-full"
      }
    />
  );
}

export default function AppSidebar({ user }: { user: ShellUser }) {
  const pathname = usePathname() ?? "";
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      NAV_GROUPS.map((group) => [group.label, group.defaultOpen ?? true]),
    ),
  );
  const initial = (user.name || user.email || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  const closeMobile = () => setOpenMobile(false);

  return (
    <Sidebar>
      <SidebarHeader className="pb-1">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 rounded-lg px-1 py-1"
          aria-label="Cortex dashboard"
          onClick={closeMobile}
        >
          <span className="border-white/15 grid h-9 w-9 shrink-0 place-items-center rounded-md border">
            <CortexLogo className="h-4 w-4 text-ink" />
          </span>
          <SidebarMenuLabel>
            <span className="flex items-baseline gap-1.5">
              <span className="text-[17px] font-semibold tracking-tight text-ink">
                Cortex
              </span>
              <span className="text-[10.5px] font-medium uppercase tracking-wider text-ink-muted">
                ai
              </span>
            </span>
          </SidebarMenuLabel>
        </Link>
      </SidebarHeader>

      <SidebarContent className="gap-1">
        {NAV_GROUPS.map((group) => {
          const open = openGroups[group.label] ?? true;
          const hasActive = group.items.some((item) =>
            isNavItemActive(pathname, item),
          );

          return (
            <div key={group.label} className="px-2">
              {collapsed ? (
                <div className="mx-1 my-2 h-px bg-border" aria-hidden="true" />
              ) : group.collapsible ? (
                <button
                  type="button"
                  onClick={() =>
                    setOpenGroups((prev) => ({
                      ...prev,
                      [group.label]: !prev[group.label],
                    }))
                  }
                  aria-expanded={open}
                  className="flex w-full items-center gap-1 rounded-md px-2 pb-1 pt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-ink-muted transition-colors hover:text-ink-secondary"
                >
                  <span>{group.label}</span>
                  {hasActive && !open && (
                    <span className="h-1 w-1 rounded-full bg-brand-solid" />
                  )}
                  <ChevronRight
                    className={`ml-auto h-3 w-3 transition-transform ${open ? "rotate-90" : ""}`}
                  />
                </button>
              ) : (
                <p className="px-2 pb-1 pt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-ink-muted">
                  {group.label}
                </p>
              )}

              {(open || collapsed) && (
                <SidebarMenu className="gap-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavItemActive(pathname, item);
                    return (
                      <SidebarMenuItem key={`${group.label}-${item.label}`}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={item.label}
                          onClick={closeMobile}
                        >
                          <Link
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                          >
                            <Icon
                              className="h-[17px] w-[17px] shrink-0"
                              strokeWidth={1.7}
                            />
                            <SidebarMenuLabel>
                              <span className="truncate">{item.label}</span>
                            </SidebarMenuLabel>
                            <SidebarMenuLabel>
                              <StatusDot status={item.status} />
                            </SidebarMenuLabel>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              )}
            </div>
          );
        })}
      </SidebarContent>

      <SidebarFooter>
        {!collapsed && (
          <div className="mb-2 rounded-xl border border-border bg-surface-subtle p-3">
            <p className="text-[13px] font-semibold text-ink">
              Save 20% for life
            </p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-secondary">
              More usage for every dollar with Cortex Pro.
            </p>
            <Link
              href="/pricing"
              className="mt-2.5 flex h-8 items-center justify-center rounded-lg bg-surface-strong text-[12.5px] font-medium text-ink transition-colors hover:bg-surface-hover"
            >
              See plans
            </Link>
          </div>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-surface-subtle"
            >
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarImage src={user.avatarUrl ?? undefined} alt="" />
                <AvatarFallback className="text-white bg-brand-solid text-xs font-medium">
                  {initial}
                </AvatarFallback>
              </Avatar>
              <SidebarMenuLabel>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[12.5px] font-medium text-ink">
                    {user.name}
                  </span>
                  <span className="truncate text-[11px] text-ink-muted">
                    {user.email}
                  </span>
                </span>
              </SidebarMenuLabel>
              {!collapsed && (
                <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="dark w-56">
            <DropdownMenuLabel className="truncate">
              {user.email}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/dashboard/profile">Your profile</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/dashboard/settings">Settings</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/dashboard/billing">Billing</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <form action={signOut}>
              <DropdownMenuItem asChild>
                <button type="submit" className="w-full">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </button>
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
