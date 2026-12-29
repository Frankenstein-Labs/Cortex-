"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { isMissingSchema } from "@/lib/auth/org";

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

export async function createOrganization(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();

  if (name.length < 2 || name.length > 80) {
    redirect("/dashboard/organizations?error=name");
  }
  if (!SLUG_PATTERN.test(slug)) {
    redirect("/dashboard/organizations?error=slug");
  }

  const supabase = createClient();
  const { error } = await supabase.rpc("create_organization", {
    _name: name,
    _slug: slug,
  });

  if (error) {
    if (isMissingSchema(error)) {
      redirect("/dashboard/organizations?error=migration");
    }
    if (error.code === "23505") {
      redirect("/dashboard/organizations?error=slug-taken");
    }
    redirect("/dashboard/organizations?error=failed");
  }

  revalidatePath("/dashboard/organizations");
  redirect("/dashboard/organizations?created=1");
}
