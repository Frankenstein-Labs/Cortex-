import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { User } from "@supabase/supabase-js";
import { withAuth } from "@/utils/withAuth";
import { createClient } from "@/utils/supabase/server";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { PLANS, PlanId } from "@/lib/billing-catalog";
import { STRIPE_PRICE_IDS } from "@/utils/constants";

export const runtime = "nodejs";

/** Legacy callers send a price id; map the ones we know back to a plan. */
function resolvePlan(plan: unknown, priceId: unknown): PlanId | null {
  if (plan === "monthly" || plan === "annual") return plan;
  if (priceId === STRIPE_PRICE_IDS.MONTHLY) return "monthly";
  if (priceId === STRIPE_PRICE_IDS.ANNUAL) return "annual";
  return null;
}

function lineItem(
  planId: PlanId,
): Stripe.Checkout.SessionCreateParams.LineItem {
  const plan = PLANS[planId];
  const configured = process.env[plan.priceIdEnv];
  if (configured) return { price: configured, quantity: 1 };
  return {
    quantity: 1,
    price_data: {
      currency: "usd",
      unit_amount: plan.unitAmount,
      recurring: { interval: plan.interval },
      product_data: { name: plan.name },
    },
  };
}

function siteUrl(request: NextRequest) {
  return (
    request.headers.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "https://cortexai.cc.cd"
  );
}

async function createCheckoutSession(request: NextRequest & { user: User }) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      {
        error: "Payments are not configured",
        detail: "STRIPE_SECRET_KEY is missing from this environment",
      },
      { status: 503 },
    );
  }

  const supabase = createClient();
  const { data: existing, error: existingError } = await supabase
    .from("subscriptions")
    .select("status")
    .eq("user_id", request.user.id)
    .eq("status", "active")
    .limit(1);

  if (existingError) {
    return NextResponse.json(
      { error: "Could not check the current subscription" },
      { status: 500 },
    );
  }
  if (existing && existing.length > 0) {
    return NextResponse.json(
      { error: "This account already has an active subscription" },
      { status: 409 },
    );
  }

  let body: { plan?: unknown; priceId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const planId = resolvePlan(body.plan, body.priceId);
  if (!planId) {
    return NextResponse.json({ error: "Unknown plan" }, { status: 400 });
  }

  try {
    const origin = siteUrl(request);
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [lineItem(planId)],
      client_reference_id: request.user.id,
      customer_email: request.user.email ?? undefined,
      metadata: { user_id: request.user.id, plan: planId },
      // The webhook reads the owner from the subscription metadata, so it must
      // be set at creation time: a checkout session can finish without one.
      subscription_data: {
        metadata: { user_id: request.user.id, plan: planId },
      },
      allow_promotion_codes: true,
      success_url: `${origin}/dashboard/billing?checkout=success`,
      cancel_url: `${origin}/pricing?checkout=cancelled`,
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Stripe did not return a checkout URL" },
        { status: 502 },
      );
    }
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("checkout session failed", error);
    return NextResponse.json(
      {
        error: "Could not start the checkout",
        detail: error instanceof Error ? error.message : "unknown error",
      },
      { status: 502 },
    );
  }
}

export const POST = withAuth(createCheckoutSession);
