import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import AppSidebar, { type ShellUser } from "@/components/dashboard/app-sidebar";
import DashboardHeader from "@/components/dashboard/dashboard-header";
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
            <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
              <div className="mx-auto w-full max-w-6xl">{children}</div>
            </main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </div>
  );
}
