"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

const PATH = "/dashboard/environments";

function back(org: string, query: string): never {
  const params = new URLSearchParams(query);
  if (org) params.set("org", org);
  redirect(`${PATH}?${params.toString()}`);
}

export async function createEnvironment(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const image = String(formData.get("image") ?? "").trim();
  const setup = String(formData.get("setup_command") ?? "").trim();

  if (!org) back(org, "error=org");
  if (name.length < 2 || name.length > 60) back(org, "error=name");

  const supabase = createClient();
  const { error } = await supabase.from("environments").insert({
    org_id: org,
    name,
    ...(image ? { image } : {}),
    ...(setup ? { setup_command: setup } : {}),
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

  revalidatePath(PATH);
  back(org, "created=1");
}

export async function deleteEnvironment(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const id = String(formData.get("environment") ?? "");
  if (!org || !id) back(org, "error=org");

  const supabase = createClient();
  const { error } = await supabase.from("environments").delete().eq("id", id);
  if (error) {
    back(org, `error=${error.code === "42501" ? "forbidden" : "delete"}`);
  }

  revalidatePath(PATH);
  back(org, "deleted=1");
}
