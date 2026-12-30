import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { CheckCircle2, CircleSlash, Database } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import CopyButton from "@/components/dashboard/copy-button";
import { createClient } from "@/utils/supabase/server";
import { isMissingSchema } from "@/lib/auth/org";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const REQUIRED_TABLES = [
  { name: "profiles", source: "init" },
  { name: "subscriptions", source: "init" },
  { name: "usage", source: "init" },
  { name: "credit_ledger", source: "init" },
  { name: "organizations", source: "organizations" },
  { name: "org_members", source: "organizations" },
  { name: "projects", source: "organizations" },
  { name: "agent_sessions", source: "organizations" },
  { name: "executions", source: "organizations" },
  { name: "request_logs", source: "organizations" },
];

function readMigrations() {
  const dir = path.join(process.cwd(), "supabase", "migrations");
  try {
    return readdirSync(dir)
      .filter((file) => file.endsWith(".sql"))
      .sort()
      .map((file) => ({
        file,
        sql: readFileSync(path.join(dir, file), "utf8"),
      }));
  } catch {
    return [];
  }
}

export default async function SetupPage() {
  const supabase = createClient();

  const statuses = await Promise.all(
    REQUIRED_TABLES.map(async (table) => {
      const { error } = await supabase
        .from(table.name)
        .select("*", { count: "exact", head: true });
      if (!error) return { ...table, state: "present" as const };
      if (isMissingSchema(error))
        return { ...table, state: "missing" as const };
      return { ...table, state: "error" as const, detail: error.message };
    }),
  );

  const missing = statuses.filter((s) => s.state === "missing");
  const migrations = readMigrations();

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Database Setup"
        description="Check which Supabase tables are present and copy the SQL migrations for missing ones."
        className="mb-0"
      />

      <div
        className={cn(
          "dash-card flex items-start gap-3 p-4",
          missing.length === 0
            ? "border-emerald-500/30 bg-emerald-500/5"
            : "border-amber-500/30 bg-amber-500/5",
        )}
      >
        <Database
          className={cn(
            "mt-0.5 h-4 w-4 shrink-0",
            missing.length === 0 ? "text-emerald-500" : "text-amber-500",
          )}
        />
        <div>
          <p className="text-sm font-semibold text-foreground">
            {missing.length === 0
              ? "Every required table is present"
              : `${missing.length} table${missing.length > 1 ? "s" : ""} missing`}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {missing.length === 0
              ? "Organizations, projects, sessions, executions, logs, and the member directory are ready."
              : "Apply the migrations below in Supabase SQL Editor to unlock all multi-tenant features."}
          </p>
        </div>
      </div>

      <section className="dash-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                <th className="px-4 py-3">Table</th>
                <th className="px-4 py-3">Migration</th>
                <th className="px-4 py-3 text-right">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {statuses.map((table) => (
                <tr key={table.name} className="hover:bg-muted/30">
                  <td className="px-4 py-2.5 font-mono text-xs font-medium text-foreground">
                    {table.name}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">
                    {table.source === "init" ? "existing" : "multi-tenant"}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {table.state === "present" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-500">
                        <CheckCircle2 className="h-3 w-3" />
                        present
                      </span>
                    ) : table.state === "missing" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-500">
                        <CircleSlash className="h-3 w-3" />
                        missing
                      </span>
                    ) : (
                      <span
                        className="inline-flex rounded-md border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive"
                        title={table.detail}
                      >
                        error
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            SQL migrations
          </h2>
          <p className="text-xs text-muted-foreground">
            Open Supabase Dashboard → SQL Editor, create a query, paste a file
            below, and run it in order.
          </p>
        </div>

        {migrations.length === 0 ? (
          <div className="dash-card p-4 text-sm text-muted-foreground">
            Migration files were not bundled with this deployment. Run{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
              supabase db push
            </code>{" "}
            from the repository.
          </div>
        ) : (
          migrations.map((migration) => (
            <article key={migration.file} className="dash-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
                <span className="font-mono text-xs font-medium text-foreground">
                  {migration.file}
                </span>
                <CopyButton value={migration.sql} label="Copy SQL" />
              </div>
              <pre className="max-h-72 overflow-auto p-4 font-mono text-xs leading-relaxed text-muted-foreground">
                <code>{migration.sql}</code>
              </pre>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
