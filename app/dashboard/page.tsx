import { Metadata } from "next/types";
import { redirect } from "next/navigation";
import OverviewDashboard, {
  type OverviewRequestLog,
} from "@/components/dashboard/overview-dashboard";
import { getUserAndSubscription } from "@/lib/data-fetching";
import { getOrganizations, isMissingSchema } from "@/lib/auth/org";
import { createClient } from "@/utils/supabase/server";
import { constructMetadata } from "@/lib/utils";

export const metadata: Metadata = constructMetadata({
  title: "Dashboard",
  noindex: true,
  description: "Manage your account, billing, and team preferences.",
  canonical: "/dashboard",
});

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const {
    user,
    subscription,
    redirect: redirectTo,
    openAppQueryParams,
  } = await getUserAndSubscription();

  if (redirectTo || !user) {
    return redirect(redirectTo ?? "/signin");
  }

  const supabase = createClient();
  const [orgResult, logsResult] = await Promise.all([
    getOrganizations().catch(() => ({
      state: "unavailable" as const,
      memberships: [],
    })),
    supabase
      .from("request_logs")
      .select(
        "id, route, model, status, latency_ms, tokens_in, tokens_out, cost_usd, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  let logsState: "ready" | "missing" | "unavailable" = "ready";
  let logs: OverviewRequestLog[] = [];

  if (logsResult.error) {
    logsState = isMissingSchema(logsResult.error) ? "missing" : "unavailable";
  } else {
    logs = (logsResult.data ?? []) as OverviewRequestLog[];
  }

  return (
    <OverviewDashboard
      subscription={subscription}
      openAppQueryParams={openAppQueryParams}
      user={user}
      organizationsCount={orgResult.memberships.length}
      logs={logs}
      logsState={logsState}
    />
  );
}
