"use client";

import { User } from "@supabase/supabase-js";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useCallback, useRef } from "react";
import { Subscription } from "@/types/subscription";
import { toast } from "sonner";
import ProfileCard from "@/components/dashboard/profile-card";
import SubscriptionCard from "@/components/dashboard/subscription-card";
import FreeTrialCard from "@/components/dashboard/freetrial-card";
import { isAllowedUrl } from "@/lib/utils";
import { UnsafeUrlError } from "@/types/url";

type DashboardPageProps = {
  subscription: Subscription | null;
  openAppQueryParams: string | URLSearchParams;
  user: User;
  accessToken: string;
};

export type UsageType = {
  percent_credit_used: number | null;
  remaining_topup_credits: number | null;
  pay_as_you_go_credits: number | null;
  ttl: number | null;
};

export default function DashboardPage({
  subscription,
  openAppQueryParams,
  user,
  accessToken,
}: DashboardPageProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const handledCallbackRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [usage, setUsage] = useState<UsageType>({
    percent_credit_used: null,
    remaining_topup_credits: null,
    pay_as_you_go_credits: null,
    ttl: -4,
  });

  const handleCallbackForApp = useCallback(async () => {
    const callback = searchParams?.get("callback");
    if (!callback || handledCallbackRef.current) return;
    handledCallbackRef.current = true;

    try {
      // searchParams.get() already decodes the query value once.
      const callbackUrl = new URL(callback);

      if (!isAllowedUrl(callbackUrl)) {
        throw new UnsafeUrlError(callback);
      }

      const newSearchParams = new URLSearchParams(callbackUrl.search);
      const openAppParams =
        typeof openAppQueryParams === "string"
          ? new URLSearchParams(openAppQueryParams)
          : openAppQueryParams;

      openAppParams.forEach((value, key) => {
        newSearchParams.append(key, value);
      });

      callbackUrl.search = newSearchParams.toString();
      const openAppUrl = callbackUrl.toString();

      // Double-check the final URL
      const finalUrl = new URL(openAppUrl);
      if (!isAllowedUrl(finalUrl)) {
        throw new UnsafeUrlError(openAppUrl);
      }

      if (finalUrl.origin === window.location.origin) {
        router.push(`${finalUrl.pathname}${finalUrl.search}${finalUrl.hash}`);
      } else {
        window.location.href = openAppUrl;
      }
    } catch (error) {
      if (error instanceof UnsafeUrlError) {
        console.error(error.message);
        toast.error(
          "Unsafe link detected. Navigation blocked for your security.",
        );
      } else {
        console.error("Error in handleCallbackForApp:", error);
        toast.error(
          "An error occurred while processing the link. Please try again.",
        );
      }
    }
  }, [router, searchParams, openAppQueryParams]);

  const getUserRequestsUsage = useCallback(async () => {
    try {
      const response = await fetch("/api/dashboard-usage", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch requests usage.");
      }
      const usageData: UsageType = await response.json();
      setUsage(usageData);
    } catch (error) {
      console.error("Error fetching requests usage:", error);
      toast.error("Failed to fetch usage data. Please try again later.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const runEffects = async () => {
      try {
        await handleCallbackForApp();
        await getUserRequestsUsage();
      } catch (error) {
        console.error("Error in effect:", error);
        toast.error(
          "An unexpected error occurred. Please try refreshing the page.",
        );
      }
    };

    runEffects();
  }, [handleCallbackForApp, getUserRequestsUsage]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[26px] font-semibold tracking-tight text-ink">
          Your Profile
        </h1>
        <p className="mt-1 text-[14px] text-ink-secondary">
          Manage your account, billing and preferences.
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div id="usage" className="scroll-mt-24">
          <ProfileCard user={user} />
        </div>
        <div id="billing" className="scroll-mt-24">
          {subscription ? (
            <SubscriptionCard
              subscription={subscription}
              usage={usage}
              openAppQueryParams={openAppQueryParams}
              user={user}
              loading={loading}
            />
          ) : (
            <FreeTrialCard
              loading={loading}
              usage={usage}
              openAppQueryParams={openAppQueryParams}
            />
          )}
        </div>
      </div>
    </div>
  );
}
