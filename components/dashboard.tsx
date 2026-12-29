"use client";

import { User } from "@supabase/supabase-js";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { Subscription } from "@/types/subscription";
import { toast } from "sonner";
import ProfileCard from "@/components/dashboard/profile-card";
import SubscriptionCard from "@/components/dashboard/subscription-card";
import FreeTrialCard from "@/components/dashboard/freetrial-card";
import PageHeader from "@/components/dashboard/page-header";
import { useDashboardUsage } from "@/hooks/useDashboardUsage";
import { isAllowedUrl } from "@/lib/utils";
import { UnsafeUrlError } from "@/types/url";

type DashboardPageProps = {
  subscription: Subscription | null;
  openAppQueryParams: string | URLSearchParams;
  user: User;
  accessToken: string;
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
  const { usage, loading } = useDashboardUsage();

  const handleCallbackForApp = useCallback(async () => {
    const callback = searchParams?.get("callback");
    if (!callback || handledCallbackRef.current) return;
    handledCallbackRef.current = true;

    try {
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

  useEffect(() => {
    handleCallbackForApp();
  }, [handleCallbackForApp]);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your account, plan and usage at a glance."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <ProfileCard user={user} />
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
    </>
  );
}
