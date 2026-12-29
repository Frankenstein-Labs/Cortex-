"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { isMissingSchema } from "@/lib/auth/org";

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/;
const WRITE_ROLES = ["owner", "admin", "developer"];

export async function createProject(formData: FormData) {
  const orgId = String(formData.get("orgId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const provider = String(formData.get("provider") ?? "").trim();
  const repoOwner = String(formData.get("repoOwner") ?? "").trim();
  const repoName = String(formData.get("repoName") ?? "").trim();
  const branch = String(formData.get("branch") ?? "").trim() || "main";

  const fail = (code: string) => redirect(`/dashboard/projects?error=${code}`);

  if (!orgId) fail("org");
  if (name.length < 2 || name.length > 80) fail("name");
  if (!SLUG_PATTERN.test(slug)) fail("slug");
  if (provider && provider !== "github" && provider !== "gitlab") fail("repo");
  if (provider && (!repoOwner || !repoName)) fail("repo");

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin?next=/dashboard/projects");

  // RLS already restricts the insert, but the role check keeps viewers from
  // receiving a raw policy violation.
  const { data: membership, error: membershipError } = await supabase
    .from("org_members")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membershipError) {
    if (isMissingSchema(membershipError)) fail("migration");
    fail("failed");
  }
  if (!membership || !WRITE_ROLES.includes(membership.role)) fail("role");

  const { error } = await supabase.from("projects").insert({
    org_id: orgId,
    name,
    slug,
    repo_provider: provider || null,
    repo_owner: provider ? repoOwner : null,
    repo_name: provider ? repoName : null,
    repo_default_branch: provider ? branch : null,
    created_by: user.id,
  });

  if (error) {
    if (isMissingSchema(error)) fail("migration");
    if (error.code === "23505") fail("slug-taken");
    fail("failed");
  }

  revalidatePath("/dashboard/projects");
  redirect("/dashboard/projects?created=1");
}
