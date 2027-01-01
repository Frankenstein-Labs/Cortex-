import Link from "next/link";
import { KeyRound } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { resolveOrg } from "@/lib/auth/org";
import { createApiKey, revokeApiKey } from "./actions";

export const dynamic = "force-dynamic";

type ApiKey = {
  id: string;
  name: string;
  scopes: string[];
  last_used_at: string | null;
  created_at: string;
  revoked_at: string | null;
};

const ERRORS: Record<string, string> = {
  name: "The name must be between 2 and 60 characters.",
  forbidden: "Your role does not allow this action.",
  auth: "Your session expired. Sign in again.",
  create: "The key could not be created.",
  revoke: "The key could not be revoked.",
  org: "No organization selected.",
};

export default async function ApiKeysPage({
  searchParams,
}: {
  searchParams: {
    org?: string;
    error?: string;
    created?: string;
    key?: string;
    revoked?: string;
  };
}) {
  const { state, memberships, active, message, canWrite } = await resolveOrg(
    searchParams.org,
  );

  if (state !== "ready" || !active) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader title="API Keys" className="mb-0" />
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
              ? "Create an organization before issuing API keys."
              : state === "missing"
                ? "Keys live in the api_keys table from the multi-tenant migration."
                : `Organizations could not be loaded: ${message ?? "unknown error"}.`
          }
          steps={
            state === "ready"
              ? ["Open Organizations and create one", "Come back to this page"]
              : ["Apply the multi-tenant migration", "Reload this page"]
          }
        />
      </div>
    );
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("api_keys")
    .select("id, name, scopes, last_used_at, created_at, revoked_at")
    .eq("org_id", active.organization.id)
    .order("created_at", { ascending: false });

  const keys = (data ?? []) as ApiKey[];
  const errorMessage = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="API Keys"
        description={`Keys that call Cortex APIs for ${active.organization.name}.`}
        className="mb-0"
      />

      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {errorMessage}
        </p>
      )}

      {searchParams.key && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-sm text-amber-600 dark:text-amber-400">
          <p className="font-medium">
            Copy this key now: it is shown once and only its hash is stored.
          </p>
          <p className="mt-1 break-all font-mono text-xs">{searchParams.key}</p>
        </div>
      )}

      {searchParams.revoked && (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-600 dark:text-emerald-400">
          Key revoked.
        </p>
      )}

      {error && (
        <SetupNotice
          title="Keys could not be loaded"
          description={error.message}
          steps={["Reload this page"]}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="dash-card overflow-hidden">
          {keys.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <KeyRound className="h-6 w-6 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium text-foreground">
                No API key yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Create one to call the Cortex API from your own services.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Scopes</th>
                    <th className="px-4 py-3">Last used</th>
                    <th className="px-4 py-3 text-right">Created</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {keys.map((key) => (
                    <tr key={key.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-foreground">
                          {key.name}
                        </p>
                        {key.revoked_at && (
                          <p className="text-[11px] text-destructive">
                            revoked
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {key.scopes.join(", ") || "none"}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {key.last_used_at
                          ? new Date(key.last_used_at).toLocaleDateString(
                              "en-GB",
                            )
                          : "never"}
                      </td>
                      <td className="px-4 py-3 text-right text-xs tabular-nums text-muted-foreground">
                        {new Date(key.created_at).toLocaleDateString("en-GB")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canWrite && !key.revoked_at && (
                          <form action={revokeApiKey}>
                            <input
                              type="hidden"
                              name="org"
                              value={active.organization.id}
                            />
                            <input type="hidden" name="key" value={key.id} />
                            <button
                              type="submit"
                              className="text-xs font-medium text-destructive hover:opacity-80"
                            >
                              Revoke
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {canWrite ? (
          <div className="dash-card p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Create a key
            </h2>
            <form action={createApiKey} className="mt-4 flex flex-col gap-3">
              <input type="hidden" name="org" value={active.organization.id} />
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Name
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="Production worker"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Generate key
              </button>
            </form>
          </div>
        ) : (
          <div className="dash-card p-5 text-xs text-muted-foreground">
            Viewers cannot create or revoke API keys.
          </div>
        )}
      </div>

      {memberships.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => (
            <Link
              key={organization.id}
              href={`/dashboard/api-keys?org=${organization.id}`}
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
