import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { User } from "@supabase/supabase-js";
import { withAuth } from "@/utils/withAuth";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { CREDIT_PACKS } from "@/lib/billing-catalog";

export const runtime = "nodejs";

function siteUrl(request: NextRequest) {
  return (
    request.headers.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "https://cortexai.cc.cd"
  );
}

async function createTopUpSession(request: NextRequest & { user: User }) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      {
        error: "Payments are not configured",
        detail: "STRIPE_SECRET_KEY is missing from this environment",
      },
      { status: 503 },
    );
  }

  let amount: unknown;
  try {
    ({ amount } = await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // "custom" has no price of its own in the UI: without a credit count there is
  // nothing to grant, so it is refused instead of charging an empty purchase.
  if (amount === "custom") {
    return NextResponse.json(
      {
        error: "A custom top-up needs a credit amount",
        detail: 'Send { amount: "custom", credits: <number> } to use it',
      },
      { status: 400 },
    );
  }

  const pack = CREDIT_PACKS[Number(amount)];
  if (!pack) {
    return NextResponse.json({ error: "Unknown credit pack" }, { status: 400 });
  }

  const configured = process.env[pack.priceIdEnv];
  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = configured
    ? { price: configured, quantity: 1 }
    : {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: pack.unitAmount,
          product_data: { name: pack.name },
        },
      };

  try {
    const origin = siteUrl(request);
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: [lineItem],
      client_reference_id: request.user.id,
      customer_email: request.user.email ?? undefined,
      // The webhook credits this many credits to metadata.user_id on
      // checkout.session.completed.
      metadata: { user_id: request.user.id, credits: String(pack.credits) },
      allow_promotion_codes: true,
      success_url: `${origin}/dashboard/billing?topup=success`,
      cancel_url: `${origin}/topup?topup=cancelled`,
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Stripe did not return a checkout URL" },
        { status: 502 },
      );
    }
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("top-up session failed", error);
    return NextResponse.json(
      {
        error: "Could not start the top-up",
        detail: error instanceof Error ? error.message : "unknown error",
      },
      { status: 502 },
    );
  }
}

export const POST = withAuth(createTopUpSession);
