"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Plus, Sparkles } from "lucide-react";
import CortexLogo from "@/components/ui/CortexLogo";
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
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

export type ShellOrganization = {
  id: string;
  name: string;
  slug: string;
  role: string;
};

const ACTIVE_ORG_COOKIE = "cortex_active_org";

export function OrgSwitcher({
  organizations,
}: {
  organizations: ShellOrganization[];
}) {
  const { isMobile, state, setOpenMobile } = useSidebar();
  const router = useRouter();
  const collapsed = state === "collapsed" && !isMobile;

  const [activeOrgId, setActiveOrgId] = React.useState<string | null>(
    organizations[0]?.id ?? null,
  );

  React.useEffect(() => {
    const match = document.cookie.match(
      new RegExp(`(?:^|; )${ACTIVE_ORG_COOKIE}=([^;]*)`),
    );
    const saved = match ? decodeURIComponent(match[1]) : null;
    if (saved && organizations.some((org) => org.id === saved)) {
      setActiveOrgId(saved);
    }
  }, [organizations]);

  const activeOrg =
    organizations.find((org) => org.id === activeOrgId) ?? organizations[0];

  const handleSelectOrg = (orgId: string) => {
    setActiveOrgId(orgId);
    document.cookie = `${ACTIVE_ORG_COOKIE}=${encodeURIComponent(orgId)}; path=/; max-age=31536000; SameSite=Lax`;
    setOpenMobile(false);
    router.refresh();
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              tooltip={activeOrg ? activeOrg.name : "Cortex AI"}
              className="pr-9 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground md:pr-2"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shadow-sm">
                <CortexLogo className="h-4 w-4" />
              </div>
              {!collapsed && (
                <>
                  <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold text-sidebar-foreground">
                      {activeOrg ? activeOrg.name : "Cortex AI"}
                    </span>
                    <span className="truncate text-xs capitalize text-muted-foreground">
                      {activeOrg ? activeOrg.role : "Workspace"}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
                </>
              )}
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            data-dashboard-portal=""
            className="w-64 max-w-[calc(100vw-2rem)] rounded-lg border-border bg-popover text-popover-foreground shadow-lg"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={isMobile ? 6 : collapsed ? 14 : 8}
            collisionPadding={12}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                Organizations
              </DropdownMenuLabel>
              {organizations.length === 0 ? (
                <DropdownMenuItem
                  onSelect={() => {
                    setOpenMobile(false);
                    router.push("/dashboard");
                  }}
                  className="gap-2.5 p-2"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                    <Sparkles className="h-3.5 w-3.5 text-foreground" />
                  </div>
                  <div className="grid min-w-0 flex-1 leading-tight">
                    <span className="truncate text-sm font-medium">
                      Cortex AI
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      Personal workspace
                    </span>
                  </div>
                  <Check className="ml-auto h-4 w-4 text-foreground" />
                </DropdownMenuItem>
              ) : (
                organizations.map((org) => {
                  const isActive = activeOrg?.id === org.id;
                  return (
                    <DropdownMenuItem
                      key={org.id}
                      onSelect={() => handleSelectOrg(org.id)}
                      className="gap-2.5 p-2"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-xs font-semibold uppercase text-foreground">
                        {org.name.slice(0, 2)}
                      </div>
                      <div className="grid min-w-0 flex-1 leading-tight">
                        <span className="truncate text-sm font-medium">
                          {org.name}
                        </span>
                        <span className="truncate text-xs capitalize text-muted-foreground">
                          {org.role}
                        </span>
                      </div>
                      {isActive && (
                        <Check className="ml-auto h-4 w-4 text-foreground" />
                      )}
                    </DropdownMenuItem>
                  );
                })
              )}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                setOpenMobile(false);
                router.push("/dashboard/organizations");
              }}
              className="gap-2.5 p-2"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-transparent">
                <Plus className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">
                {organizations.length === 0
                  ? "Create organization"
                  : "Manage organizations"}
              </span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
