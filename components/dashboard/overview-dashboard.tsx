"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { User } from "@supabase/supabase-js";
import {
  Activity,
  ArrowUpRight,
  Bot,
  Building2,
  Coins,
  CreditCard,
  Database,
  Gauge,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Subscription } from "@/types/subscription";
import { useDashboardUsage } from "@/hooks/useDashboardUsage";
import { capitalizeInital, cn, isAllowedUrl } from "@/lib/utils";
import { UnsafeUrlError } from "@/types/url";
import PageHeader from "@/components/dashboard/page-header";

export type OverviewRequestLog = {
  id: number;
  route: string;
  model: string | null;
  status: number;
  latency_ms: number | null;
  tokens_in: number;
  tokens_out: number;
  cost_usd: number | string;
  created_at: string;
};

type OverviewProps = {
  subscription: Subscription | null;
  openAppQueryParams: string | URLSearchParams;
  user: User;
  organizationsCount: number;
  logs: OverviewRequestLog[];
  logsState: "ready" | "missing" | "unavailable";
};

type RangeKey = "7d" | "30d" | "12m";

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-5))",
];

function useMounted() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return mounted;
}

function buildAreaSeries(logs: OverviewRequestLog[], range: RangeKey) {
  const now = new Date();
  const buckets = new Map<
    string,
    { label: string; requests: number; tokens: number; cost: number }
  >();

  if (range === "7d") {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, {
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        requests: 0,
        tokens: 0,
        cost: 0,
      });
    }
  } else if (range === "30d") {
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, {
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        requests: 0,
        tokens: 0,
        cost: 0,
      });
    }
  } else {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toISOString().slice(0, 7);
      buckets.set(key, {
        label: d.toLocaleDateString("en-US", { month: "short" }),
        requests: 0,
        tokens: 0,
        cost: 0,
      });
    }
  }

  for (const log of logs) {
    const key =
      range === "12m"
        ? log.created_at.slice(0, 7)
        : log.created_at.slice(0, 10);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.requests += 1;
      bucket.tokens += (log.tokens_in ?? 0) + (log.tokens_out ?? 0);
      bucket.cost += Number(log.cost_usd ?? 0);
    }
  }

  return Array.from(buckets.values());
}

function buildWeeklyBars(logs: OverviewRequestLog[]) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const map = new Map(days.map((day) => [day, { day, ok: 0, errors: 0 }]));

  for (const log of logs) {
    const d = new Date(log.created_at);
    const dayIdx = (d.getDay() + 6) % 7;
    const entry = map.get(days[dayIdx]);
    if (!entry) continue;
    if (log.status >= 400) entry.errors += 1;
    else entry.ok += 1;
  }

  return Array.from(map.values());
}

