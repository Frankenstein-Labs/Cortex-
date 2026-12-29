import { ScrollText } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { isMissingSchema } from "@/lib/auth/org";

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

function statusTone(status: number) {
  if (status >= 500) return "text-rose-300";
  if (status >= 400) return "text-amber-300";
  return "text-ink-secondary";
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
      <div>
        <PageHeader
          title="Request Logs"
          description="Every API request made with your keys, with cost and latency."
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
      <div>
        <PageHeader
          title="Request Logs"
          description="Every API request made with your keys, with cost and latency."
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
    <div>
      <PageHeader
        title="Request Logs"
        description="The last 100 API requests recorded for your organizations."
      />

      {logs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface-subtle p-10 text-center">
          <ScrollText className="mx-auto h-5 w-5 text-ink-tertiary" />
          <p className="mt-3 text-[13.5px] font-medium text-ink">
            No requests recorded yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-ink-secondary">
            Rows appear here once a request goes through the Cortex API with an
            organization API key. Nothing is generated while no key is in use.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                <th className="px-4 py-2.5 font-medium">Time</th>
                <th className="px-4 py-2.5 font-medium">Route</th>
                <th className="px-4 py-2.5 font-medium">Model</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium">Latency</th>
                <th className="px-4 py-2.5 text-right font-medium">Tokens</th>
                <th className="px-4 py-2.5 text-right font-medium">Cost</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-border/60 text-[12.5px] text-ink-secondary last:border-0"
                >
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {formatTime(log.created_at)}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11.5px] text-ink">
                    {log.route}
                  </td>
                  <td className="px-4 py-2.5">{log.model ?? "—"}</td>
                  <td
                    className={`px-4 py-2.5 font-medium ${statusTone(log.status)}`}
                  >
                    {log.status}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {log.latency_ms === null ? "—" : `${log.latency_ms} ms`}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {log.tokens_in} / {log.tokens_out}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    ${Number(log.cost_usd).toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
