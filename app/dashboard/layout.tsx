import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import DashboardShell, { type ShellUser } from "@/components/dashboard/shell";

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

  return <DashboardShell user={shellUser}>{children}</DashboardShell>;
}
