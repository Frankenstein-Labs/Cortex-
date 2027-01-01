import Link from "next/link";
import { Sparkles } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { resolveOrg } from "@/lib/auth/org";
import { MODEL_PROVIDERS } from "@/lib/models";
import { createModelProvider, deleteModelProvider } from "./actions";

export const dynamic = "force-dynamic";

type ModelProviderRow = {
  id: string;
  provider: string;
  label: string;
  default_model: string | null;
  config: { base_url?: string } | null;
  created_at: string;
};

const ERRORS: Record<string, string> = {
  org: "No organization selected.",
  provider: "Pick a supported provider.",
  label: "The label must be between 2 and 60 characters.",
  key: "An API key is required for this provider.",
  create: "The provider could not be saved.",
  delete: "The provider could not be removed.",
  forbidden: "Your role does not allow this action.",
  auth: "Your session expired. Sign in again.",
};

const LABEL_BY_ID: Map<string, string> = new Map(
  MODEL_PROVIDERS.map((provider) => [provider.id, provider.label]),
);

export default async function ModelsPage({
  searchParams,
}: {
  searchParams: {
    org?: string;
    error?: string;
    created?: string;
    deleted?: string;
  };
}) {
  const { state, active, memberships, message, canManage } = await resolveOrg(
    searchParams.org,
  );

  if (state !== "ready" || !active) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader title="Models" className="mb-0" />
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
              ? "Create an organization before adding a model provider."
              : state === "missing"
                ? "Model providers live in the model_providers table from the multi-tenant migration."
                : `Organizations could not be loaded: ${message ?? "unknown error"}.`
          }
          steps={["Open Organizations", "Reload this page"]}
        />
      </div>
    );
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("model_providers")
    .select("id, provider, label, default_model, config, created_at")
    .eq("org_id", active.organization.id)
    .order("created_at", { ascending: false });

  const providers = (data ?? []) as ModelProviderRow[];
  const errorMessage = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Models"
        description={`Model providers ${active.organization.name} can call.`}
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
      {(searchParams.created || searchParams.deleted) && (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-600 dark:text-emerald-400">
          {searchParams.created ? "Provider added." : "Provider removed."}
        </p>
      )}

      {error && (
        <SetupNotice
          title="Providers could not be loaded"
          description={error.message}
          steps={["Reload this page"]}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="dash-card overflow-hidden">
          {providers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Sparkles className="h-6 w-6 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium text-foreground">
                No provider yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Add the provider that serves the models your projects call.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {providers.map((provider) => (
                <li
                  key={provider.id}
                  className="flex items-start justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {provider.label}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {LABEL_BY_ID.get(provider.provider) ?? provider.provider}
                      {provider.default_model
                        ? ` · ${provider.default_model}`
                        : ""}
                    </p>
                    {provider.config?.base_url && (
                      <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                        {provider.config.base_url}
                      </p>
                    )}
                  </div>
                  {canManage && (
                    <form action={deleteModelProvider}>
                      <input
                        type="hidden"
                        name="org"
                        value={active.organization.id}
                      />
                      <input
                        type="hidden"
                        name="provider_id"
                        value={provider.id}
                      />
                      <button
                        type="submit"
                        className="text-xs font-medium text-destructive hover:opacity-80"
                      >
                        Delete
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {canManage ? (
          <div className="dash-card p-5">
            <h2 className="text-sm font-semibold text-foreground">
              New provider
            </h2>
            <form
              action={createModelProvider}
              className="mt-4 flex flex-col gap-3"
            >
              <input type="hidden" name="org" value={active.organization.id} />
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Provider
                <select
                  name="provider"
                  required
                  defaultValue="openai"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                >
                  {MODEL_PROVIDERS.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Label
                <input
                  name="label"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="Production OpenAI"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Default model
                <input
                  name="default_model"
                  placeholder="gpt-4.1-mini"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                API key
                <input
                  name="api_key"
                  type="password"
                  autoComplete="off"
                  placeholder="sk-…"
                  className="h-9 rounded-lg border border-border bg-card px-3 font-mono text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Base URL (optional)
                <input
                  name="base_url"
                  type="url"
                  placeholder="https://api.openai.com/v1"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Add provider
              </button>
            </form>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              The key is stored server-side in a table no client can read, and
              is never sent back to the browser.
            </p>
          </div>
        ) : (
          <div className="dash-card p-5 text-xs text-muted-foreground">
            Only owners and admins can manage model providers.
          </div>
        )}
      </div>

      {memberships.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => (
            <Link
              key={organization.id}
              href={`/dashboard/models?org=${organization.id}`}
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
