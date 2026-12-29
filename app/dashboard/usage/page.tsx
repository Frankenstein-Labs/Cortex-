import { Metadata } from "next/types";
import UsageView from "@/components/dashboard/usage-view";
import { constructMetadata } from "@/lib/utils";

export const metadata: Metadata = constructMetadata({
  title: "Usage",
  noindex: true,
  description: "Credits consumed by your Cortex sessions.",
  canonical: "/dashboard/usage",
});

export default function UsagePage() {
  return <UsageView />;
}
