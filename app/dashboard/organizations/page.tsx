import Link from "next/link";
import { ArrowUpRight, Building2, Plus, Users } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import SubmitButton from "@/components/dashboard/submit-button";
import { createOrganization } from "./actions";
import { ROLE_LABEL, getOrganizations } from "@/lib/auth/org";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  name: "The name must be between 2 and 80 characters.",
  slug: "The slug must be 3 to 40 characters: lowercase letters, digits and dashes.",
  "slug-taken": "This slug is already taken by another organization.",
  migration:
    "The multi-tenant tables are not installed on this database yet. Apply the migration first.",
  failed: "The organization could not be created. Try again.",
};

export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: { error?: string; created?: string };
}) {
  const { state, memberships, message } = await getOrganizations();
  const error = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Organizations"
        description="Manage the workspaces that own projects, team members, API keys, and billing."
        className="mb-0"
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {searchParams.created === "1" && (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-500">
          Organization created. You are its owner.
        </p>
      )}

      {state === "unavailable" ? (
        <SetupNotice
          title="The database is unreachable"
          description={`Organizations could not be loaded: ${message ?? "unknown error"}.`}
          steps={[
            "Check that the Supabase project is running and NEXT_PUBLIC_SUPABASE_URL is correct",
            "Reload this page once the database answers",
          ]}
        />
      ) : state === "missing" ? (
        <SetupNotice
          title="Multi-tenant schema not installed"
          description="This page reads organizations and memberships, which do not exist on the database yet."
          steps={[
            "Apply supabase/migrations/20261229000001_organizations_projects.sql",
            "Run: supabase db push (or paste the file in the SQL editor)",
            "Reload this page — creation is enabled as soon as the tables exist",
          ]}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              Your organizations ({memberships.length})
            </h2>
            {memberships.length === 0 ? (
              <div className="dash-card flex flex-col items-center justify-center border-dashed py-14 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted/50">
                  <Building2 className="h-5 w-5 text-muted-foreground" />
                </span>
                <p className="mt-3 text-sm font-medium text-foreground">
                  No organization yet
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                  Create your first workspace with the form on the right. It
                  scopes projects, team roles, API keys, and request logs.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {memberships.map(({ organization, role }) => (
                  <div
                    key={organization.id}
                    className="dash-card flex flex-col justify-between gap-4 p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold uppercase text-primary-foreground">
                          {organization.name.slice(0, 2)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {organization.name}
                          </p>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {organization.slug}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                        {ROLE_LABEL[role]}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-border pt-3">
                      <Link
                        href={`/dashboard/organization/members?org=${organization.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <Users className="h-3.5 w-3.5" />
                        Team members
                      </Link>
                      <Link
                        href={`/dashboard/organization/members?org=${organization.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:underline"
                      >
                        Open
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="dash-card h-fit p-5">
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-foreground">
                Create organization
              </h2>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Add a new workspace for your team or product.
            </p>
            <form action={createOrganization} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="org-name"
                  className="text-sm font-medium text-foreground"
                >
                  Name
                </label>
                <input
                  id="org-name"
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Frankenstein Labs"
                  className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="org-slug"
                  className="text-sm font-medium text-foreground"
                >
                  Slug
                </label>
                <input
                  id="org-slug"
                  name="slug"
                  required
                  pattern="[a-z0-9][a-z0-9\-]{1,38}[a-z0-9]"
                  placeholder="frankenstein-labs"
                  className="flex h-9 w-full rounded-lg border border-input bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <p className="text-[11.5px] text-muted-foreground">
                  Lowercase letters, digits, and dashes. Used in URLs.
                </p>
              </div>
              <SubmitButton pendingLabel="Creating…">
                Create organization
              </SubmitButton>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
