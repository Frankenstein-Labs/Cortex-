import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import AppSidebar, { type ShellUser } from "@/components/dashboard/app-sidebar";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import ContentFrame from "@/components/dashboard/content-frame";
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

  return (
    <div
      id="cortex-dashboard"
      className="dark min-h-screen bg-background text-ink"
    >
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <AppSidebar user={shellUser} />
          <SidebarInset>
            <DashboardHeader />
            <ContentFrame>{children}</ContentFrame>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </div>
  );
}
