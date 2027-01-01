"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import { MODEL_PROVIDER_IDS } from "@/lib/models";

const PATH = "/dashboard/models";

function back(org: string, query: string): never {
  const params = new URLSearchParams(query);
  if (org) params.set("org", org);
  redirect(`${PATH}?${params.toString()}`);
}

export async function createModelProvider(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const provider = String(formData.get("provider") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  const model = String(formData.get("default_model") ?? "").trim();
  const apiKey = String(formData.get("api_key") ?? "").trim();
  const baseUrl = String(formData.get("base_url") ?? "").trim();

  if (!org) back(org, "error=org");
  if (!MODEL_PROVIDER_IDS.has(provider)) back(org, "error=provider");
  if (label.length < 2 || label.length > 60) back(org, "error=label");
  if (provider !== "ollama" && apiKey.length < 8) back(org, "error=key");

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) back(org, "error=auth");

  const { data: created, error } = await supabase
    .from("model_providers")
    .insert({
      org_id: org,
      provider,
      label,
      default_model: model || null,
      config: baseUrl ? { base_url: baseUrl } : {},
    })
    .select("id")
    .single();

  if (error || !created) {
    back(org, `error=${error?.code === "42501" ? "forbidden" : "create"}`);
  }

  if (apiKey) {
    const admin = createAdminClient();
    const { error: secretError } = await admin.from("org_secrets").insert({
      org_id: org,
      kind: "model_provider",
      ref_id: created.id,
      value: apiKey,
    });
    if (secretError) {
      await supabase.from("model_providers").delete().eq("id", created.id);
      back(org, "error=create");
    }
  }

  await supabase.rpc("record_audit", {
    _org: org,
    _action: "model_provider.created",
    _target: label,
  });

  revalidatePath(PATH);
  back(org, "created=1");
}

export async function deleteModelProvider(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const id = String(formData.get("provider_id") ?? "");
  if (!org || !id) back(org, "error=org");

  const supabase = createClient();
  const { error } = await supabase
    .from("model_providers")
    .delete()
    .eq("id", id);
  if (error) {
    back(org, `error=${error.code === "42501" ? "forbidden" : "delete"}`);
  }

  await createAdminClient()
    .from("org_secrets")
    .delete()
    .eq("kind", "model_provider")
    .eq("ref_id", id);

  revalidatePath(PATH);
  back(org, "deleted=1");
}
