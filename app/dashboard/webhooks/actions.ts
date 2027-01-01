"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import { WEBHOOK_EVENTS, deliverWebhook } from "@/lib/webhooks";

const PATH = "/dashboard/webhooks";
const KNOWN_EVENTS: Set<string> = new Set(
  WEBHOOK_EVENTS.map((event) => event.id),
);

function back(org: string, query: string): never {
  const params = new URLSearchParams(query);
  if (org) params.set("org", org);
  redirect(`${PATH}?${params.toString()}`);
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

async function signDelivery(
  webhookId: string,
  orgId: string,
  event: string,
  payload: unknown,
) {
  const admin = createAdminClient();
  const { data: secret } = await admin
    .from("org_secrets")
    .select("value")
    .eq("kind", "webhook")
    .eq("ref_id", webhookId)
    .maybeSingle();
  const { data: webhook } = await admin
    .from("webhooks")
    .select("url")
    .eq("id", webhookId)
    .maybeSingle();
  if (!secret || !webhook) return;

  const result = await deliverWebhook(
    webhook.url,
    secret.value,
    event,
    payload,
  );

  await admin.from("webhook_deliveries").insert({
    webhook_id: webhookId,
    org_id: orgId,
    event,
    status_code: result.statusCode,
    ok: result.ok,
    duration_ms: result.durationMs,
    error: result.error,
  });
  await admin
    .from("webhooks")
    .update({
      last_delivery_at: new Date().toISOString(),
      last_status: result.statusCode,
      last_error: result.error,
    })
    .eq("id", webhookId);
}

export async function createWebhook(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const url = String(formData.get("url") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const events = formData
    .getAll("events")
    .map((value) => String(value))
    .filter((value) => KNOWN_EVENTS.has(value));

  if (!org) back(org, "error=org");
  if (!isHttpUrl(url)) back(org, "error=url");
  if (events.length === 0) back(org, "error=events");

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) back(org, "error=auth");

  const { data: created, error } = await supabase
    .from("webhooks")
    .insert({
      org_id: org,
      url,
      description: description || null,
      events,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    back(org, `error=${error?.code === "42501" ? "forbidden" : "create"}`);
  }

  const secret = `whsec_${randomBytes(24).toString("hex")}`;
  const admin = createAdminClient();
  const { error: secretError } = await admin.from("org_secrets").insert({
    org_id: org,
    kind: "webhook",
    ref_id: created.id,
    value: secret,
  });
  if (secretError) {
    await supabase.from("webhooks").delete().eq("id", created.id);
    back(org, "error=create");
  }

  await supabase.rpc("record_audit", {
    _org: org,
    _action: "webhook.created",
    _target: url,
  });

  revalidatePath(PATH);
  back(org, `created=${created.id}&secret=${secret}`);
}

export async function toggleWebhook(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const id = String(formData.get("webhook") ?? "");
  const enabled = String(formData.get("enabled") ?? "") === "true";
  if (!org || !id) back(org, "error=org");

  const supabase = createClient();
  const { error } = await supabase
    .from("webhooks")
    .update({ enabled })
    .eq("id", id);

  if (error) {
    back(org, `error=${error.code === "42501" ? "forbidden" : "update"}`);
  }

  revalidatePath(PATH);
  back(org, enabled ? "enabled=1" : "disabled=1");
}

export async function deleteWebhook(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const id = String(formData.get("webhook") ?? "");
  if (!org || !id) back(org, "error=org");

  const supabase = createClient();
  const { error } = await supabase.from("webhooks").delete().eq("id", id);
  if (error) {
    back(org, `error=${error.code === "42501" ? "forbidden" : "delete"}`);
  }

  // The secret is keyed by webhook id and is not covered by the cascade.
  await createAdminClient()
    .from("org_secrets")
    .delete()
    .eq("kind", "webhook")
    .eq("ref_id", id);

  revalidatePath(PATH);
  back(org, "deleted=1");
}

export async function sendTestWebhook(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const id = String(formData.get("webhook") ?? "");
  if (!org || !id) back(org, "error=org");

  await signDelivery(id, org, "webhook.test", {
    message: "This is a test event sent from the Cortex dashboard.",
  });

  revalidatePath(PATH);
  back(org, "tested=1");
}
