import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, FileCode2, FolderTree } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { isMissingSchema } from "@/lib/auth/org";
import RepositoryBrowser from "@/components/dashboard/repository-browser";

export const dynamic = "force-dynamic";

type Project = {
  id: string;
  name: string;
  repo_provider: string | null;
  repo_owner: string | null;
  repo_name: string | null;
  repo_default_branch: string | null;
};

const MAX_RENDERED_ENTRIES = 400;

export default async function RepositoryPage({
  params,
  searchParams,
}: {
  params: { projectId: string };
  searchParams: { path?: string; ref?: string };
}) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(
      "id, name, repo_provider, repo_owner, repo_name, repo_default_branch",
    )
    .eq("id", params.projectId)
    .maybeSingle();

  if (error && isMissingSchema(error)) {
    return (
      <div>
        <PageHeader title="Repository" />
        <SetupNotice
          title="Projects table not installed"
          description="Apply the multi-tenant migration to open this project."
          steps={[
            "Apply supabase/migrations/20261229000001_organizations_projects.sql",
          ]}
        />
      </div>
    );
  }

  const project = data as Project | null;
  if (!project) notFound();

  if (!project.repo_owner || !project.repo_name) {
    return (
      <div>
        <PageHeader
          title="Repository"
          description="Browse the repository attached to this project."
        />
        <SetupNotice
          title="No repository attached"
          description="This project has no repository yet. Create the project with a repository, or attach one later."
          steps={[
            "Go to Projects and create a project with a GitHub repository",
            "Reload this page",
          ]}
        />
      </div>
    );
  }

  if (project.repo_provider !== "github") {
    return (
      <div>
        <PageHeader
          title="Repository"
          description={`${project.repo_owner}/${project.repo_name}`}
        />
        <SetupNotice
          title="Only GitHub repositories are readable today"
          description="The GitLab reader needs a GitLab OAuth application, which is not configured. Nothing is faked for GitLab repositories."
          steps={[
            "Register a GitLab OAuth application for Cortex",
            "Attach the project to that connection",
          ]}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Repository"
        description="Read live from GitHub, server-side."
      />
      <RepositoryBrowser
        projectId={project.id}
        owner={project.repo_owner}
        repo={project.repo_name}
        defaultBranch={project.repo_default_branch}
        selectedPath={searchParams.path}
        requestedRef={searchParams.ref}
      />
    </div>
  );
}
