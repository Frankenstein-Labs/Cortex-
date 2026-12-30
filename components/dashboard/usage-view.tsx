"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Gauge, Wallet, Zap } from "lucide-react";
import {
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
} from "recharts";
import PageHeader from "@/components/dashboard/page-header";
import { useDashboardUsage } from "@/hooks/useDashboardUsage";

function formatMoney(value: number | null) {
  if (value === null || Number.isNaN(value)) return "$0.00";
  return `$${value.toFixed(2)}`;
}

function formatRefill(ttl?: number | null) {
  if (!ttl || ttl < 0) return "Monthly billing cycle";
  const hours = ttl / 3600;
  const days = hours / 24;
  if (days >= 1) return `Refills in ${Math.floor(days)} days`;
  if (hours >= 1) return `Refills in ${Math.floor(hours)} hours`;
  return `Refills in ${Math.floor(ttl)} seconds`;
}

export default function UsageView() {
  const { usage, loading } = useDashboardUsage();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const creditPct = Math.min(Math.max(usage.percent_credit_used ?? 0, 0), 100);

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Usage"
        description="Credits and quota consumed by your Cortex sessions this billing period."
        className="mb-0"
        actions={
          <Link
            href="/dashboard/billing"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Manage billing
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="dash-card flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Credits used</span>
            <Gauge className="h-4 w-4 text-muted-foreground" />
          </div>
          <div>
            <p className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">
              {loading ? "…" : `${creditPct.toFixed(1)}%`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatRefill(usage.ttl)}
            </p>
          </div>
        </div>

        <div className="dash-card flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Remaining top-up credits
            </span>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </div>
          <div>
            <p className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">
              {loading ? "…" : formatMoney(usage.remaining_topup_credits)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Never expires; used after monthly quota
            </p>
          </div>
        </div>

        <div className="dash-card flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Pay-as-you-go used
            </span>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </div>
          <div>
            <p className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">
              {loading ? "…" : formatMoney(usage.pay_as_you_go_credits)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Billed monthly or at threshold ($15)
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="dash-card flex flex-col items-center justify-center gap-3 p-6">
          <div className="relative h-40 w-40">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  data={[{ name: "Used", value: creditPct }]}
                  innerRadius="74%"
                  outerRadius="100%"
                  startAngle={90}
                  endAngle={-270}
                >
                  <PolarAngleAxis
                    type="number"
                    domain={[0, 100]}
                    tick={false}
                  />
                  <RadialBar
                    dataKey="value"
                    fill="hsl(var(--chart-1))"
                    background={{ fill: "hsl(var(--muted))" }}
                    cornerRadius={99}
                  />
                </RadialBarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full rounded-full bg-muted/50" />
            )}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold tabular-nums text-foreground">
                {loading ? "…" : `${Math.round(creditPct)}%`}
              </span>
              <span className="text-xs text-muted-foreground">of quota</span>
            </div>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            {Math.max(0, 100 - Math.round(creditPct))}% monthly quota remaining
          </p>
        </section>

        <section className="dash-card flex flex-col justify-between gap-4 p-6 lg:col-span-2">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Usage source & request telemetry
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Credit totals refresh live from{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                /api/dashboard-usage
              </code>{" "}
              on every visit. For individual API requests with route, model,
              latency, tokens, and cost, open the Request Logs table.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/logs"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Open Request Logs
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              Compare Plans
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
