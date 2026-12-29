"use client";

import Link from "next/link";
import { User } from "@supabase/supabase-js";
import { ArrowUpRight, Receipt } from "lucide-react";
import { Subscription } from "@/types/subscription";
import SubscriptionCard from "@/components/dashboard/subscription-card";
import FreeTrialCard from "@/components/dashboard/freetrial-card";
import PageHeader from "@/components/dashboard/page-header";
import { useDashboardUsage } from "@/hooks/useDashboardUsage";

export default function BillingView({
  subscription,
  openAppQueryParams,
  user,
}: {
  subscription: Subscription | null;
  openAppQueryParams: string | URLSearchParams;
  user: User;
}) {
  const { usage, loading } = useDashboardUsage();

  return (
    <>
      <PageHeader
        title="Billing"
        description="Manage your plan, payment and usage limits."
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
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

        <aside className="space-y-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[13px] font-medium text-ink">Payments</p>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-secondary">
              Invoices and receipts are issued by Stripe and emailed to{" "}
              {user.email}.
            </p>
            <Link
              href="/pricing"
              className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-brand hover:underline"
            >
              Compare plans
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <Receipt className="h-4 w-4 text-ink-muted" />
              Invoices
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-secondary">
              No invoice yet. They appear here after your first payment.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
