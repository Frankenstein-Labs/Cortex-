import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { CheckCircle2, CircleSlash, Database } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import CopyButton from "@/components/dashboard/copy-button";
import { createClient } from "@/utils/supabase/server";
import { isMissingSchema } from "@/lib/auth/org";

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
    <div>
      <PageHeader
        title="Database setup"
        description="Which tables this deployment can see, and the SQL that creates the missing ones."
      />

      <div
        className={`mb-5 rounded-xl border p-4 ${
          missing.length === 0
            ? "border-brand/30 bg-brand-soft"
            : "border-amber-400/30 bg-amber-400/[0.06]"
        }`}
      >
        <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
          <Database className="h-4 w-4" />
          {missing.length === 0
            ? "Every table is present"
            : `${missing.length} table${missing.length > 1 ? "s" : ""} missing`}
        </p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-ink-secondary">
          {missing.length === 0
            ? "Organizations, projects, sessions, executions, logs and the member directory are ready."
            : "The pages that depend on them show a setup notice instead of an empty screen."}
        </p>
      </div>

      <section className="mb-6 overflow-hidden rounded-xl border border-border">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-surface-subtle text-[11px] uppercase tracking-[0.06em] text-ink-muted">
              <th className="px-4 py-2.5 font-medium">Table</th>
              <th className="px-4 py-2.5 font-medium">Migration</th>
              <th className="px-4 py-2.5 font-medium">State</th>
            </tr>
          </thead>
          <tbody>
            {statuses.map((table) => (
              <tr
                key={table.name}
                className="border-b border-border/60 last:border-0"
              >
                <td className="px-4 py-2.5 font-mono text-[12px] text-ink">
                  {table.name}
                </td>
                <td className="px-4 py-2.5 text-[12px] text-ink-muted">
                  {table.source === "init" ? "existing" : "multi-tenant"}
                </td>
                <td className="px-4 py-2.5">
                  {table.state === "present" ? (
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-brand">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      present
                    </span>
                  ) : table.state === "missing" ? (
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-amber-300">
                      <CircleSlash className="h-3.5 w-3.5" />
                      missing
                    </span>
                  ) : (
                    <span
                      className="text-[12px] text-rose-300"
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
      </section>

      <section>
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
          How to apply
        </h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-ink-secondary">
          <li>Open the Supabase dashboard of this project.</li>
          <li>Go to SQL Editor and create a new query.</li>
          <li>Paste one migration below, run it, then repeat with the next.</li>
          <li>Reload this page: the state column must turn to present.</li>
        </ol>

        <div className="mt-4 space-y-4">
          {migrations.length === 0 ? (
            <p className="rounded-xl border border-border bg-surface-subtle p-4 text-[12.5px] text-ink-secondary">
              The migration files were not bundled with this deployment. Run
              them from the repository with{" "}
              <code className="font-mono text-ink">supabase db push</code>.
            </p>
          ) : (
            migrations.map((migration) => (
              <article
                key={migration.file}
                className="overflow-hidden rounded-xl border border-border bg-surface-subtle"
              >
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
                  <span className="font-mono text-[12px] text-ink">
                    {migration.file}
                  </span>
                  <CopyButton value={migration.sql} label="Copy SQL" />
                </header>
                <pre className="cx-scroll max-h-72 overflow-auto p-4 font-mono text-[11.5px] leading-[1.55] text-ink-secondary">
                  <code>{migration.sql}</code>
                </pre>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
