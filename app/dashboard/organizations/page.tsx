import Link from "next/link";
import { ArrowUpRight, Building2 } from "lucide-react";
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
    <div>
      <PageHeader
        title="Organizations"
        description="The tenant that owns projects, members, keys and billing."
      />

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-400/30 bg-rose-400/[0.08] px-3.5 py-2.5 text-[12.5px] text-rose-300"
        >
          {error}
        </p>
      )}
      {searchParams.created === "1" && (
        <p className="border-brand/30 mb-4 rounded-lg border bg-brand-soft px-3.5 py-2.5 text-[12.5px] text-brand">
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
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section>
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Your organizations
            </h2>
            {memberships.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-border bg-surface-subtle p-8 text-center">
                <Building2 className="mx-auto h-5 w-5 text-ink-tertiary" />
                <p className="mt-3 text-[13.5px] font-medium text-ink">
                  No organization yet
                </p>
                <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-ink-secondary">
                  Create one with the form on the right. It becomes the tenant
                  for every project, key and agent session you add next.
                </p>
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {memberships.map(({ organization, role }) => (
                  <li key={organization.id}>
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-strong">
                        <Building2 className="h-4 w-4 text-ink-secondary" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium text-ink">
                          {organization.name}
                        </p>
                        <p className="truncate font-mono text-[11.5px] text-ink-muted">
                          {organization.slug}
                        </p>
                      </div>
                      <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                        {ROLE_LABEL[role]}
                      </span>
                      <Link
                        href="/dashboard/organization/members"
                        className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand transition-colors hover:text-brand-hover"
                      >
                        Members
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="h-fit rounded-xl border border-border bg-surface-subtle p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              New organization
            </h2>
            <form action={createOrganization} className="mt-4 space-y-3">
              <label className="block">
                <span className="text-[12.5px] font-medium text-ink-secondary">
                  Name
                </span>
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Frankenstein Labs"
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
                  pattern="[a-z0-9][a-z0-9\-]{1,38}[a-z0-9]"
                  placeholder="frankenstein-labs"
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 font-mono text-[12.5px] text-ink placeholder:text-ink-tertiary focus:border-brand focus:outline-none"
                />
                <span className="mt-1 block text-[11.5px] text-ink-muted">
                  Lowercase letters, digits and dashes. Used in URLs.
                </span>
              </label>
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
