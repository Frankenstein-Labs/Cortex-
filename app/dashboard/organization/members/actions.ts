"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import { dispatchEvent } from "@/lib/webhook-dispatch";
import { ORG_ROLES, type OrgRole } from "@/lib/auth/org";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MEMBERS_PATH = "/dashboard/organization/members";

function back(org: string, query: string): never {
  const params = new URLSearchParams(query);
  if (org) params.set("org", org);
  redirect(`${MEMBERS_PATH}?${params.toString()}`);
}

function errorCode(code: string | undefined, fallback: string) {
  if (code === "23505") return "duplicate";
  if (code === "42501") return "forbidden";
  if (code === "22023") return "invalid";
  return fallback;
}

export async function inviteMember(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const role = String(formData.get("role") ?? "developer") as OrgRole;

  if (!org) back("", "error=org");
  if (!EMAIL_PATTERN.test(email)) back(org, "error=email");
  if (!ORG_ROLES.includes(role)) back(org, "error=role");

  const supabase = createClient();
  const { data, error } = await supabase.rpc("create_org_invitation", {
    _org: org,
    _email: email,
    _role: role,
  });

  if (error) back(org, `error=${errorCode(error.code, "invite")}`);

  const token = (data as { token?: string } | null)?.token;
  let mailed = false;

  await dispatchEvent(org, "invitation.created", { email, role });

  // A real email goes out through Supabase Auth. It fails when the address
  // already has an account, in which case the inviter copies the link instead.
  if (token) {
    try {
      const admin = createAdminClient();
      const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cortexai.cc.cd";
      const { error: mailError } = await admin.auth.admin.inviteUserByEmail(
        email,
        { redirectTo: `${site}/auth/callback?next=/invite/${token}` },
      );
      mailed = !mailError;
      if (mailError) {
        console.warn("invitation email not sent:", mailError.message);
      }
    } catch (mailFailure) {
      console.warn("invitation email failed:", (mailFailure as Error).message);
    }
  }

  revalidatePath(MEMBERS_PATH);
  back(
    org,
    `invited=${encodeURIComponent(email)}${mailed ? "&mail=sent" : "&mail=manual"}${
      token ? `&token=${token}` : ""
    }`,
  );
}

export async function revokeInvitation(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const id = String(formData.get("invitation") ?? "");
  if (!org || !id) back(org, "error=invite");

  const supabase = createClient();
  const { error } = await supabase.rpc("revoke_org_invitation", { _id: id });
  if (error) back(org, `error=${errorCode(error.code, "invite")}`);

  revalidatePath(MEMBERS_PATH);
  back(org, "revoked=1");
}

export async function changeMemberRole(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const user = String(formData.get("member") ?? "");
  const role = String(formData.get("role") ?? "") as OrgRole;
  if (!org || !user || !ORG_ROLES.includes(role)) back(org, "error=role");

  const supabase = createClient();
  const { error } = await supabase.rpc("update_org_member_role", {
    _org: org,
    _user: user,
    _role: role,
  });
  if (error) back(org, `error=${errorCode(error.code, "role")}`);

  revalidatePath(MEMBERS_PATH);
  back(org, "updated=1");
}

export async function removeMember(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const user = String(formData.get("member") ?? "");
  if (!org || !user) back(org, "error=member");

  const supabase = createClient();
  const { error } = await supabase.rpc("remove_org_member", {
    _org: org,
    _user: user,
  });
  if (error) back(org, `error=${errorCode(error.code, "remove")}`);

  revalidatePath(MEMBERS_PATH);
  back(org, "removed=1");
}
