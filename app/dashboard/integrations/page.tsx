import Link from "next/link";
import { ArrowUpRight, Github, Gitlab } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { resolveOrg } from "@/lib/auth/org";
import { PROVIDERS, type Provider } from "@/lib/integrations";

export const dynamic = "force-dynamic";

type IntegrationRow = {
  provider: Provider;
  account_login: string;
  account_name: string | null;
  connected_at: string;
};

const ICONS: Record<Provider, typeof Github> = {
  github: Github,
  gitlab: Gitlab,
};

export default async function IntegrationsPage({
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
        <PageHeader title="Integrations" className="mb-0" />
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
              ? "Create an organization before connecting a repository provider."
              : state === "missing"
                ? "Integrations live in the integrations table from the platform migration."
                : `Organizations could not be loaded: ${message ?? "unknown error"}.`
          }
          steps={["Open Organizations", "Reload this page"]}
        />
      </div>
    );
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("integrations")
    .select("provider, account_login, account_name, connected_at")
    .eq("org_id", active.organization.id);

  const connected = new Map(
    ((data ?? []) as IntegrationRow[]).map((row) => [row.provider, row]),
  );

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Integrations"
        description={`Repository providers ${active.organization.name} can work from.`}
        className="mb-0"
      />

      {error && (
        <SetupNotice
          title="Integrations could not be loaded"
          description={error.message}
          steps={["Reload this page"]}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {(Object.keys(PROVIDERS) as Provider[]).map((provider) => {
          const meta = PROVIDERS[provider];
          const Icon = ICONS[provider];
          const row = connected.get(provider);
          return (
            <Link
              key={provider}
              href={`/dashboard/integrations/${provider}?org=${active.organization.id}`}
              className="dash-card flex flex-col gap-3 p-5 transition hover:border-primary/40"
            >
              <div className="flex items-start justify-between">
                <span className="flex items-center gap-2.5">
                  <Icon className="h-5 w-5 text-foreground" />
                  <span className="text-sm font-semibold text-foreground">
                    {meta.label}
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
              </div>
              {row ? (
                <div>
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Connected as {row.account_login}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    since{" "}
                    {new Date(row.connected_at).toLocaleDateString("en-GB")}
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Not connected
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Add a token to clone the repositories of this organization.
                  </p>
                </div>
              )}
            </Link>
          );
        })}
      </div>

      <div className="dash-card p-5 text-xs leading-relaxed text-muted-foreground">
        Tokens are verified against the provider, stored server-side and never
        sent back to the browser. Projects reference a repository as
        <span className="font-mono"> owner/name</span> and use the token of the
        matching provider.
      </div>

      {memberships.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => (
            <Link
              key={organization.id}
              href={`/dashboard/integrations?org=${organization.id}`}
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
