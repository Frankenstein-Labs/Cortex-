import { createAdminClient } from "@/utils/supabase/admin";
import { deliverWebhook } from "@/lib/webhooks";

/**
 * Posts an event to every enabled endpoint of the organization that subscribes
 * to it. Never throws: a failing receiver must not break the action that
 * triggered the event.
 */
export async function dispatchEvent(
  orgId: string,
  event: string,
  payload: Record<string, unknown>,
) {
  try {
    const admin = createAdminClient();
    const { data: hooks } = await admin
      .from("webhooks")
      .select("id, url")
      .eq("org_id", orgId)
      .eq("enabled", true)
      .contains("events", [event]);

    if (!hooks || hooks.length === 0) return;

    const { data: secrets } = await admin
      .from("org_secrets")
      .select("ref_id, value")
      .eq("kind", "webhook")
      .in(
        "ref_id",
        hooks.map((hook) => hook.id),
      );

    const secretByHook = new Map(
      (secrets ?? []).map((secret) => [secret.ref_id, secret.value]),
    );

    await Promise.all(
      hooks.map(async (hook) => {
        const secret = secretByHook.get(hook.id);
        if (!secret) return;

        const result = await deliverWebhook(hook.url, secret, event, payload);

        await admin.from("webhook_deliveries").insert({
          webhook_id: hook.id,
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
          .eq("id", hook.id);
      }),
    );
  } catch {
    // Webhooks are best effort; the caller already committed its change.
  }
}
