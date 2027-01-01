import Link from "next/link";
import { Lock } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import {
  ORG_ROLES,
  ROLE_LABEL,
  resolveOrg,
  type OrgRole,
} from "@/lib/auth/org";

export const dynamic = "force-dynamic";

type Member = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  role: OrgRole;
  joined_at: string;
};

type Capability = {
  label: string;
  detail: string;
  roles: OrgRole[];
};

const CAPABILITIES: Capability[] = [
  {
    label: "Read projects, environments, logs",
    detail: "Every member sees the resources of the organization.",
    roles: ["owner", "admin", "developer", "viewer"],
  },
  {
    label: "Create and delete projects and environments",
    detail: "Needs write access to the runtime.",
    roles: ["owner", "admin", "developer"],
  },
  {
    label: "Create API keys and webhooks",
    detail: "Keys and endpoints call Cortex on the organization's behalf.",
    roles: ["owner", "admin"],
  },
  {
    label: "Invite people",
    detail: "Only up to your own role: an admin cannot invite an owner.",
    roles: ["owner", "admin"],
  },
  {
    label: "Change a member's role",
    detail: "An admin cannot touch an owner, nor grant a role above its own.",
    roles: ["owner", "admin"],
  },
  {
    label: "Remove a member",
    detail: "The last owner can never be removed.",
    roles: ["owner", "admin"],
  },
  {
    label: "Connect GitHub or GitLab",
    detail:
      "Stores a token that can read the repositories of the organization.",
    roles: ["owner", "admin"],
  },
  {
    label: "Rename or delete the organization",
    detail: "Deleting an organization also deletes its projects and sessions.",
    roles: ["owner"],
  },
];

function has(roles: OrgRole[], role: OrgRole) {
  return roles.includes(role);
}

export default async function RolesPage({
  searchParams,
}: {
  searchParams: { org?: string };
}) {
  const { state, active, memberships, message } = await resolveOrg(
    searchParams.org,
  );

  if (state !== "ready" || !active) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader title="Roles & permissions" className="mb-0" />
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
              ? "Create an organization to see its roles."
              : state === "missing"
                ? "Roles live in the org_members table from the multi-tenant migration."
                : `Organizations could not be loaded: ${message ?? "unknown error"}.`
          }
          steps={["Open Organizations", "Reload this page"]}
        />
      </div>
    );
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc("list_org_members", {
    _org: active.organization.id,
  });
  const members = (data ?? []) as Member[];

  const byRole = ORG_ROLES.map((role) => ({
    role,
    members: members.filter((member) => member.role === role),
  })).filter((group) => group.members.length > 0);

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Roles & permissions"
        description={`Who can do what inside ${active.organization.name}.`}
        className="mb-0"
        actions={
          <Link
            href={`/dashboard/organization/members?org=${active.organization.id}`}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-accent"
          >
            Manage members
          </Link>
        }
      />

      {error && (
        <SetupNotice
          title="Members could not be loaded"
          description={error.message}
          steps={["Reload this page"]}
        />
      )}

      <div className="dash-card overflow-hidden">
        <div className="border-b border-border/70 px-4 py-3">
          <h2 className="text-sm font-semibold text-foreground">
            Capabilities
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Enforced in the database by row level security, not only in the
            interface.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-border/70 text-xs text-muted-foreground">
                <th className="px-4 py-2 font-medium">Capability</th>
                {ORG_ROLES.map((role) => (
                  <th
                    key={role}
                    className="whitespace-nowrap px-3 py-2 text-center font-medium"
                  >
                    {ROLE_LABEL[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {CAPABILITIES.map((capability) => (
                <tr key={capability.label}>
                  <td className="px-4 py-3">
                    <p className="text-foreground">{capability.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {capability.detail}
                    </p>
                  </td>
                  {ORG_ROLES.map((role) => (
                    <td key={role} className="px-3 py-3 text-center">
                      {has(capability.roles, role) ? (
                        <span
                          className="text-emerald-600 dark:text-emerald-400"
                          aria-label="allowed"
                        >
                          ✓
                        </span>
                      ) : (
                        <span
                          className="text-muted-foreground/50"
                          aria-label="not allowed"
                        >
                          —
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="dash-card p-5">
        <h2 className="text-sm font-semibold text-foreground">
          People by role
        </h2>
        {byRole.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Lock className="h-6 w-6 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium text-foreground">
              No members yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Invite someone from Team Members.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-4">
            {byRole.map((group) => (
              <li key={group.role}>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {ROLE_LABEL[group.role]} · {group.members.length}
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {group.members.map((member) => (
                    <li
                      key={member.user_id}
                      className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground"
                      title={member.email ?? undefined}
                    >
                      {member.full_name?.trim() ||
                        member.email ||
                        member.user_id}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>

      {memberships.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => (
            <Link
              key={organization.id}
              href={`/dashboard/organization/roles?org=${organization.id}`}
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
