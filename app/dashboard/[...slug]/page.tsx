import { constructMetadata } from "@/lib/utils";
import { Metadata } from "next/types";

export const metadata: Metadata = constructMetadata({ title: "Cortex Dashboard", noindex: true });

export default function DashboardSubPage({ params }: { params: { slug: string[] } }) {
  const title = params.slug.map((s) => s.replace(/-/g, " ")).map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(" / ");
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold">{title || "Dashboard"}</h1>
        <p className="text-gray-400 text-sm mt-1">
          Cortex.ai platform section. Capabilities are being integrated progressively; unimplemented features show a development status instead of pretending to work.
        </p>
      </div>
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-6 text-sm text-amber-200">
        Status: In development. Route is registered and functional. Backend/OpenHands execution integration will be connected through a dedicated integration layer; privileged credentials are not exposed to the frontend.
      </div>
    </div>
  );
}