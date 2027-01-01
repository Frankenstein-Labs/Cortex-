"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { dispatchEvent } from "@/lib/webhook-dispatch";

const PATH = "/dashboard/projects";
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/;

function back(org: string, query: string): never {
  const params = new URLSearchParams(query);
  if (org) params.set("org", org);
  redirect(`${PATH}?${params.toString()}`);
}

export async function createProject(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const provider = String(formData.get("repo_provider") ?? "");
  const owner = String(formData.get("repo_owner") ?? "").trim();
  const repo = String(formData.get("repo_name") ?? "").trim();
  const branch = String(formData.get("repo_default_branch") ?? "").trim();
  const environment = String(formData.get("environment_id") ?? "");

  if (!org) back(org, "error=org");
  if (name.length < 2 || name.length > 80) back(org, "error=name");
  if (!SLUG_PATTERN.test(slug)) back(org, "error=slug");

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) back(org, "error=auth");

  const { error } = await supabase.from("projects").insert({
    org_id: org,
    name,
    slug,
    created_by: user.id,
    ...(provider === "github" || provider === "gitlab"
      ? { repo_provider: provider }
      : {}),
    ...(owner ? { repo_owner: owner } : {}),
    ...(repo ? { repo_name: repo } : {}),
    ...(branch ? { repo_default_branch: branch } : {}),
    ...(environment ? { environment_id: environment } : {}),
  });

  if (error) {
    const code =
      error.code === "23505"
        ? "duplicate"
        : error.code === "42501"
          ? "forbidden"
          : "create";
    back(org, `error=${code}`);
  }

  await dispatchEvent(org, "project.created", {
    name,
    slug,
    repository: owner && repo ? `${owner}/${repo}` : null,
  });

  revalidatePath(PATH);
  back(org, "created=1");
}

export async function deleteProject(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const id = String(formData.get("project") ?? "");
  if (!org || !id) back(org, "error=org");

  const supabase = createClient();
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) {
    back(org, `error=${error.code === "42501" ? "forbidden" : "delete"}`);
  }

  revalidatePath(PATH);
  back(org, "deleted=1");
}
