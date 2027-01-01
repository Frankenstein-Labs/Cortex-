"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { dispatchEvent } from "@/lib/webhook-dispatch";

export async function acceptInvitation(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!token) redirect("/dashboard");

  const supabase = createClient();
  const { data, error } = await supabase.rpc("accept_org_invitation", {
    _token: token,
  });

  if (error) {
    const reason =
      error.code === "42501"
        ? "email"
        : /expired/.test(error.message)
          ? "expired"
          : /revoked/.test(error.message)
            ? "revoked"
            : /already used/.test(error.message)
              ? "used"
              : "invalid";
    redirect(`/invite/${token}?error=${reason}`);
  }

  const orgId = (data as { org_id?: string } | null)?.org_id;
  if (orgId) {
    await dispatchEvent(orgId, "member.joined", { via: "invitation" });
  }
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/organization/members");
  redirect(
    orgId ? `/dashboard/organization/members?org=${orgId}` : "/dashboard",
  );
}
