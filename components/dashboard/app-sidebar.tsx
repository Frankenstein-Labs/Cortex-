"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as Collapsible from "@radix-ui/react-collapsible";
import {
  Bell,
  ChevronRight,
  ChevronsUpDown,
  CreditCard,
  LogOut,
  Settings,
  UserRound,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOut } from "@/app/dashboard/actions";
import { cn } from "@/lib/utils";
import { NAV_GROUPS, getActiveUrl, type NavItem } from "./nav-config";
import { OrgSwitcher, type ShellOrganization } from "./org-switcher";

export type ShellUser = {
  name: string;
  email: string;
  avatarUrl?: string | null;
};

export default function AppSidebar({
  user,
  organizations = [],
}: {
  user: ShellUser;
  organizations?: ShellOrganization[];
}) {
  const pathname = usePathname() ?? "";
  const activeUrl = getActiveUrl(pathname, NAV_GROUPS);

  return (
    <Sidebar>
      <SidebarHeader>
        <OrgSwitcher organizations={organizations} />
      </SidebarHeader>

      <SidebarContent>
        {NAV_GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => (
                <NavMainItem
                  key={`${group.label}-${item.title}`}
                  item={item}
                  activeUrl={activeUrl}
                />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}

function NavMainItem({
  item,
  activeUrl,
}: {
  item: NavItem;
  activeUrl?: string;
}) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const Icon = item.icon;
  const children = item.items ?? [];
  const closeMobile = () => setOpenMobile(false);

  if (children.length === 0) {
    const active = item.url === activeUrl;
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={active}
          tooltip={item.title}
          onClick={closeMobile}
        >
          <Link href={item.url} aria-current={active ? "page" : undefined}>
            <Icon />
            {!collapsed && <span className="truncate">{item.title}</span>}
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  const hasActiveChild = children.some((child) => child.url === activeUrl);

  // When desktop sidebar is collapsed to the icon rail, show children in a crisp right-side dropdown
  if (collapsed) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              tooltip={item.title}
              isActive={hasActiveChild}
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Icon />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            data-dashboard-portal=""
            side="right"
            align="start"
            sideOffset={14}
            className="w-52 rounded-lg border-border bg-popover text-popover-foreground shadow-lg"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                {item.title}
              </DropdownMenuLabel>
              {children.map((child) => {
                const ChildIcon = child.icon;
                const active = child.url === activeUrl;
                return (
                  <DropdownMenuItem
                    key={child.url}
                    asChild
                    className={cn(
                      "gap-2",
                      active && "bg-accent font-medium text-accent-foreground",
                    )}
                  >
                    <Link
                      href={child.url}
                      aria-current={active ? "page" : undefined}
                    >
                      <ChildIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{child.title}</span>
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible.Root defaultOpen={item.defaultOpen || hasActiveChild} asChild>
      <SidebarMenuItem>
        <Collapsible.Trigger asChild>
          <SidebarMenuButton
            className={cn(
              "group/collapsible",
              hasActiveChild &&
                "font-medium text-sidebar-foreground [&>svg:first-child]:text-sidebar-primary",
            )}
          >
            <Icon />
            <span className="flex-1 truncate">{item.title}</span>
            <ChevronRight className="ml-auto h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </Collapsible.Trigger>
        <Collapsible.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
          <SidebarMenuSub>
            {children.map((child) => {
              const active = child.url === activeUrl;
              return (
                <SidebarMenuSubItem key={child.url}>
                  <SidebarMenuSubButton
                    asChild
                    isActive={active}
                    onClick={closeMobile}
                  >
                    <Link
                      href={child.url}
                      aria-current={active ? "page" : undefined}
                    >
                      <span className="truncate">{child.title}</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              );
            })}
          </SidebarMenuSub>
        </Collapsible.Content>
      </SidebarMenuItem>
    </Collapsible.Root>
  );
}

function NavUser({ user }: { user: ShellUser }) {
  const router = useRouter();
  const { isMobile, state, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const initials = (user.name || user.email || "U")
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const goTo = (href: string) => {
    setOpenMobile(false);
    router.push(href);
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              tooltip={user.name}
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 shrink-0 rounded-lg border border-sidebar-border">
                <AvatarImage
                  src={user.avatarUrl ?? undefined}
                  alt={user.name}
                  className="object-cover"
                />
                <AvatarFallback className="rounded-lg bg-sidebar-accent text-xs font-semibold text-sidebar-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <>
                  <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium text-sidebar-foreground">
                      {user.name}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
                </>
              )}
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            data-dashboard-portal=""
            className={cn(
              "rounded-lg border-border bg-popover text-popover-foreground shadow-xl",
              isMobile
                ? "w-[var(--radix-dropdown-menu-trigger-width)] min-w-56"
                : "w-64",
            )}
            side={isMobile ? "top" : "right"}
            align={isMobile ? "start" : "end"}
            sideOffset={isMobile ? 8 : collapsed ? 14 : 8}
            collisionPadding={12}
          >
            <DropdownMenuLabel className="p-2 font-normal">
              <div className="flex items-center gap-2.5 text-left text-sm">
                <Avatar className="h-8 w-8 shrink-0 rounded-lg border border-border">
                  <AvatarImage
                    src={user.avatarUrl ?? undefined}
                    alt={user.name}
                    className="object-cover"
                  />
                  <AvatarFallback className="rounded-lg bg-muted text-xs font-semibold text-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate text-sm font-medium text-foreground">
                    {user.name}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onSelect={() => goTo("/dashboard/profile")}>
                <UserRound className="mr-2 h-4 w-4 text-muted-foreground" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => goTo("/dashboard/billing")}>
                <CreditCard className="mr-2 h-4 w-4 text-muted-foreground" />
                Billing
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => goTo("/dashboard/notifications")}
              >
                <Bell className="mr-2 h-4 w-4 text-muted-foreground" />
                Notifications
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => goTo("/dashboard/settings")}>
                <Settings className="mr-2 h-4 w-4 text-muted-foreground" />
                Settings
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <form action={signOut}>
              <DropdownMenuItem asChild>
                <button
                  type="submit"
                  className="flex w-full cursor-pointer items-center text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </button>
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
