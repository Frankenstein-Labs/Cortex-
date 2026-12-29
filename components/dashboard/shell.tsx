"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  BookOpen,
  CreditCard,
  Download,
  LogOut,
  Menu,
  Sparkles,
  UserRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import CortexLogo from "@/components/ui/CortexLogo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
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
};

const SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: "Dashboard",
    items: [
      { label: "Your Profile", href: "/dashboard", icon: UserRound },
      { label: "Usage", href: "/dashboard#usage", icon: BarChart3 },
      { label: "Billing", href: "/dashboard#billing", icon: CreditCard },
    ],
  },
  {
    label: "Product",
    items: [
      { label: "Plans & Pricing", href: "/pricing", icon: Sparkles },
      { label: "Pay as you go", href: "/pay-as-you-go", icon: Wallet },
      { label: "Download", href: "/#download", icon: Download },
      { label: "Docs", href: "/docs", icon: BookOpen },
    ],
  },
];

function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] leading-none transition-colors",
        active
          ? "bg-surface-hover font-medium text-ink"
          : "text-ink-secondary hover:bg-surface-subtle hover:text-ink",
      )}
    >
      <Icon className="h-[19px] w-[19px] shrink-0" strokeWidth={1.6} />
      {item.label}
    </Link>
  );
}

function SidebarContent({
  user,
  pathname,
  onNavigate,
  onClose,
}: {
  user: ShellUser;
  pathname: string;
  onNavigate: () => void;
  onClose: () => void;
}) {
  const initial = (user.name || user.email || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-2 pt-6">
        <Link
          href="/"
          className="flex items-center gap-3"
          aria-label="Cortex home"
        >
          <span className="border-white/25 grid h-10 w-10 place-items-center rounded-md border">
            <CortexLogo className="h-5 w-5 text-ink" />
          </span>
          <span className="text-[28px] font-semibold tracking-tight text-ink">
            Cortex
          </span>
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-ink-secondary hover:bg-surface-subtle hover:text-ink lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-6" aria-label="Dashboard">
        {SECTIONS.map((section) => (
          <div key={section.label} className="mt-8 first:mt-6">
            <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
              {section.label}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    active={pathname === item.href}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <div className="rounded-xl border border-border bg-surface-subtle p-4">
          <p className="text-[15px] font-semibold text-ink">
            Save 20% for life
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">
            Get more usage for every dollar with Cortex Pro.
          </p>
          <Link
            href="/pricing"
            onClick={onNavigate}
            className="mt-3 flex h-10 items-center justify-center rounded-lg bg-surface-strong text-[14px] font-medium text-ink transition-colors hover:bg-surface-hover"
          >
            See plans
          </Link>
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-lg px-2 py-2">
          <Avatar className="h-9 w-9 shrink-0">
            <AvatarImage src={user.avatarUrl ?? undefined} alt="" />
            <AvatarFallback className="text-white bg-brand-solid text-sm font-medium">
              {initial}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium text-ink">
              {user.name}
            </p>
            <p className="truncate text-[12px] text-ink-muted">{user.email}</p>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-md p-2 text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function DashboardShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="dark min-h-screen bg-background text-ink">
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-md p-1.5 text-ink-secondary hover:bg-surface-subtle hover:text-ink"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-sm font-medium">Dashboard</span>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={close}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[280px] border-r border-border bg-surface transition-transform duration-300 ease-out lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <SidebarContent
          user={user}
          pathname={pathname}
          onNavigate={close}
          onClose={close}
        />
      </aside>

      <div className="lg:pl-[280px]">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
          {children}
        </div>
      </div>
    </div>
  );
}
