import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createHash, createHmac } from "crypto";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/utils/supabase/admin";

export const runtime = "nodejs";

type Admin = ReturnType<typeof createAdminClient>;

async function upsertSubscription(admin: Admin, sub: Stripe.Subscription) {
  const userId = sub.metadata?.user_id;
  if (!userId) return;

  const item = sub.items.data[0];
  const row = {
    user_id: userId,
    subscription_id: sub.id,
    stripe_customer_id:
      typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    price_id: item?.price?.id ?? null,
    pricing_tier: item?.price?.nickname ?? null,
    status: sub.status,
    current_period_start: new Date(
      sub.current_period_start * 1000,
    ).toISOString(),
    current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
    cancel_at_period_end: sub.cancel_at_period_end,
    canceled_at: sub.canceled_at
      ? new Date(sub.canceled_at * 1000).toISOString()
      : null,
  };

  await admin
    .from("subscriptions")
    .upsert(row, { onConflict: "subscription_id" });

  await grantPlanAllowance(admin, sub, userId);
}

/**
 * Credits granted per period. The Stripe price wins when it carries a
 * `credits` metadata value; otherwise the price in USD is the allowance
 * (1 credit = 1 USD, as the top-up page sells them).
 */
function planCredits(sub: Stripe.Subscription): number {
  const price = sub.items.data[0]?.price;
  const fromMetadata = Number(price?.metadata?.credits);
  if (Number.isFinite(fromMetadata) && fromMetadata > 0) return fromMetadata;
  return price?.unit_amount ? Math.round(price.unit_amount / 100) : 0;
}

async function grantPlanAllowance(
  admin: Admin,
  sub: Stripe.Subscription,
  userId: string,
) {
  if (sub.status !== "active" && sub.status !== "trialing") return;

  const credits = planCredits(sub);
  if (credits <= 0) return;

  const periodStart = new Date(sub.current_period_start * 1000).toISOString();
  const periodEnd = new Date(sub.current_period_end * 1000).toISOString();

  const { data: existing } = await admin
    .from("usage")
    .select("id, credits_limit")
    .eq("user_id", userId)
    .eq("period_start", periodStart);

  if (!existing || existing.length === 0) {
    await admin.from("usage").insert({
      user_id: userId,
      period_start: periodStart,
      period_end: periodEnd,
      credits_used: 0,
      credits_limit: credits,
    });
    return;
  }

  // Renewals move period_end forward; a paid allowance is never lowered here.
  if (!existing[0].credits_limit) {
    await admin
      .from("usage")
      .update({ credits_limit: credits, period_end: periodEnd })
      .eq("id", existing[0].id);
  }
}

async function recordDiagnostic(
  request: NextRequest,
  body: string,
  signature: string | null,
  secret: string | undefined,
) {
  try {
    const admin = createAdminClient();
    const parts = Object.fromEntries(
      (signature ?? "").split(",").map((part) => part.split("=")),
    );
    const timestamp = parts.t ?? "";
    const received = parts.v1 ?? "";
    const expected = secret
      ? createHmac("sha256", secret)
          .update(`${timestamp}.${body}`)
          .digest("hex")
      : "";
    const bodyHash = createHash("sha256")
      .update(body)
      .digest("hex")
      .slice(0, 12);
    const secretHash = secret
      ? createHash("sha256").update(secret).digest("hex").slice(0, 12)
      : "unset";

    await admin.from("stripe_events").insert({
      id: `diag_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: [
        `len=${body.length}`,
        `body=${bodyHash}`,
        `secretfp=${secretHash}`,
        `v1=${received.slice(0, 16)}`,
        `exp=${expected.slice(0, 16)}`,
        `match=${received === expected}`,
        `head=${JSON.stringify(body.slice(0, 30))}`,
        `ua=${(request.headers.get("user-agent") ?? "").slice(0, 16)}`,
      ].join(" "),
    });
  } catch {
    /* diagnostics must never break the handler */
  }
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const body = await request.text();

  await recordDiagnostic(request, body, signature, secret);

  if (!signature || !secret) {
    return NextResponse.json(
      { error: "Missing Stripe signature or webhook secret" },
      { status: 400 },
    );
  }

  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (error) {
    console.error("stripe signature verification failed", error);
    try {
      const msg = String((error as Error)?.message ?? error).slice(0, 160);
      const parts = Object.fromEntries(
        (signature ?? "").split(",").map((part) => part.split("=")),
      );
      await createAdminClient()
        .from("stripe_events")
        .insert({
          id: `sigfail_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          type: `t=${parts.t ?? ""} now=${Math.floor(Date.now() / 1000)} msg=${msg}`,
        });
    } catch {
      /* ignore */
    }
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: seen } = await admin
    .from("stripe_events")
    .select("id")
    .eq("id", event.id)
    .maybeSingle();
  if (seen) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription" && session.subscription) {
          const subId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;
          const sub = await stripe.subscriptions.retrieve(subId);
          if (!sub.metadata?.user_id && session.client_reference_id) {
            sub.metadata = {
              ...sub.metadata,
              user_id: session.client_reference_id,
            };
          }
          await upsertSubscription(admin, sub);
        } else if (session.mode === "payment") {
          const credits = parseInt(session.metadata?.credits || "0", 10);
          const userId =
            session.metadata?.user_id || session.client_reference_id;
          if (userId && credits > 0) {
            await admin.from("credit_ledger").upsert(
              {
                user_id: userId,
                kind: "topup",
                credits,
                amount_cents: session.amount_total,
                currency: session.currency,
                stripe_session_id: session.id,
                stripe_payment_intent:
                  typeof session.payment_intent === "string"
                    ? session.payment_intent
                    : (session.payment_intent?.id ?? null),
                status: "succeeded",
              },
              { onConflict: "stripe_session_id" },
            );
          }
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await upsertSubscription(
          admin,
          event.data.object as Stripe.Subscription,
        );
        break;
      }
      default:
        break;
    }

    await admin
      .from("stripe_events")
      .insert({ id: event.id, type: event.type });
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("stripe webhook handler error", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 },
    );
  }
}
