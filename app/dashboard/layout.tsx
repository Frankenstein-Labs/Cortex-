import "./dashboard.css";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getOrganizations } from "@/lib/auth/org";
import AppSidebar, { type ShellUser } from "@/components/dashboard/app-sidebar";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import ContentFrame from "@/components/dashboard/content-frame";
import DashboardThemeScope from "@/components/dashboard/dashboard-theme-scope";
import { CommandPaletteProvider } from "@/components/dashboard/command-palette";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/signin?next=/dashboard");
  }

  const orgResult = await getOrganizations().catch(() => ({
    state: "unavailable" as const,
    memberships: [],
  }));

  const organizations = orgResult.memberships.map((m) => ({
    id: m.organization.id,
    name: m.organization.name,
    slug: m.organization.slug,
    role: m.role,
  }));

  const metadata = user.user_metadata ?? {};
  const shellUser: ShellUser = {
    name:
      metadata.full_name ??
      metadata.name ??
      metadata.login_name ??
      user.email?.split("@")[0] ??
      "Your account",
    email: user.email ?? "",
    avatarUrl: metadata.avatar_url ?? null,
  };

  const cookieStore = cookies();
  const sidebarCookie = cookieStore.get("sidebar_state")?.value;
  const defaultOpen =
    sidebarCookie === undefined ? true : sidebarCookie === "true";

  return (
    <div
      id="cortex-dashboard"
      className="h-dvh w-full overflow-hidden bg-sidebar text-foreground"
    >
      <DashboardThemeScope />
      <CommandPaletteProvider>
        <SidebarProvider defaultOpen={defaultOpen}>
          <AppSidebar user={shellUser} organizations={organizations} />
          <SidebarInset>
            <DashboardHeader />
            <ContentFrame>{children}</ContentFrame>
          </SidebarInset>
        </SidebarProvider>
      </CommandPaletteProvider>
    </div>
  );
}
