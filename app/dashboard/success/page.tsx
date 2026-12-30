import { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";

export const metadata: Metadata = {
  title: "Subscription Upgrade Success",
  robots: { index: false, follow: false },
  description: "Page for successful checkout of annual subscription upgrade",
};

export default function DashboardSuccess() {
  return (
    <div className="flex flex-1 items-center justify-center py-12">
      <div className="dash-card w-full max-w-md p-8 text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10">
          <Check className="h-6 w-6 text-emerald-500" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Subscription Upgraded
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Thank you! Your subscription has been successfully upgraded to annual.
        </p>
        <div className="mt-6">
          <Link
            href="/dashboard"
            className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
