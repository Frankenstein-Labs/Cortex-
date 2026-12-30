import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { createClient } from "@/utils/supabase/server";
import { ROLE_LABEL, getOrganizations, type OrgRole } from "@/lib/auth/org";
import { cn } from "@/lib/utils";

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
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader
          title="Team Members"
          description="Who can access this organization and with which role."
          className="mb-0"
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
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader title="Team Members" className="mb-0" />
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
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader
          title="Team Members"
          description="Who can access this organization and with which role."
          className="mb-0"
        />
        <div className="dash-card flex flex-col items-center justify-center border-dashed py-14 text-center">
          <Users className="h-6 w-6 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">
            No organization yet
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Create an organization first to manage team members and roles.
          </p>
          <Link
            href="/dashboard/organizations"
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Go to Organizations
            <ArrowUpRight className="h-4 w-4" />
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
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader title="Team Members" className="mb-0" />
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
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Team Members"
        description={`Members and roles inside ${active.organization.name}.`}
        className="mb-0"
        actions={
          <Link
            href="/dashboard/organization/roles"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Roles & permissions
          </Link>
        }
      />

      {memberships.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => {
            const isSelected = organization.id === active.organization.id;
            return (
              <Link
                key={organization.id}
                href={`/dashboard/organization/members?org=${organization.id}`}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {organization.name}
              </Link>
            );
          })}
        </div>
      )}

      <div className="dash-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {members.map((member) => {
                const label = member.full_name ?? member.email ?? "Member";
                const initials = label
                  .split(/\s+/)
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <tr
                    key={member.user_id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 rounded-lg border border-border">
                          <AvatarFallback className="rounded-lg bg-muted text-xs font-semibold text-foreground">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {label}
                          </p>
                          {member.full_name && member.email && (
                            <p className="truncate text-xs text-muted-foreground">
                              {member.email}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-md border border-border bg-muted/60 px-2 py-0.5 text-xs font-medium text-foreground">
                        {ROLE_LABEL[member.role]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums text-muted-foreground">
                      {new Date(member.joined_at).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Email invitations are not enabled yet (requires an email provider and
        invitation table). Members added directly in Supabase appear here
        automatically.
      </p>
    </div>
  );
}
