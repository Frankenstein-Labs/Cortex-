import PricingPage from "@/components/pricing";
import { constructMetadata } from "@/lib/utils";
import { Metadata } from "next/types";
import { createClient } from "@/utils/supabase/server";

export const metadata: Metadata = constructMetadata({
  title: "Plans and payment",
  description:
    "Pay for Cortex by card: monthly plan with Cortex Credits, one-off credit top-ups, and the free editor download for Windows, macOS and Linux.",
  canonical: "/pricing",
});

export default async function Pricing() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return <PricingPage user={user} />;
}
