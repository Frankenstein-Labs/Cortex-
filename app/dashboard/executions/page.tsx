import { History } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { isMissingSchema } from "@/lib/auth/org";

export const dynamic = "force-dynamic";

type Execution = {
  id: string;
  status: string;
  tokens_in: number;
  tokens_out: number;
  cost_usd: number | string;
  started_at: string;
  finished_at: string | null;
  project: { name: string } | { name: string }[] | null;
};

function projectName(row: Execution) {
  if (!row.project) return "—";
  return Array.isArray(row.project)
    ? (row.project[0]?.name ?? "—")
    : row.project.name;
}

function duration(row: Execution) {
  if (!row.finished_at) return "running";
  const ms =
    new Date(row.finished_at).getTime() - new Date(row.started_at).getTime();
  if (ms < 1000) return `${ms} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`;
  return `${Math.round(ms / 60_000)} min`;
}

export default async function ExecutionsPage() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("executions")
    .select(
      "id, status, tokens_in, tokens_out, cost_usd, started_at, finished_at, project:projects(name)",
    )
    .order("started_at", { ascending: false })
    .limit(100);

  if (error) {
    return (
      <div>
        <PageHeader
          title="Execution History"
          description="Every agent run, with its status, duration and cost."
        />
        <SetupNotice
          title={
            isMissingSchema(error)
              ? "Executions are not installed"
              : "Executions could not be loaded"
          }
          description={
            isMissingSchema(error)
              ? "The executions table comes with the multi-tenant migration and is written by the execution layer."
              : error.message
          }
          steps={[
            "Apply supabase/migrations/20261229000001_organizations_projects.sql",
            "Record one row per run from the runtime adapter",
            "Reload this page",
          ]}
        />
      </div>
    );
  }

  const executions = (data ?? []) as unknown as Execution[];

  return (
    <div>
      <PageHeader
        title="Execution History"
        description="Every agent run, with its status, duration and cost."
      />

      {executions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface-subtle p-10 text-center">
          <History className="mx-auto h-5 w-5 text-ink-tertiary" />
          <p className="mt-3 text-[13.5px] font-medium text-ink">
            No execution recorded
          </p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-ink-secondary">
            Executions are written by the runtime adapter when a task runs. With
            no runtime configured, this list stays empty — nothing is generated
            to fill it.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                <th className="px-4 py-2.5 font-medium">Started</th>
                <th className="px-4 py-2.5 font-medium">Project</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Duration</th>
                <th className="px-4 py-2.5 text-right font-medium">Tokens</th>
                <th className="px-4 py-2.5 text-right font-medium">Cost</th>
              </tr>
            </thead>
            <tbody>
              {executions.map((execution) => (
                <tr
                  key={execution.id}
                  className="border-b border-border/60 last:border-0"
                >
                  <td className="whitespace-nowrap px-4 py-3 text-[12.5px] text-ink-secondary">
                    {new Date(execution.started_at).toLocaleString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-ink">
                    {projectName(execution)}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-ink-secondary">
                    {execution.status}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-ink-secondary">
                    {duration(execution)}
                  </td>
                  <td className="px-4 py-3 text-right text-[12.5px] text-ink-secondary">
                    {execution.tokens_in} / {execution.tokens_out}
                  </td>
                  <td className="px-4 py-3 text-right text-[12.5px] text-ink-secondary">
                    ${Number(execution.cost_usd).toFixed(4)}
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
