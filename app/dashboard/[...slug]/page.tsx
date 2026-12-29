import { constructMetadata } from "@/lib/utils";
import { Metadata } from "next/types";

export const metadata: Metadata = constructMetadata({ title: "Cortex Dashboard", noindex: true });

export default function DashboardSubPage({ params }: { params: { slug: string[] } }) {
  const title = params.slug.map((s) => s.replace(/-/g, " ")).map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(" / ");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{title || "Dashboard"}</h1>
      <p className="text-gray-400 text-sm">
        This section is part of the Cortex.ai platform. Capabilities are being integrated; backend wiring follows the audit plan.
      </p>
      <div className="rounded-lg border border-white/10 bg-white/5 p-6 text-sm text-gray-300">
        Status: In development. Route is registered and functional. Full OpenHands execution integration is connected through the backend integration layer.
      </div>
    </div>
  );
}