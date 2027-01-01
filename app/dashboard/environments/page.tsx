import Link from "next/link";
import { Boxes } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { resolveOrg } from "@/lib/auth/org";
import { createEnvironment, deleteEnvironment } from "./actions";

export const dynamic = "force-dynamic";

type Environment = {
  id: string;
  name: string;
  image: string;
  setup_command: string | null;
  created_at: string;
};

const ERRORS: Record<string, string> = {
  name: "The name must be between 2 and 60 characters.",
  duplicate: "An environment with this name already exists.",
  forbidden: "Your role does not allow this action.",
  create: "The environment could not be created.",
  delete: "The environment could not be deleted.",
  org: "No organization selected.",
};

export default async function EnvironmentsPage({
  searchParams,
}: {
  searchParams: {
    org?: string;
    error?: string;
    created?: string;
    deleted?: string;
  };
}) {
  const { state, active, memberships, message, canWrite } = await resolveOrg(
    searchParams.org,
  );

  if (state !== "ready" || !active) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader title="Environments" className="mb-0" />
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
              ? "Create an organization before defining environments."
              : state === "missing"
                ? "Environments live in the environments table from the multi-tenant migration."
                : `Organizations could not be loaded: ${message ?? "unknown error"}.`
          }
          steps={["Open Organizations", "Reload this page"]}
        />
      </div>
    );
  }

  const supabase = createClient();
  // variables holds secrets and is deliberately never selected here.
  const { data, error } = await supabase
    .from("environments")
    .select("id, name, image, setup_command, created_at")
    .eq("org_id", active.organization.id)
    .order("created_at", { ascending: false });

  const environments = (data ?? []) as Environment[];
  const errorMessage = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Environments"
        description={`Runtime images and setup commands for ${active.organization.name}.`}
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
          {searchParams.created
            ? "Environment created."
            : "Environment deleted."}
        </p>
      )}

      {error && (
        <SetupNotice
          title="Environments could not be loaded"
          description={error.message}
          steps={["Reload this page"]}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="dash-card overflow-hidden">
          {environments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Boxes className="h-6 w-6 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium text-foreground">
                No environment yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                An environment pins the runtime image and setup command used by
                projects.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {environments.map((environment) => (
                <li
                  key={environment.id}
                  className="flex items-start justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {environment.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {environment.image}
                    </p>
                    {environment.setup_command && (
                      <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                        {environment.setup_command}
                      </p>
                    )}
                  </div>
                  {canWrite && (
                    <form action={deleteEnvironment}>
                      <input
                        type="hidden"
                        name="org"
                        value={active.organization.id}
                      />
                      <input
                        type="hidden"
                        name="environment"
                        value={environment.id}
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

        {canWrite ? (
          <div className="dash-card p-5">
            <h2 className="text-sm font-semibold text-foreground">
              New environment
            </h2>
            <form
              action={createEnvironment}
              className="mt-4 flex flex-col gap-3"
            >
              <input type="hidden" name="org" value={active.organization.id} />
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Name
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="Node 22"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Image
                <input
                  name="image"
                  placeholder="docker.all-hands.dev/all-hands-ai/runtime:latest"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Setup command
                <input
                  name="setup_command"
                  placeholder="npm ci"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Create environment
              </button>
            </form>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Secrets are stored server-side and are never sent to the browser.
            </p>
          </div>
        ) : (
          <div className="dash-card p-5 text-xs text-muted-foreground">
            Viewers cannot create or delete environments.
          </div>
        )}
      </div>

      {memberships.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => (
            <Link
              key={organization.id}
              href={`/dashboard/environments?org=${organization.id}`}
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
