import { Metadata } from "next/types";
import { constructMetadata } from "@/lib/utils";

export const metadata: Metadata = constructMetadata({
  title: "Cloud agent",
  noindex: true,
  description: "Run a Cortex agent on a remote workspace.",
  canonical: "/dashboard/cloud/agent",
});

export default function CloudAgentPage() {
  return (
    <iframe
      src="/agent"
      title="Cortex Cloud Agent"
      className="h-[calc(100dvh-3.5rem)] w-full border-0 bg-background"
    />
  );
}
