import { createHmac } from "node:crypto";

export const WEBHOOK_EVENTS = [
  { id: "member.joined", label: "Member joined" },
  { id: "invitation.created", label: "Invitation sent" },
  { id: "project.created", label: "Project created" },
  { id: "api_key.created", label: "API key created" },
] as const;

export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number]["id"];

export type DeliveryResult = {
  ok: boolean;
  statusCode: number | null;
  durationMs: number;
  error: string | null;
};

/**
 * Signs the exact bytes sent, so a receiver can verify the body it received
 * rather than a re-serialised copy. Header: X-Cortex-Signature: sha256=<hex>.
 */
export async function deliverWebhook(
  url: string,
  secret: string,
  event: string,
  payload: unknown,
): Promise<DeliveryResult> {
  const body = JSON.stringify({
    event,
    createdAt: new Date().toISOString(),
    data: payload,
  });
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  const startedAt = Date.now();

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Cortex-Webhooks/1.0",
        "X-Cortex-Event": event,
        "X-Cortex-Signature": `sha256=${signature}`,
      },
      body,
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });
    return {
      ok: response.ok,
      statusCode: response.status,
      durationMs: Date.now() - startedAt,
      error: response.ok ? null : `HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      ok: false,
      statusCode: null,
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : "request failed",
    };
  }
}
