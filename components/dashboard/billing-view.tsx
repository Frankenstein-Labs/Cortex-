"use client";

import Link from "next/link";
import { User } from "@supabase/supabase-js";
import { ArrowUpRight, CreditCard, Receipt } from "lucide-react";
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
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Billing"
        description="Manage your Cortex plan, payment methods, invoices, and credit limits."
        className="mb-0"
        actions={
          <Link
            href="/pricing"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Compare plans
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="[&>div]:rounded-xl [&>div]:border [&>div]:border-border [&>div]:bg-card [&>div]:bg-none [&>div]:ring-0">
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
          <div className="dash-card p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <CreditCard className="h-4 w-4 text-muted-foreground" />
              Payments
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Invoices and receipts are issued securely via Stripe and emailed
              to{" "}
              <span className="font-medium text-foreground">{user.email}</span>.
            </p>
            <Link
              href="/pricing"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline"
            >
              View pricing options
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="dash-card p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Receipt className="h-4 w-4 text-muted-foreground" />
              Invoices
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Stripe receipts are sent automatically after each completed
              payment.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
