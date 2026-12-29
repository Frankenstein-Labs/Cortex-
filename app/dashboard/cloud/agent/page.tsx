import { Metadata } from "next/types";
import PageHeader from "@/components/dashboard/page-header";
import { constructMetadata } from "@/lib/utils";

export const metadata: Metadata = constructMetadata({
  title: "Cloud agent",
  noindex: true,
  description: "Start a Cortex cloud agent session.",
  canonical: "/dashboard/cloud/agent",
});

export default function CloudAgentPage() {
  return (
    <>
      <PageHeader
        title="Cloud agent"
        description="Run a Cortex agent on a remote workspace."
      />
      <div className="rounded-xl border border-border bg-surface p-6">
        <p className="text-[14px] font-medium text-ink">Not connected yet</p>
        <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-ink-secondary">
          The cloud runtime needs a provisioner before sessions can start. Once
          it is configured, this page launches a session with the same prompt
          box as the desktop app.
        </p>
      </div>
    </>
  );
}
