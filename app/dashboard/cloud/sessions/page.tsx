import { SquareTerminal } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { isMissingSchema } from "@/lib/auth/org";
import { describeRuntime } from "@/lib/agent/runtime";

export const dynamic = "force-dynamic";

type Session = {
  id: string;
  title: string | null;
  status: string;
  runtime: string;
  started_at: string | null;
  ended_at: string | null;
  cost_usd: number | string;
  created_at: string;
  project: { name: string } | { name: string }[] | null;
};

const STATUS_TONE: Record<string, string> = {
  running: "text-brand",
  queued: "text-amber-300",
  idle: "text-ink-secondary",
  stopped: "text-ink-muted",
  failed: "text-rose-300",
};

function projectName(session: Session) {
  if (!session.project) return "—";
  return Array.isArray(session.project)
    ? (session.project[0]?.name ?? "—")
    : session.project.name;
}

export default async function SessionsPage() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("agent_sessions")
    .select(
      "id, title, status, runtime, started_at, ended_at, cost_usd, created_at, project:projects(name)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const runtime = describeRuntime();

  if (error) {
    return (
      <div>
        <PageHeader
          title="Agent Sessions"
          description="Every sandbox conversation, its state and its cost."
        />
        <SetupNotice
          title={
            isMissingSchema(error)
              ? "Agent sessions are not installed"
              : "Sessions could not be loaded"
          }
          description={
            isMissingSchema(error)
              ? "agent_sessions comes with the multi-tenant migration; rows are written by the execution layer."
              : error.message
          }
          steps={[
            "Apply supabase/migrations/20261229000001_organizations_projects.sql",
            "Configure an agent runtime so sessions can be created",
            "Reload this page",
          ]}
        />
      </div>
    );
  }

  const sessions = (data ?? []) as unknown as Session[];

  return (
    <div>
      <PageHeader
        title="Agent Sessions"
        description="Every sandbox conversation, its state and its cost."
      />

      <div className="mb-4 rounded-xl border border-border bg-surface-subtle px-4 py-3 text-[12.5px] text-ink-secondary">
        Execution runtime:{" "}
        <span className="font-medium text-ink">
          {runtime.configured ? runtime.id : "not configured"}
        </span>
        {!runtime.configured && <> — {runtime.hint}</>}
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface-subtle p-10 text-center">
          <SquareTerminal className="mx-auto h-5 w-5 text-ink-tertiary" />
          <p className="mt-3 text-[13.5px] font-medium text-ink">
            No session yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-ink-secondary">
            A session appears here as soon as the execution layer starts one.
            Without a configured runtime, none can be started.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                <th className="px-4 py-2.5 font-medium">Session</th>
                <th className="px-4 py-2.5 font-medium">Project</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Runtime</th>
                <th className="px-4 py-2.5 text-right font-medium">Cost</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr
                  key={session.id}
                  className="border-b border-border/60 last:border-0"
                >
                  <td className="px-4 py-3 text-[12.5px] text-ink">
                    {session.title ?? session.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-ink-secondary">
                    {projectName(session)}
                  </td>
                  <td
                    className={`px-4 py-3 text-[12.5px] font-medium ${STATUS_TONE[session.status] ?? "text-ink-secondary"}`}
                  >
                    {session.status}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11.5px] text-ink-muted">
                    {session.runtime}
                  </td>
                  <td className="px-4 py-3 text-right text-[12.5px] text-ink-secondary">
                    ${Number(session.cost_usd).toFixed(4)}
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
