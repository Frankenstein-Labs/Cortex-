import Link from "next/link";
import { Activity } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { resolveOrg } from "@/lib/auth/org";

export const dynamic = "force-dynamic";

type AuditEntry = {
  id: number;
  action: string;
  target: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: { org?: string };
}) {
  const { state, active, memberships, message } = await resolveOrg(
    searchParams.org,
  );

  if (state !== "ready" || !active) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader title="Activity Logs" className="mb-0" />
        <SetupNotice
          title={
            state === "missing"
              ? "Multi-tenant schema not installed"
              : state === "unavailable"
                ? "The database is unreachable"
                : "No organization yet"
          }
          description={
            state === "ready"
              ? "Create an organization to see its activity."
              : state === "missing"
                ? "The audit log lives in the audit_log table from the multi-tenant migration."
                : `Organizations could not be loaded: ${message ?? "unknown error"}.`
          }
          steps={["Open Organizations", "Reload this page"]}
        />
      </div>
    );
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("audit_log")
    .select("id, action, target, metadata, created_at")
    .eq("org_id", active.organization.id)
    .order("created_at", { ascending: false })
    .limit(100);

  const entries = (data ?? []) as AuditEntry[];

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Activity Logs"
        description={`Every recorded change inside ${active.organization.name}.`}
        className="mb-0"
      />

      {error && (
        <SetupNotice
          title="The activity log could not be loaded"
          description={error.message}
          steps={["Reload this page"]}
        />
      )}

      <div className="dash-card overflow-hidden">
        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Activity className="h-6 w-6 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium text-foreground">
              No activity recorded yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Creating an organization, inviting someone, accepting an
              invitation and changing a role are all written here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3 text-right">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 text-sm font-medium text-foreground">
                      {entry.action}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                      {entry.target ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {entry.metadata && Object.keys(entry.metadata).length > 0
                        ? Object.entries(entry.metadata)
                            .map(([key, value]) => `${key}: ${String(value)}`)
                            .join(", ")
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums text-muted-foreground">
                      {new Date(entry.created_at).toLocaleString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {memberships.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => (
            <Link
              key={organization.id}
              href={`/dashboard/organization/activity?org=${organization.id}`}
              className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {organization.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
