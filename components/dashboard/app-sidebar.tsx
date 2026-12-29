"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Sparkles,
  Terminal,
  Wallet,
  type LucideIcon,
} from "lucide-react";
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
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuLabel,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOut } from "@/app/dashboard/actions";

export type ShellUser = {
  name: string;
  email: string;
  avatarUrl?: string | null;
};

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
};

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        exact: true,
      },
      { label: "Usage", href: "/dashboard/usage", icon: BarChart3 },
      { label: "Billing", href: "/dashboard/billing", icon: CreditCard },
    ],
  },
  {
    label: "Cloud",
    items: [
      { label: "Sessions", href: "/dashboard/cloud", icon: Terminal },
      { label: "Agent", href: "/dashboard/cloud/agent", icon: Sparkles },
    ],
  },
  {
    label: "Resources",
    items: [
      { label: "Plans & Pricing", href: "/pricing", icon: Sparkles },
      { label: "Pay as you go", href: "/pay-as-you-go", icon: Wallet },
      { label: "Docs", href: "/docs", icon: BookOpen },
    ],
  },
];

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

export default function AppSidebar({ user }: { user: ShellUser }) {
  const pathname = usePathname() ?? "";
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const initial = (user.name || user.email || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <Sidebar>
      <SidebarHeader className="pb-2">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg px-1 py-1"
          aria-label="Cortex home"
        >
          <span className="border-white/20 grid h-9 w-9 shrink-0 place-items-center rounded-md border">
            <CortexLogo className="h-4 w-4 text-ink" />
          </span>
          <SidebarMenuLabel>
            <span className="text-[19px] font-semibold tracking-tight text-ink">
              Cortex
            </span>
          </SidebarMenuLabel>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>
              <SidebarMenuLabel>{group.label}</SidebarMenuLabel>
            </SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(pathname, item);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.label}
                      onClick={() => setOpenMobile(false)}
                    >
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
                        <SidebarMenuLabel>{item.label}</SidebarMenuLabel>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        {!collapsed && (
          <div className="mb-3 rounded-xl border border-border bg-surface-subtle p-3.5">
            <p className="text-[14px] font-semibold text-ink">
              Save 20% for life
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-secondary">
              Get more usage for every dollar with Cortex Pro.
            </p>
            <Link
              href="/pricing"
              className="mt-3 flex h-9 items-center justify-center rounded-lg bg-surface-strong text-[13px] font-medium text-ink transition-colors hover:bg-surface-hover"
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
                  <span className="truncate text-[13px] font-medium text-ink">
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
              <Link href="/dashboard">Account</Link>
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
