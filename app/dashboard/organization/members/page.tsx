import Link from "next/link";
import { Users } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { ROLE_LABEL, getOrganizations, type OrgRole } from "@/lib/auth/org";

export const dynamic = "force-dynamic";

type Member = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  role: OrgRole;
  joined_at: string;
};

export default async function MembersPage({
  searchParams,
}: {
  searchParams: { org?: string };
}) {
  const { state, memberships, message } = await getOrganizations();

  if (state === "missing") {
    return (
      <div>
        <PageHeader
          title="Team Members"
          description="Who can access this organization and with which role."
        />
        <SetupNotice
          title="Organizations are not installed"
          description="Members are stored in org_members, which comes with the multi-tenant migration."
          steps={[
            "Apply supabase/migrations/20261229000001_organizations_projects.sql",
            "Apply supabase/migrations/20261229000002_org_member_directory.sql",
            "Reload this page",
          ]}
        />
      </div>
    );
  }

  if (state === "unavailable") {
    return (
      <div>
        <PageHeader title="Team Members" />
        <SetupNotice
          title="The database is unreachable"
          description={`Organizations could not be loaded: ${message ?? "unknown error"}.`}
          steps={["Check the Supabase project status", "Reload this page"]}
        />
      </div>
    );
  }

  if (memberships.length === 0) {
    return (
      <div>
        <PageHeader
          title="Team Members"
          description="Who can access this organization and with which role."
        />
        <div className="rounded-xl border border-dashed border-border bg-surface-subtle p-8 text-center">
          <Users className="mx-auto h-5 w-5 text-ink-tertiary" />
          <p className="mt-3 text-[13.5px] font-medium text-ink">
            No organization yet
          </p>
          <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-ink-secondary">
            Create an organization first, on the Organizations page.
          </p>
          <Link
            href="/dashboard/organizations"
            className="mt-3 inline-block text-[12.5px] font-medium text-brand hover:text-brand-hover"
          >
            Go to Organizations
          </Link>
        </div>
      </div>
    );
  }

  const active =
    memberships.find((m) => m.organization.id === searchParams.org) ??
    memberships[0];

  const supabase = createClient();
  const { data, error } = await supabase.rpc("list_org_members", {
    _org: active.organization.id,
  });

  if (error) {
    return (
      <div>
        <PageHeader title="Team Members" />
        <SetupNotice
          title="The member directory is not available"
          description={error.message}
          steps={[
            "Apply supabase/migrations/20261229000002_org_member_directory.sql",
            "Reload this page",
          ]}
        />
      </div>
    );
  }

  const members = (data ?? []) as Member[];

  return (
    <div>
      <PageHeader
        title="Team Members"
        description={`Who can access ${active.organization.name}.`}
      />

      {memberships.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => (
            <Link
              key={organization.id}
              href={`/dashboard/organization/members?org=${organization.id}`}
              className={`rounded-lg border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                organization.id === active.organization.id
                  ? "border-brand/40 bg-brand-soft text-brand"
                  : "border-border bg-surface-subtle text-ink-secondary hover:bg-surface-hover"
              }`}
            >
              {organization.name}
            </Link>
          ))}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[560px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-surface-subtle text-[11px] uppercase tracking-[0.06em] text-ink-muted">
              <th className="px-4 py-2.5 font-medium">Member</th>
              <th className="px-4 py-2.5 font-medium">Role</th>
              <th className="px-4 py-2.5 font-medium">Joined</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr
                key={member.user_id}
                className="border-b border-border/60 last:border-0"
              >
                <td className="px-4 py-3">
                  <p className="text-[13px] font-medium text-ink">
                    {member.full_name ?? member.email ?? "Member"}
                  </p>
                  {member.full_name && member.email && (
                    <p className="text-[11.5px] text-ink-muted">
                      {member.email}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-[12.5px] text-ink-secondary">
                  {ROLE_LABEL[member.role]}
                </td>
                <td className="px-4 py-3 text-[12.5px] text-ink-muted">
                  {new Date(member.joined_at).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-ink-muted">
        Invitations are not implemented yet: they need an email provider and an
        invitation table. Until then, members are added directly in the
        database, and no invite button is shown.
      </p>
    </div>
  );
}
