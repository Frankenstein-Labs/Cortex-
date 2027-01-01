import Link from "next/link";
import { FolderGit2 } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { resolveOrg } from "@/lib/auth/org";
import { createProject, deleteProject } from "./actions";

export const dynamic = "force-dynamic";

type Project = {
  id: string;
  name: string;
  slug: string;
  repo_provider: string | null;
  repo_owner: string | null;
  repo_name: string | null;
  repo_default_branch: string | null;
  created_at: string;
};

type EnvironmentOption = { id: string; name: string };

const ERRORS: Record<string, string> = {
  name: "The name must be between 2 and 80 characters.",
  slug: "The slug must be lowercase letters, digits and dashes.",
  duplicate: "This slug is already used in the organization.",
  forbidden: "Your role does not allow this action.",
  auth: "Your session expired. Sign in again.",
  create: "The project could not be created.",
  delete: "The project could not be deleted.",
  org: "No organization selected.",
};

export default async function ProjectsPage({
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
        <PageHeader title="Projects" className="mb-0" />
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
              ? "Create an organization before adding projects."
              : state === "missing"
                ? "Projects live in the projects table from the multi-tenant migration."
                : `Organizations could not be loaded: ${message ?? "unknown error"}.`
          }
          steps={["Open Organizations", "Reload this page"]}
        />
      </div>
    );
  }

  const supabase = createClient();
  const [{ data: projectRows, error }, { data: environmentRows }] =
    await Promise.all([
      supabase
        .from("projects")
        .select(
          "id, name, slug, repo_provider, repo_owner, repo_name, repo_default_branch, created_at",
        )
        .eq("org_id", active.organization.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("environments")
        .select("id, name")
        .eq("org_id", active.organization.id)
        .order("name", { ascending: true }),
    ]);

  const projects = (projectRows ?? []) as Project[];
  const environments = (environmentRows ?? []) as EnvironmentOption[];
  const errorMessage = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Projects"
        description={`Repositories and environments owned by ${active.organization.name}.`}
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
          {searchParams.created ? "Project created." : "Project deleted."}
        </p>
      )}

      {error && (
        <SetupNotice
          title="Projects could not be loaded"
          description={error.message}
          steps={["Reload this page"]}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="dash-card overflow-hidden">
          {projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <FolderGit2 className="h-6 w-6 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium text-foreground">
                No project yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                A project links a repository to an environment so agent sessions
                know where to work.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {projects.map((project) => (
                <li
                  key={project.id}
                  className="flex items-start justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {project.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {project.repo_owner && project.repo_name
                        ? `${project.repo_provider ?? "repo"}: ${project.repo_owner}/${project.repo_name} (${project.repo_default_branch ?? "main"})`
                        : `slug: ${project.slug}`}
                    </p>
                  </div>
                  {canWrite && (
                    <form action={deleteProject}>
                      <input
                        type="hidden"
                        name="org"
                        value={active.organization.id}
                      />
                      <input type="hidden" name="project" value={project.id} />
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
              New project
            </h2>
            <form action={createProject} className="mt-4 flex flex-col gap-3">
              <input type="hidden" name="org" value={active.organization.id} />
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Name
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Website"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Slug
                <input
                  name="slug"
                  required
                  pattern="[a-z0-9][a-z0-9-]{0,38}[a-z0-9]"
                  placeholder="website"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Repository provider
                <select
                  name="repo_provider"
                  defaultValue=""
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                >
                  <option value="">None</option>
                  <option value="github">GitHub</option>
                  <option value="gitlab">GitLab</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                  Owner
                  <input
                    name="repo_owner"
                    placeholder="Frankenstein-Labs"
                    className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                  Repository
                  <input
                    name="repo_name"
                    placeholder="Cortex-"
                    className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Default branch
                <input
                  name="repo_default_branch"
                  placeholder="main"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Environment
                <select
                  name="environment_id"
                  defaultValue=""
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                >
                  <option value="">None</option>
                  {environments.map((environment) => (
                    <option key={environment.id} value={environment.id}>
                      {environment.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Create project
              </button>
            </form>
          </div>
        ) : (
          <div className="dash-card p-5 text-xs text-muted-foreground">
            Viewers cannot create or delete projects.
          </div>
        )}
      </div>

      {memberships.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => (
            <Link
              key={organization.id}
              href={`/dashboard/projects?org=${organization.id}`}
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
