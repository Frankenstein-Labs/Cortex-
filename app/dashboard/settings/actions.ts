"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export async function updateProfileName(formData: FormData) {
  const fullName = String(formData.get("full_name") ?? "").trim();

  if (fullName.length < 2 || fullName.length > 80) {
    redirect("/dashboard/settings/profile?error=name");
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/signin?next=/dashboard/settings/profile");
  }

  const { error: authError } = await supabase.auth.updateUser({
    data: { full_name: fullName, name: fullName },
  });

  if (authError) {
    redirect("/dashboard/settings/profile?error=failed");
  }

  // Best-effort mirror to profiles table if present in this deployment.
  await supabase
    .from("profiles")
    .update({ full_name: fullName })
    .eq("id", user.id);

  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/settings/profile");
  redirect("/dashboard/settings/profile?saved=1");
}

export async function updateAccountPassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm_password") ?? "");

  if (password.length < 8) {
    redirect("/dashboard/settings/security?error=length");
  }
  if (password !== confirm) {
    redirect("/dashboard/settings/security?error=mismatch");
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/signin?next=/dashboard/settings/security");
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    redirect("/dashboard/settings/security?error=failed");
  }

  redirect("/dashboard/settings/security?saved=1");
}
