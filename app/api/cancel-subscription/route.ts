import { NextRequest, NextResponse } from "next/server";
import { User } from "@supabase/supabase-js";
import { withAuth } from "@/utils/withAuth";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { createAdminClient } from "@/utils/supabase/admin";

export const runtime = "nodejs";

/**
 * Cancels at the end of the paid period. The webhook then flips the row to
 * `canceled` when Stripe reports the subscription as deleted.
 */
async function cancelSubscription(request: NextRequest & { user: User }) {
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
  try {
    ({ subscriptionId } = await request.json());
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
    const subscription = await getStripe().subscriptions.update(
      subscriptionId,
      {
        cancel_at_period_end: true,
      },
    );

    return NextResponse.json({
      data: {
        status: "success",
        cancel_at_period_end: subscription.cancel_at_period_end,
        current_period_end: subscription.current_period_end,
      },
    });
  } catch (error) {
    console.error("cancel subscription failed", error);
    return NextResponse.json(
      {
        error: "Could not cancel the subscription",
        detail: error instanceof Error ? error.message : "unknown error",
      },
      { status: 502 },
    );
  }
}

export const POST = withAuth(cancelSubscription);
