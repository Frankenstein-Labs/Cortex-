import { ScrollText } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { isMissingSchema } from "@/lib/auth/org";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type RequestLog = {
  id: number;
  route: string;
  model: string | null;
  status: number;
  latency_ms: number | null;
  tokens_in: number;
  tokens_out: number;
  cost_usd: number | string;
  created_at: string;
};

function formatTime(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function statusBadgeClass(status: number) {
  if (status >= 500) {
    return "border-destructive/30 bg-destructive/10 text-destructive";
  }
  if (status >= 400) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-500";
  }
  return "border-emerald-500/30 bg-emerald-500/10 text-emerald-500";
}

export default async function RequestLogsPage() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("request_logs")
    .select(
      "id, route, model, status, latency_ms, tokens_in, tokens_out, cost_usd, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error && !isMissingSchema(error)) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader
          title="Request Logs"
          description="Every API request made with your keys, with cost and latency."
          className="mb-0"
        />
        <SetupNotice
          title="The database is unreachable"
          description={`Request logs could not be loaded: ${error.message}.`}
          steps={["Check the Supabase project status", "Reload this page"]}
        />
      </div>
    );
  }

  if (error && isMissingSchema(error)) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader
          title="Request Logs"
          description="Every API request made with your keys, with cost and latency."
          className="mb-0"
        />
        <SetupNotice
          title="Request logs are not installed"
          description="The request_logs table comes with the multi-tenant migration and is written by the Cortex API."
          steps={[
            "Apply supabase/migrations/20261229000001_organizations_projects.sql",
            "Have the Cortex API insert one row per request (org_id, route, status, tokens, cost)",
            "Reload this page",
          ]}
        />
      </div>
    );
  }

  const logs = (data ?? []) as RequestLog[];

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Request Logs"
        description="The last 100 API requests recorded for your organizations."
        className="mb-0"
      />

      {logs.length === 0 ? (
        <div className="dash-card flex flex-col items-center justify-center border-dashed py-14 text-center">
          <ScrollText className="h-6 w-6 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">
            No requests recorded yet
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
            Rows appear here once a request goes through the Cortex API with an
            organization API key.
          </p>
        </div>
      ) : (
        <div className="dash-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Model</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Latency</th>
                  <th className="px-4 py-3 text-right">Tokens (in / out)</th>
                  <th className="px-4 py-3 text-right">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70 text-sm">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-muted-foreground">
                      {formatTime(log.created_at)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                      {log.route}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {log.model ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums",
                          statusBadgeClass(log.status),
                        )}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums text-muted-foreground">
                      {log.latency_ms === null ? "—" : `${log.latency_ms} ms`}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums text-muted-foreground">
                      {log.tokens_in} / {log.tokens_out}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-medium tabular-nums text-foreground">
                      ${Number(log.cost_usd).toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
