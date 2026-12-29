import Link from "next/link";
import { ArrowUpRight, FolderKanban, Github, Gitlab } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import SubmitButton from "@/components/dashboard/submit-button";
import { createClient } from "@/utils/supabase/server";
import { getOrganizations, isMissingSchema } from "@/lib/auth/org";
import { createProject } from "./actions";

export const dynamic = "force-dynamic";

type Project = {
  id: string;
  org_id: string;
  name: string;
  slug: string;
  repo_provider: string | null;
  repo_owner: string | null;
  repo_name: string | null;
  repo_default_branch: string | null;
  created_at: string;
};

const ERRORS: Record<string, string> = {
  org: "Choose an organization.",
  name: "The project name must be between 2 and 80 characters.",
  slug: "The slug must be lowercase letters, digits and dashes.",
  repo: "A repository needs a provider, an owner and a name.",
  role: "Your role in this organization does not allow creating projects.",
  "slug-taken": "A project with this slug already exists in this organization.",
  migration: "The multi-tenant tables are not installed on this database yet.",
  failed: "The project could not be created. Try again.",
};

const WRITE_ROLES = ["owner", "admin", "developer"];

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: { error?: string; created?: string };
}) {
  const supabase = createClient();
  const {
    state: orgState,
    memberships,
    message: orgMessage,
  } = await getOrganizations();

  const { data, error } = await supabase
    .from("projects")
    .select(
      "id, org_id, name, slug, repo_provider, repo_owner, repo_name, repo_default_branch, created_at",
    )
    .order("created_at", { ascending: false });

  const schemaMissing =
    orgState === "missing" || (error ? isMissingSchema(error) : false);
  const unavailable = orgState === "unavailable" || (error && !schemaMissing);
  const projects = (data ?? []) as Project[];
  const orgById = new Map(
    memberships.map(({ organization }) => [organization.id, organization]),
  );
  const writableOrgs = memberships.filter(({ role }) =>
    WRITE_ROLES.includes(role),
  );
  const errorMessage = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <div>
      <PageHeader
        title="Projects"
        description="One workspace per repository, with its own environment and agent sessions."
      />

      {errorMessage && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-400/30 bg-rose-400/[0.08] px-3.5 py-2.5 text-[12.5px] text-rose-300"
        >
          {errorMessage}
        </p>
      )}
      {searchParams.created === "1" && (
        <p className="border-brand/30 mb-4 rounded-lg border bg-brand-soft px-3.5 py-2.5 text-[12.5px] text-brand">
          Project created.
        </p>
      )}

      {schemaMissing ? (
        <SetupNotice
          title="Projects table not installed"
          description="Projects live in the multi-tenant migration and are scoped to an organization."
          steps={[
            "Apply supabase/migrations/20261229000001_organizations_projects.sql",
            "Create an organization on /dashboard/organizations",
            "Reload this page",
          ]}
        />
      ) : unavailable ? (
        <SetupNotice
          title="The database is unreachable"
          description={`Projects could not be loaded: ${orgMessage ?? error?.message ?? "unknown error"}.`}
          steps={["Check the Supabase project status", "Reload this page"]}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section>
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Your projects
            </h2>
            {projects.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-border bg-surface-subtle p-8 text-center">
                <FolderKanban className="mx-auto h-5 w-5 text-ink-tertiary" />
                <p className="mt-3 text-[13.5px] font-medium text-ink">
                  No project yet
                </p>
                <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-ink-secondary">
                  {writableOrgs.length === 0
                    ? "You need the developer role in an organization to create a project."
                    : "Create one with the form on the right. Agent sessions and executions attach to it."}
                </p>
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {projects.map((project) => {
                  const RepoIcon =
                    project.repo_provider === "gitlab" ? Gitlab : Github;
                  return (
                    <li
                      key={project.id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-strong">
                        <FolderKanban className="h-4 w-4 text-ink-secondary" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium text-ink">
                          {project.name}
                        </p>
                        <p className="truncate text-[11.5px] text-ink-muted">
                          {orgById.get(project.org_id)?.name ?? "Organization"}
                          {project.repo_owner && project.repo_name ? (
                            <span className="inline-flex items-center gap-1">
                              {" · "}
                              <RepoIcon className="h-3 w-3" />
                              {project.repo_owner}/{project.repo_name}
                              {project.repo_default_branch
                                ? `@${project.repo_default_branch}`
                                : ""}
                            </span>
                          ) : (
                            " · no repository attached"
                          )}
                        </p>
                      </div>
                      <Link
                        href={`/dashboard/projects/${project.id}/code`}
                        className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand transition-colors hover:text-brand-hover"
                      >
                        Open
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="h-fit rounded-xl border border-border bg-surface-subtle p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              New project
            </h2>
            {writableOrgs.length === 0 ? (
              <p className="mt-3 text-[12.5px] leading-relaxed text-ink-secondary">
                You are not allowed to create projects yet. Ask an owner or an
                admin of your organization for the developer role.
              </p>
            ) : (
              <form action={createProject} className="mt-4 space-y-3">
                <label className="block">
                  <span className="text-[12.5px] font-medium text-ink-secondary">
                    Organization
                  </span>
                  <select
                    name="orgId"
                    required
                    defaultValue={writableOrgs[0].organization.id}
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2 text-[13px] text-ink focus:border-brand focus:outline-none"
                  >
                    {writableOrgs.map(({ organization }) => (
                      <option key={organization.id} value={organization.id}>
                        {organization.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[12.5px] font-medium text-ink-secondary">
                    Name
                  </span>
                  <input
                    name="name"
                    required
                    minLength={2}
                    maxLength={80}
                    placeholder="Cortex API"
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-ink placeholder:text-ink-tertiary focus:border-brand focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[12.5px] font-medium text-ink-secondary">
                    Slug
                  </span>
                  <input
                    name="slug"
                    required
                    pattern="[a-z0-9][a-z0-9\-]{0,38}[a-z0-9]"
                    placeholder="cortex-api"
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 font-mono text-[12.5px] text-ink placeholder:text-ink-tertiary focus:border-brand focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[12.5px] font-medium text-ink-secondary">
                    Repository provider
                  </span>
                  <select
                    name="provider"
                    defaultValue=""
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2 text-[13px] text-ink focus:border-brand focus:outline-none"
                  >
                    <option value="">No repository</option>
                    <option value="github">GitHub</option>
                    <option value="gitlab">GitLab</option>
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-[12.5px] font-medium text-ink-secondary">
                      Owner
                    </span>
                    <input
                      name="repoOwner"
                      placeholder="Frankenstein-Labs"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-ink placeholder:text-ink-tertiary focus:border-brand focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[12.5px] font-medium text-ink-secondary">
                      Repository
                    </span>
                    <input
                      name="repoName"
                      placeholder="cortex-api"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-ink placeholder:text-ink-tertiary focus:border-brand focus:outline-none"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="text-[12.5px] font-medium text-ink-secondary">
                    Default branch
                  </span>
                  <input
                    name="branch"
                    defaultValue="main"
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 font-mono text-[12.5px] text-ink focus:border-brand focus:outline-none"
                  />
                </label>
                <SubmitButton pendingLabel="Creating…">
                  Create project
                </SubmitButton>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
