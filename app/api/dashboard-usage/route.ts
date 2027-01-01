import { NextRequest, NextResponse } from "next/server";
import { User } from "@supabase/supabase-js";
import { withAuth } from "@/utils/withAuth";
import { createAdminClient } from "@/utils/supabase/admin";

export const runtime = "nodejs";

type Admin = ReturnType<typeof createAdminClient>;

/** 1 credit is 1 cent: the plan allowance is stored in cents everywhere. */
const CREDIT_TO_USD = 0.01;

function round(value: number) {
  return Math.round(value * 100) / 100;
}

function periodBounds(
  subscription: {
    current_period_start: string | null;
    current_period_end: string | null;
  } | null,
) {
  if (subscription?.current_period_start && subscription.current_period_end) {
    return {
      start: new Date(subscription.current_period_start),
      end: new Date(subscription.current_period_end),
    };
  }
  const now = new Date();
  return {
    start: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)),
    end: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)),
  };
}

async function sumSpend(admin: Admin, userId: string, start: Date, end: Date) {
  const { data, error } = await admin
    .from("ai_usage_events")
    .select("cost_usd")
    .eq("user_id", userId)
    .eq("status", "ok")
    .gte("created_at", start.toISOString())
    .lt("created_at", end.toISOString());
  if (error) return 0;
  return (data ?? []).reduce(
    (total, row) => total + Number(row.cost_usd ?? 0),
    0,
  );
}

/**
 * Usage for the billing cards. Everything comes from our own tables: the plan
 * from `subscriptions`, the allowance from `usage`, purchased credits from
 * `credit_ledger` and real spend from `ai_usage_events`. No external service,
 * so a signed-in user always gets an answer.
 */
const getDashboardUsage = async (request: NextRequest & { user: User }) => {
  const admin = createAdminClient();
  const userId = request.user.id;

  const [{ data: subscription }, { data: allowance }, { data: topups }] =
    await Promise.all([
      admin
        .from("subscriptions")
        .select(
          "pricing_tier, status, current_period_start, current_period_end",
        )
        .eq("user_id", userId)
        .eq("status", "active")
        .order("current_period_end", { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from("usage")
        .select("credits_used, credits_limit, period_start, period_end")
        .eq("user_id", userId)
        .order("period_start", { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from("credit_ledger")
        .select("credits")
        .eq("user_id", userId)
        .eq("kind", "topup")
        .eq("status", "succeeded"),
    ]);

  const { start, end } = periodBounds(subscription);
  const spend = await sumSpend(admin, userId, start, end);

  const allowanceUsd = allowance?.credits_limit
    ? Number(allowance.credits_limit) * CREDIT_TO_USD
    : 0;
  const topupUsd = (topups ?? []).reduce(
    (total, row) => total + Number(row.credits ?? 0) * CREDIT_TO_USD,
    0,
  );
  const overspend = Math.max(0, spend - allowanceUsd);

  return NextResponse.json({
    percent_credit_used:
      allowanceUsd > 0 ? round(Math.min(100, (spend / allowanceUsd) * 100)) : 0,
    remaining_topup_credits: round(Math.max(0, topupUsd - overspend)),
    pay_as_you_go_credits: round(Math.max(0, overspend - topupUsd)),
    ttl: Math.max(0, Math.floor((end.getTime() - Date.now()) / 1000)),
    plan: subscription?.pricing_tier ?? null,
    period_start: start.toISOString(),
    period_end: end.toISOString(),
    spend_usd: round(spend),
    allowance_usd: round(allowanceUsd),
  });
};

export const GET = withAuth(getDashboardUsage);
