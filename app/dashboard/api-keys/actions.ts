"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { dispatchEvent } from "@/lib/webhook-dispatch";

const PATH = "/dashboard/api-keys";

function back(org: string, query: string): never {
  const params = new URLSearchParams(query);
  if (org) params.set("org", org);
  redirect(`${PATH}?${params.toString()}`);
}

export async function createApiKey(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const name = String(formData.get("name") ?? "").trim();

  if (!org) back(org, "error=org");
  if (name.length < 2 || name.length > 60) back(org, "error=name");

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) back(org, "error=auth");

  const raw = `cortex_${randomBytes(24).toString("hex")}`;
  const { error } = await supabase.from("api_keys").insert({
    org_id: org,
    created_by: user.id,
    name,
    key_hash: createHash("sha256").update(raw).digest("hex"),
    scopes: ["chat"],
  });

  if (error) {
    back(org, `error=${error.code === "42501" ? "forbidden" : "create"}`);
  }

  await dispatchEvent(org, "api_key.created", { name, scopes: ["chat"] });

  revalidatePath(PATH);
  back(org, `created=${encodeURIComponent(name)}&key=${raw}`);
}

export async function revokeApiKey(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const id = String(formData.get("key") ?? "");
  if (!org || !id) back(org, "error=org");

  const supabase = createClient();
  const { error } = await supabase
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    back(org, `error=${error.code === "42501" ? "forbidden" : "revoke"}`);
  }

  revalidatePath(PATH);
  back(org, "revoked=1");
}
