import Link from "next/link";
import { ArrowUpRight, Mail, Users } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { createClient } from "@/utils/supabase/server";
import {
  ORG_ROLES,
  ROLE_LABEL,
  getOrganizations,
  type OrgRole,
} from "@/lib/auth/org";
import { cn } from "@/lib/utils";
import {
  changeMemberRole,
  inviteMember,
  removeMember,
  revokeInvitation,
} from "./actions";

export const dynamic = "force-dynamic";

type Member = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  role: OrgRole;
  joined_at: string;
};

type Invitation = {
  id: string;
  email: string;
  role: OrgRole;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

const ERRORS: Record<string, string> = {
  email: "That email address is not valid.",
  role: "That role is not allowed.",
  duplicate:
    "This person is already a member or already has a pending invitation.",
  forbidden: "Your role does not allow this action.",
  invite: "The invitation could not be created.",
  remove: "That member could not be removed. An organization needs one owner.",
  org: "No organization selected.",
};

function initials(label: string) {
  return label
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function MembersPage({
  searchParams,
}: {
  searchParams: {
    org?: string;
    error?: string;
    invited?: string;
    mail?: string;
    token?: string;
    revoked?: string;
    removed?: string;
    updated?: string;
  };
}) {
  const { state, memberships, message } = await getOrganizations();

  if (state !== "ready") {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader
          title="Team Members"
          description="Who can access this organization and with which role."
          className="mb-0"
        />
        <SetupNotice
          title={
            state === "missing"
              ? "Organizations are not installed"
              : "The database is unreachable"
          }
          description={
            state === "missing"
              ? "Members are stored in org_members, which comes with the multi-tenant migration."
              : `Organizations could not be loaded: ${message ?? "unknown error"}.`
          }
          steps={
            state === "missing"
              ? [
                  "Apply supabase/migrations/20261229000001_organizations_projects.sql",
                  "Reload this page",
                ]
              : ["Check the Supabase project status", "Reload this page"]
          }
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
  const orgId = active.organization.id;
  const canManage = active.role === "owner" || active.role === "admin";
  const isOwner = active.role === "owner";

  const supabase = createClient();
  const [{ data: memberRows, error: membersError }, { data: invitationRows }] =
    await Promise.all([
      supabase.rpc("list_org_members", { _org: orgId }),
      canManage
        ? supabase.rpc("list_org_invitations", { _org: orgId })
        : Promise.resolve({ data: [] as Invitation[], error: null }),
    ]);

  if (membersError) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader title="Team Members" className="mb-0" />
        <SetupNotice
          title="The member directory is not available"
          description={membersError.message}
          steps={["Reload this page", "Check the Supabase project status"]}
        />
      </div>
    );
  }

  const members = (memberRows ?? []) as Member[];
  const invitations = ((invitationRows ?? []) as Invitation[]).filter(
    (invitation) => !invitation.accepted_at && !invitation.revoked_at,
  );
  const ownerCount = members.filter((member) => member.role === "owner").length;
  const error = searchParams.error ? ERRORS[searchParams.error] : null;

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
            Roles &amp; permissions
          </Link>
        }
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      {searchParams.invited && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-600 dark:text-emerald-400">
          <p>
            Invitation created for {searchParams.invited}
            {searchParams.mail === "sent"
              ? " — the email is on its way."
              : " — the email could not be sent (the address may already have an account). Share this link instead:"}
          </p>
          {searchParams.token && (
            <p className="mt-1 break-all font-mono text-xs">
              /invite/{searchParams.token}
            </p>
          )}
        </div>
      )}

      {(searchParams.revoked ||
        searchParams.removed ||
        searchParams.updated) && (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-600 dark:text-emerald-400">
          {searchParams.updated
            ? "Role updated."
            : searchParams.revoked
              ? "Invitation revoked."
              : "Member removed."}
        </p>
      )}

      {memberships.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => {
            const isSelected = organization.id === orgId;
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

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="dash-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 text-right">Joined</th>
                  {canManage && <th className="px-4 py-3" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {members.map((member) => {
                  const label = member.full_name ?? member.email ?? "Member";
                  const isLastOwner =
                    member.role === "owner" && ownerCount === 1;
                  const editable =
                    canManage &&
                    !isLastOwner &&
                    (member.role !== "owner" || isOwner);
                  return (
                    <tr
                      key={member.user_id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 rounded-lg border border-border">
                            <AvatarFallback className="rounded-lg bg-muted text-xs font-semibold text-foreground">
                              {initials(label)}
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
                        {editable ? (
                          <form action={changeMemberRole}>
                            <input type="hidden" name="org" value={orgId} />
                            <input
                              type="hidden"
                              name="member"
                              value={member.user_id}
                            />
                            <select
                              name="role"
                              defaultValue={member.role}
                              className="h-8 rounded-md border border-border bg-card px-2 text-xs text-foreground"
                            >
                              {ORG_ROLES.filter(
                                (role) => role !== "owner" || isOwner,
                              ).map((role) => (
                                <option key={role} value={role}>
                                  {ROLE_LABEL[role]}
                                </option>
                              ))}
                            </select>
                            <button
                              type="submit"
                              className="ml-1.5 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            >
                              Save
                            </button>
                          </form>
                        ) : (
                          <span className="inline-flex rounded-md border border-border bg-muted/60 px-2 py-0.5 text-xs font-medium text-foreground">
                            {ROLE_LABEL[member.role]}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-xs tabular-nums text-muted-foreground">
                        {formatDate(member.joined_at)}
                      </td>
                      {canManage && (
                        <td className="px-4 py-3 text-right">
                          {editable && (
                            <form action={removeMember}>
                              <input type="hidden" name="org" value={orgId} />
                              <input
                                type="hidden"
                                name="member"
                                value={member.user_id}
                              />
                              <button
                                type="submit"
                                className="text-xs font-medium text-destructive transition-opacity hover:opacity-80"
                              >
                                Remove
                              </button>
                            </form>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {canManage ? (
          <div className="flex flex-col gap-5">
            <div className="dash-card p-5">
              <h2 className="text-sm font-semibold text-foreground">
                Invite a teammate
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                They receive an email with a link that joins this organization.
              </p>
              <form action={inviteMember} className="mt-4 flex flex-col gap-3">
                <input type="hidden" name="org" value={orgId} />
                <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                  Email
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="teammate@company.com"
                    className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                  Role
                  <select
                    name="role"
                    defaultValue="developer"
                    className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                  >
                    {ORG_ROLES.filter(
                      (role) => role !== "owner" || isOwner,
                    ).map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABEL[role]}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Mail className="h-4 w-4" />
                  Send invitation
                </button>
              </form>
            </div>

            <div className="dash-card p-5">
              <h2 className="text-sm font-semibold text-foreground">
                Pending invitations
              </h2>
              {invitations.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  No invitation is waiting for an answer.
                </p>
              ) : (
                <ul className="mt-3 flex flex-col divide-y divide-border/70">
                  {invitations.map((invitation) => (
                    <li
                      key={invitation.id}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-foreground">
                          {invitation.email}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {ROLE_LABEL[invitation.role]} · expires{" "}
                          {formatDate(invitation.expires_at)}
                        </p>
                      </div>
                      <form action={revokeInvitation}>
                        <input type="hidden" name="org" value={orgId} />
                        <input
                          type="hidden"
                          name="invitation"
                          value={invitation.id}
                        />
                        <button
                          type="submit"
                          className="text-xs font-medium text-destructive transition-opacity hover:opacity-80"
                        >
                          Revoke
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <div className="dash-card p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Your role: {ROLE_LABEL[active.role]}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Only owners and admins can invite people, change roles or remove
              members. Ask an owner of {active.organization.name} if you need a
              change.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
