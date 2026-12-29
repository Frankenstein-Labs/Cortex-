import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  Code,
  Files,
  FolderTree,
  Globe,
  Terminal,
} from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { isMissingSchema } from "@/lib/auth/org";

export const dynamic = "force-dynamic";

const WORKSPACES = [
  {
    href: "code",
    label: "Repository",
    description: "Browse the files of the attached repository.",
    icon: FolderTree,
  },
  {
    href: "studio",
    label: "Code Studio",
    description: "Edit the working copy inside the sandbox.",
    icon: Code,
  },
  {
    href: "terminal",
    label: "Terminal",
    description: "A shell in the project sandbox.",
    icon: Terminal,
  },
  {
    href: "files",
    label: "Files",
    description: "Upload, download and preview files.",
    icon: Files,
  },
  {
    href: "browser",
    label: "Browser",
    description: "Open the app the agent is running.",
    icon: Globe,
  },
];

type Project = {
  id: string;
  name: string;
  slug: string;
  org_id: string;
  repo_provider: string | null;
  repo_owner: string | null;
  repo_name: string | null;
  repo_default_branch: string | null;
  created_at: string;
};

export default async function ProjectPage({
  params,
}: {
  params: { projectId: string };
}) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(
      "id, name, slug, org_id, repo_provider, repo_owner, repo_name, repo_default_branch, created_at",
    )
    .eq("id", params.projectId)
    .maybeSingle();

  if (error && isMissingSchema(error)) {
    return (
      <div>
        <PageHeader title="Project" />
        <SetupNotice
          title="Projects table not installed"
          description="Apply the multi-tenant migration to open projects."
          steps={[
            "Apply supabase/migrations/20261229000001_organizations_projects.sql",
            "Reload this page",
          ]}
        />
      </div>
    );
  }

  const project = data as Project | null;
  if (!project) notFound();

  const { data: organization } = await supabase
    .from("organizations")
    .select("name, slug")
    .eq("id", project.org_id)
    .maybeSingle();

  return (
    <div>
      <PageHeader
        title={project.name}
        description={
          organization ? `${organization.name} · ${project.slug}` : project.slug
        }
      />

      <section className="mb-6 rounded-xl border border-border bg-surface-subtle p-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
          Repository
        </h2>
        {project.repo_owner && project.repo_name ? (
          <dl className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-[11.5px] text-ink-muted">Provider</dt>
              <dd className="mt-0.5 text-[13px] capitalize text-ink">
                {project.repo_provider ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11.5px] text-ink-muted">Repository</dt>
              <dd className="mt-0.5 font-mono text-[12.5px] text-ink">
                {project.repo_owner}/{project.repo_name}
              </dd>
            </div>
            <div>
              <dt className="text-[11.5px] text-ink-muted">Default branch</dt>
              <dd className="mt-0.5 font-mono text-[12.5px] text-ink">
                {project.repo_default_branch ?? "main"}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-secondary">
            No repository is attached to this project. Attaching one requires a
            GitHub App or a GitLab OAuth connection, which is not configured yet
            — the workspace pages below stay read-only placeholders until then.
          </p>
        )}
      </section>

      <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
        Workspace
      </h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {WORKSPACES.map((workspace) => {
          const Icon = workspace.icon;
          return (
            <li key={workspace.href}>
              <Link
                href={`/dashboard/projects/${project.id}/${workspace.href}`}
                className="hover:border-border-strong flex h-full items-start gap-3 rounded-xl border border-border bg-surface-subtle p-4 transition-colors hover:bg-surface-hover"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-strong">
                  <Icon className="h-4 w-4 text-ink-secondary" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-[13px] font-medium text-ink">
                    {workspace.label}
                    <ArrowUpRight className="h-3 w-3 text-ink-tertiary" />
                  </span>
                  <span className="mt-0.5 block text-[11.5px] leading-relaxed text-ink-muted">
                    {workspace.description}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
