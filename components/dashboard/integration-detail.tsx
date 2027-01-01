import Link from "next/link";
import { CheckCircle2, GitBranch, Plug } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { resolveOrg } from "@/lib/auth/org";
import { PROVIDERS, type Provider } from "@/lib/integrations";
import {
  connectIntegration,
  disconnectIntegration,
} from "@/app/dashboard/integrations/actions";

export const dynamic = "force-dynamic";

type IntegrationRow = {
  id: string;
  provider: Provider;
  account_login: string;
  account_name: string | null;
  avatar_url: string | null;
  scopes: string[];
  connected_at: string;
  last_verified_at: string | null;
};

const ERRORS: Record<string, string> = {
  org: "No organization selected.",
  token: "That token looks too short to be valid.",
  verify: "The provider rejected the token.",
  connect: "The integration could not be saved.",
  disconnect: "The integration could not be removed.",
  forbidden: "Your role does not allow this action.",
  auth: "Your session expired. Sign in again.",
};

export default async function IntegrationDetail({
  provider,
  searchParams,
}: {
  provider: Provider;
  searchParams: {
    org?: string;
    error?: string;
    detail?: string;
    connected?: string;
    disconnected?: string;
  };
}) {
  const meta = PROVIDERS[provider];
  const path = `/dashboard/integrations/${provider}`;
  const { state, active, canManage, message } = await resolveOrg(
    searchParams.org,
  );

  if (state !== "ready" || !active) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader title={meta.label} className="mb-0" />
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
              ? `Create an organization before connecting ${meta.label}.`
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
  const { data } = await supabase
    .from("integrations")
    .select(
      "id, provider, account_login, account_name, avatar_url, scopes, connected_at, last_verified_at",
    )
    .eq("org_id", active.organization.id)
    .eq("provider", provider)
    .maybeSingle();

  const integration = data as IntegrationRow | null;
  const errorMessage = searchParams.error
    ? (ERRORS[searchParams.error] ?? ERRORS.connect)
    : null;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title={meta.label}
        description={`Repositories ${active.organization.name} can open in Cortex.`}
        className="mb-0"
        actions={
          <Link
            href={`/dashboard/integrations?org=${active.organization.id}`}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-accent"
          >
            All integrations
          </Link>
        }
      />

      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {errorMessage}
          {searchParams.detail ? ` ${searchParams.detail}` : ""}
        </p>
      )}

      {searchParams.connected && (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-600 dark:text-emerald-400">
          {meta.label} connected.
        </p>
      )}
      {searchParams.disconnected && (
        <p className="rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm text-muted-foreground">
          {meta.label} disconnected. The stored token was deleted.
        </p>
      )}

      {integration ? (
        <div className="dash-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              {integration.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={integration.avatar_url}
                  alt=""
                  className="h-10 w-10 rounded-full border border-border"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted">
                  <GitBranch className="h-4 w-4 text-muted-foreground" />
                </span>
              )}
              <div>
                <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  {integration.account_login}
                </p>
                {integration.account_name && (
                  <p className="text-xs text-muted-foreground">
                    {integration.account_name}
                  </p>
                )}
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Connected{" "}
                  {new Date(integration.connected_at).toLocaleDateString(
                    "en-GB",
                  )}
                  {integration.scopes.length > 0
                    ? ` · scopes: ${integration.scopes.join(", ")}`
                    : ""}
                </p>
              </div>
            </div>
            {canManage && (
              <form action={disconnectIntegration}>
                <input
                  type="hidden"
                  name="org"
                  value={active.organization.id}
                />
                <input type="hidden" name="provider" value={provider} />
                <input
                  type="hidden"
                  name="integration"
                  value={integration.id}
                />
                <button
                  type="submit"
                  className="text-xs font-medium text-destructive hover:opacity-80"
                >
                  Disconnect
                </button>
              </form>
            )}
          </div>
          <p className="mt-4 rounded-lg border border-border bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
            The token is stored server-side and never sent back to the browser.
            Projects use it to clone the repository of the organization.
          </p>
        </div>
      ) : (
        <div className="dash-card flex flex-col items-center justify-center py-14 text-center">
          <Plug className="h-6 w-6 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">
            {meta.label} is not connected
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Paste a {meta.tokenLabel.toLowerCase()} with {meta.tokenHint}.
            Cortex checks it against {meta.label} before saving anything.
          </p>
        </div>
      )}

      {canManage ? (
        <div className="dash-card p-5">
          <h2 className="text-sm font-semibold text-foreground">
            {integration ? "Replace the token" : `Connect ${meta.label}`}
          </h2>
          <form
            action={connectIntegration}
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <input type="hidden" name="org" value={active.organization.id} />
            <input type="hidden" name="provider" value={provider} />
            <label className="flex flex-1 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
              {meta.tokenLabel}
              <input
                name="token"
                type="password"
                required
                autoComplete="off"
                placeholder={provider === "github" ? "ghp_…" : "glpat-…"}
                className="h-9 rounded-lg border border-border bg-card px-3 font-mono text-sm text-foreground outline-none focus:border-primary"
              />
            </label>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              {integration ? "Replace" : "Connect"}
            </button>
          </form>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Create one at{" "}
            <a
              href={meta.tokenUrl}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-foreground"
            >
              {meta.label} settings
            </a>
            . Required: {meta.tokenHint}.
          </p>
        </div>
      ) : (
        <div className="dash-card p-5 text-xs text-muted-foreground">
          Only owners and admins can connect {meta.label}.
        </div>
      )}

      <p className="text-[11px] text-muted-foreground">
        Need the repositories list? It appears on the{" "}
        <Link
          href={`${path}?org=${active.organization.id}&verify=1`}
          className="underline hover:text-foreground"
        >
          verification run
        </Link>{" "}
        when you reconnect.
      </p>
    </div>
  );
}