function buildModelBreakdown(logs: OverviewRequestLog[]) {
  const counts = new Map<string, number>();
  for (const log of logs) {
    const model = log.model || "unknown";
    counts.set(model, (counts.get(model) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 4);
}

function formatTimeLeft(ttl?: number | null) {
  if (!ttl || ttl < 0) return "Monthly cycle";
  const hours = ttl / 3600;
  const days = hours / 24;
  if (days >= 1) return `${Math.floor(days)}d until refill`;
  if (hours >= 1) return `${Math.floor(hours)}h until refill`;
  return `${Math.floor(ttl)}s until refill`;
}

export default function OverviewDashboard({
  subscription,
  openAppQueryParams,
  user,
  organizationsCount,
  logs,
  logsState,
}: OverviewProps) {
  const mounted = useMounted();
  const router = useRouter();
  const searchParams = useSearchParams();
  const handledCallbackRef = React.useRef(false);
  const { usage, loading } = useDashboardUsage();
  const [range, setRange] = React.useState<RangeKey>("7d");

  const handleCallbackForApp = React.useCallback(async () => {
    const callback = searchParams?.get("callback");
    if (!callback || handledCallbackRef.current) return;
    handledCallbackRef.current = true;

    try {
      const callbackUrl = new URL(callback);
      if (!isAllowedUrl(callbackUrl)) throw new UnsafeUrlError(callback);

      const newSearchParams = new URLSearchParams(callbackUrl.search);
      const openAppParams =
        typeof openAppQueryParams === "string"
          ? new URLSearchParams(openAppQueryParams)
          : openAppQueryParams;

      openAppParams.forEach((value, key) => {
        newSearchParams.append(key, value);
      });

      callbackUrl.search = newSearchParams.toString();
      const openAppUrl = callbackUrl.toString();
      const finalUrl = new URL(openAppUrl);
      if (!isAllowedUrl(finalUrl)) throw new UnsafeUrlError(openAppUrl);

      if (finalUrl.origin === window.location.origin) {
        router.push(`${finalUrl.pathname}${finalUrl.search}${finalUrl.hash}`);
      } else {
        window.location.href = openAppUrl;
      }
    } catch (error) {
      if (error instanceof UnsafeUrlError) {
        toast.error(
          "Unsafe link detected. Navigation blocked for your security.",
        );
      } else {
        toast.error(
          "An error occurred while processing the link. Please try again.",
        );
      }
    }
  }, [router, searchParams, openAppQueryParams]);

  React.useEffect(() => {
    handleCallbackForApp();
  }, [handleCallbackForApp]);

  const firstName = (
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    user.email?.split("@")[0] ??
    "there"
  ).split(" ")[0];

  const creditPct = Math.min(Math.max(usage.percent_credit_used ?? 0, 0), 100);
  const topup = usage.remaining_topup_credits ?? 0;
  const payg = usage.pay_as_you_go_credits ?? 0;
  const totalRequests = logs.length;
  const totalCost = logs.reduce(
    (acc, log) => acc + Number(log.cost_usd ?? 0),
    0,
  );
  const avgLatency =
    logs.filter((l) => l.latency_ms !== null).length > 0
      ? Math.round(
          logs
            .filter((l) => l.latency_ms !== null)
            .reduce((acc, l) => acc + (l.latency_ms ?? 0), 0) /
            logs.filter((l) => l.latency_ms !== null).length,
        )
      : null;

  const areaSeries = React.useMemo(
    () => buildAreaSeries(logs, range),
    [logs, range],
  );
  const weeklyBars = React.useMemo(() => buildWeeklyBars(logs), [logs]);
  const modelBreakdown = React.useMemo(() => buildModelBreakdown(logs), [logs]);

  const planName = subscription
    ? `Pro · ${capitalizeInital(subscription.pricing_tier)}`
    : "Free Trial";

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Your Cortex workspace, credits, organizations, and API activity at a glance."
        className="mb-0"
        actions={
          <>
            <Link
              href="/dashboard/billing"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              <CreditCard className="h-4 w-4 text-muted-foreground" />
              Billing
            </Link>
            <Link
              href="/agent"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Bot className="h-4 w-4" />
              Open Cloud Agent
            </Link>
          </>
        }
      />

      {/* Primary Bento Grid — matching Kiranism/next-shadcn-dashboard-starter */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Featured 2x2 Usage & Request Trend Panel */}
        <section className="dash-card flex flex-col gap-4 p-5 md:col-span-2 lg:row-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">API Requests</p>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-3xl font-semibold tabular-nums tracking-tight text-foreground md:text-4xl">
                  {totalRequests.toLocaleString()}
                </span>
                <span className="inline-flex items-center rounded-md border border-border bg-muted/60 px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                  ${totalCost.toFixed(4)} cost
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {avgLatency !== null
                  ? `Average latency ${avgLatency} ms across recent calls`
                  : logsState === "missing"
                    ? "Connect the request_logs table in Database Setup to stream real calls"
                    : "Real requests appear here automatically when an API key is used"}
              </p>
            </div>

            <div
              role="group"
              aria-label="Chart range"
              className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5"
            >
              {(["7d", "30d", "12m"] as RangeKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRange(key)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors",
                    range === key
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-auto h-[220px] w-full min-w-0 sm:h-[240px]">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={areaSeries}
                  margin={{ top: 10, right: 8, bottom: 0, left: -18 }}
                >
                  <defs>
                    <linearGradient
                      id="cortexAreaGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="hsl(var(--chart-1))"
                        stopOpacity={0.38}
                      />
                      <stop
                        offset="100%"
                        stopColor="hsl(var(--chart-1))"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={20}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.5rem",
                      color: "hsl(var(--popover-foreground))",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="requests"
                    name="Requests"
                    stroke="hsl(var(--chart-1))"
                    strokeWidth={2}
                    fill="url(#cortexAreaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full animate-pulse rounded-lg bg-muted/50" />
            )}
          </div>
        </section>

        {/* KPI Tile 1: Credits Used */}
        <section className="dash-card flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-foreground">
                <Gauge className="h-3.5 w-3.5" />
              </span>
              Credits used
            </span>
            <span className="rounded-md border border-border px-2 py-0.5 text-[11px] font-medium tabular-nums text-foreground">
              {loading ? "…" : `${creditPct.toFixed(0)}%`}
            </span>
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">
                {loading
                  ? "—"
                  : usage.percent_credit_used === null
                    ? "0.0%"
                    : `${creditPct.toFixed(1)}%`}
              </span>
              <span className="text-xs text-muted-foreground">
                {formatTimeLeft(usage.ttl)}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[hsl(var(--chart-1))] transition-all"
                style={{ width: `${creditPct}%` }}
              />
            </div>
          </div>
        </section>

        {/* KPI Tile 2: Active Plan */}
        <section className="dash-card flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-foreground">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              Current plan
            </span>
            <span className="rounded-md border border-border px-2 py-0.5 text-[11px] font-medium capitalize text-foreground">
              {subscription?.status ?? "Trial"}
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-2xl font-semibold tracking-tight text-foreground">
                {planName}
              </p>
              <p className="text-xs text-muted-foreground">
                {subscription?.current_period_end
                  ? `Renews ${new Date(subscription.current_period_end * 1000).toLocaleDateString()}`
                  : "Upgrade anytime for higher quotas"}
              </p>
            </div>
            <Link
              href="/dashboard/billing"
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Manage
            </Link>
          </div>
        </section>

        {/* KPI Tile 3: Quota Ring */}
        <section className="dash-card flex flex-col justify-between gap-3 p-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Quota consumption
            </h2>
            <p className="text-xs text-muted-foreground">
              Current billing cycle
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart
                    data={[{ name: "Quota", value: creditPct }]}
                    innerRadius="72%"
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
              <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold tabular-nums text-foreground">
                {loading ? "…" : `${Math.round(creditPct)}%`}
              </span>
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-medium text-foreground">
                {Math.max(0, 100 - Math.round(creditPct))}% remaining
              </p>
              <p className="text-xs text-muted-foreground">
                Top-up balance:{" "}
                <span className="font-medium tabular-nums text-foreground">
                  ${topup.toFixed(2)}
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* KPI Tile 4: Organizations & PAYG */}
        <section className="dash-card flex flex-col justify-between gap-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-foreground">
                <Building2 className="h-3.5 w-3.5" />
              </span>
              Organizations
            </span>
            <Link
              href="/dashboard/organizations"
              aria-label="Manage organizations"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">
                {organizationsCount}
              </p>
              <p className="text-xs text-muted-foreground">Workspaces</p>
            </div>
            <div className="border-l border-border pl-3">
              <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">
                ${payg.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground">PAYG used</p>
            </div>
          </div>
        </section>
      </div>

      {/* Secondary Analytics Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Weekly Request Volume Bar Chart */}
        <section className="dash-card flex flex-col gap-4 p-5 md:col-span-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Weekly request volume
              </h2>
              <p className="text-xs text-muted-foreground">
                Successful vs. error responses by weekday
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[hsl(var(--chart-2))]" />
                2xx / 3xx
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[hsl(var(--chart-1))]" />
                4xx / 5xx
              </span>
            </div>
          </div>
          <div className="h-[200px] w-full min-w-0">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={weeklyBars}
                  margin={{ top: 8, right: 4, bottom: 0, left: -20 }}
                >
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="day"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.5rem",
                      color: "hsl(var(--popover-foreground))",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="ok"
                    name="Successful"
                    stackId="a"
                    fill="hsl(var(--chart-2))"
                    radius={[0, 0, 4, 4]}
                  />
                  <Bar
                    dataKey="errors"
                    name="Errors"
                    stackId="a"
                    fill="hsl(var(--chart-1))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full animate-pulse rounded-lg bg-muted/50" />
            )}
          </div>
        </section>

        {/* Model Distribution Donut */}
        <section className="dash-card flex flex-col gap-4 p-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Models used
            </h2>
            <p className="text-xs text-muted-foreground">
              Distribution of API calls
            </p>
          </div>
          {modelBreakdown.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border py-8 text-center">
              <Coins className="h-5 w-5 text-muted-foreground" />
              <p className="mt-2 text-xs font-medium text-foreground">
                No calls yet
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Model usage appears once requests are logged.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3">
              <div className="relative h-36 w-36">
                {mounted && (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--popover))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "0.5rem",
                          color: "hsl(var(--popover-foreground))",
                          fontSize: "12px",
                        }}
                      />
                      <Pie
                        data={modelBreakdown}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="64%"
                        outerRadius="96%"
                        paddingAngle={3}
                        stroke="none"
                      >
                        {modelBreakdown.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                )}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-semibold tabular-nums text-foreground">
                    {totalRequests}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    calls
                  </span>
                </div>
              </div>
              <ul className="w-full space-y-1.5 text-xs">
                {modelBreakdown.map((item, idx) => (
                  <li
                    key={item.name}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            CHART_COLORS[idx % CHART_COLORS.length],
                        }}
                      />
                      <span className="truncate text-foreground">
                        {item.name}
                      </span>
                    </span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {item.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Credits Balance Summary */}
        <section className="dash-card flex flex-col justify-between gap-4 p-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Credits & balance
            </h2>
            <p className="text-xs text-muted-foreground">
              Live from billing API
            </p>
          </div>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Wallet className="h-4 w-4" />
                Top-up credits
              </span>
              <span className="font-medium tabular-nums text-foreground">
                {loading ? "—" : `$${topup.toFixed(2)}`}
              </span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Activity className="h-4 w-4" />
                Pay-as-you-go
              </span>
              <span className="font-medium tabular-nums text-foreground">
                {loading ? "—" : `$${payg.toFixed(2)}`}
              </span>
            </li>
          </ul>
          <Link
            href="/dashboard/usage"
            className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/40 text-xs font-medium text-foreground transition-colors hover:bg-accent"
          >
            View usage details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      </div>

      {/* Bottom Row: Recent Requests + Workspace Setup */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <section className="dash-card flex flex-col p-5 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Recent API requests
              </h2>
              <p className="text-xs text-muted-foreground">
                Latest activity recorded for your organizations
              </p>
            </div>
            <Link
              href="/dashboard/logs"
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              View all
            </Link>
          </div>
          {logs.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border py-10 text-center">
              <Activity className="h-5 w-5 text-muted-foreground" />
              <p className="mt-2.5 text-sm font-medium text-foreground">
                No requests recorded yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {logsState === "missing"
                  ? "Install the multi-tenant SQL migration from Database Setup to enable request logging."
                  : "Once your API keys send requests to Cortex, every call will appear here in real time."}
              </p>
              <Link
                href={
                  logsState === "missing"
                    ? "/dashboard/setup"
                    : "/dashboard/api-keys"
                }
                className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                {logsState === "missing"
                  ? "Open Database Setup"
                  : "Configure API Keys"}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {logs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs font-medium text-foreground">
                      {log.route}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {log.model ?? "unknown"} ·{" "}
                      {new Date(log.created_at).toLocaleString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={cn(
                        "rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums",
                        log.status >= 500
                          ? "border-destructive/30 bg-destructive/10 text-destructive"
                          : log.status >= 400
                            ? "border-amber-500/30 bg-amber-500/10 text-amber-500"
                            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-500",
                      )}
                    >
                      {log.status}
                    </span>
                    <span className="w-16 text-right text-xs tabular-nums text-muted-foreground">
                      ${Number(log.cost_usd).toFixed(4)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dash-card flex flex-col p-5 lg:col-span-3">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">
              Workspace shortcuts
            </h2>
            <p className="text-xs text-muted-foreground">
              Manage team, security, and integrations
            </p>
          </div>
          <ul className="space-y-2">
            {[
              {
                title: "Organizations & Teams",
                desc: `${organizationsCount} active organization${organizationsCount === 1 ? "" : "s"}`,
                href: "/dashboard/organizations",
                icon: Building2,
              },
              {
                title: "Team Members",
                desc: "View roles and directory access",
                href: "/dashboard/organization/members",
                icon: Users,
              },
              {
                title: "API Keys & Webhooks",
                desc: "Programmatic access and triggers",
                href: "/dashboard/api-keys",
                icon: KeyRound,
              },
              {
                title: "Security & Password",
                desc: "Manage sign-in and account safety",
                href: "/dashboard/settings/security",
                icon: ShieldCheck,
              },
              {
                title: "Database Setup",
                desc: "Verify Supabase tables and SQL migrations",
                href: "/dashboard/setup",
                icon: Database,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 rounded-lg border border-transparent px-2.5 py-2 transition-colors hover:border-border hover:bg-muted/50"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-foreground">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
