import { NextRequest, NextResponse } from "next/server";
import { User } from "@supabase/supabase-js";
import { withAuth } from "@/utils/withAuth";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { createAdminClient } from "@/utils/supabase/admin";

export const runtime = "nodejs";

/**
 * Switches the plan in place. Stripe prorates the difference on the next
 * invoice, so a monthly subscriber moving to annual is only charged the
 * remainder of the current period.
 */
async function upgradeSubscription(request: NextRequest & { user: User }) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      {
        error: "Payments are not configured",
        detail: "STRIPE_SECRET_KEY is missing from this environment",
      },
      { status: 503 },
    );
  }

  let subscriptionId: unknown;
  let priceId: unknown;
  let annualPriceId: unknown;
  try {
    ({ subscriptionId, priceId, annualPriceId } = await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    typeof subscriptionId !== "string" ||
    !subscriptionId.startsWith("sub_")
  ) {
    return NextResponse.json(
      { error: "Invalid subscription id" },
      { status: 400 },
    );
  }
  // The dashboard hook sends `annualPriceId`; both names are accepted.
  if (priceId === undefined) priceId = annualPriceId;
  if (typeof priceId !== "string" || !priceId.startsWith("price_")) {
    return NextResponse.json({ error: "Invalid price id" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: owned } = await admin
    .from("subscriptions")
    .select("subscription_id")
    .eq("user_id", request.user.id)
    .eq("subscription_id", subscriptionId)
    .maybeSingle();

  if (!owned) {
    return NextResponse.json(
      { error: "This subscription does not belong to you" },
      { status: 403 },
    );
  }

  try {
    const stripe = getStripe();
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const item = subscription.items.data[0];
    if (!item) {
      return NextResponse.json(
        { error: "The subscription has no line item" },
        { status: 409 },
      );
    }

    const updated = await stripe.subscriptions.update(subscriptionId, {
      items: [{ id: item.id, price: priceId }],
      proration_behavior: "create_prorations",
      cancel_at_period_end: false,
    });

    return NextResponse.json({
      data: {
        status: "success",
        subscription_id: updated.id,
        price_id: updated.items.data[0]?.price?.id ?? priceId,
        current_period_end: updated.current_period_end,
      },
    });
  } catch (error) {
    console.error("upgrade subscription failed", error);
    return NextResponse.json(
      {
        error: "Could not change the plan",
        detail: error instanceof Error ? error.message : "unknown error",
      },
      { status: 502 },
    );
  }
}

export const POST = withAuth(upgradeSubscription);
