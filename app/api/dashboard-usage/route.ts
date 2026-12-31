import { NextRequest, NextResponse } from "next/server";
import { User } from "@supabase/supabase-js";
import { withAuth } from "@/utils/withAuth";
import { readBearerToken } from "@/utils/cors";

// The desktop editor has no cookies: the session token is the bearer token it
// sends, so the upstream usage call must forward that exact token.
const getDashboardUsage = async (request: NextRequest & { user: User }) => {
  try {
    const token = readBearerToken(request.headers.get("authorization"));
    if (!token) {
      return NextResponse.json(
        { error: "Missing bearer token" },
        { status: 401 },
      );
    }

    if (!process.env.PEARAI_SERVER_URL) {
      return NextResponse.json(
        {
          error: "Usage service is not configured",
          detail: "PEARAI_SERVER_URL is missing from this environment",
        },
        { status: 503 },
      );
    }

    const res = await fetch(`${process.env.PEARAI_SERVER_URL}/get-usage`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      if (res.status === 401) {
        return NextResponse.json(
          { error: "Unauthorized. Please log in again." },
          { status: 401 },
        );
      }
      const errorBody = await res.json();
      throw new Error(
        `HTTP error! status: ${res.status}. Error: ${errorBody?.error}`,
      );
    }

    const data = await res.json();
    return NextResponse.json({
      percent_credit_used: data.percent_credit_used,
      remaining_topup_credits: data.remaining_topup_credits,
      pay_as_you_go_credits: data.pay_as_you_go_credits,
      ttl: data?.ttl,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Error getting requests usage" },
      { status: 500 },
    );
  }
};

export const GET = withAuth(getDashboardUsage);
