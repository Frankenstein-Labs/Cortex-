import { Metadata } from "next/types";
import { redirect } from "next/navigation";
import BillingView from "@/components/dashboard/billing-view";
import { getUserAndSubscription } from "@/lib/data-fetching";
import { constructMetadata } from "@/lib/utils";

export const metadata: Metadata = constructMetadata({
  title: "Billing",
  noindex: true,
  description: "Manage your Cortex plan, payment and usage limits.",
  canonical: "/dashboard/billing",
});

export default async function BillingPage() {
  const {
    user,
    subscription,
    redirect: redirectTo,
    openAppQueryParams,
  } = await getUserAndSubscription();

  if (redirectTo || !user) {
    return redirect(redirectTo ?? "/signin");
  }

  return (
    <BillingView
      subscription={subscription}
      openAppQueryParams={openAppQueryParams}
      user={user}
    />
  );
}
