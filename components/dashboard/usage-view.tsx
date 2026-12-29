"use client";

import PageHeader from "@/components/dashboard/page-header";
import { useDashboardUsage } from "@/hooks/useDashboardUsage";

function formatCredits(value: number | null) {
  if (value === null) return "—";
  return value.toFixed(2);
}

export default function UsageView() {
  const { usage, loading } = useDashboardUsage();

  const tiles = [
    {
      label: "Credits used",
      value:
        usage.percent_credit_used === null
          ? "—"
          : `${usage.percent_credit_used.toFixed(1)}%`,
    },
    {
      label: "Remaining top-up credits",
      value: formatCredits(usage.remaining_topup_credits),
    },
    {
      label: "Pay as you go credits",
      value: formatCredits(usage.pay_as_you_go_credits),
    },
  ];

  return (
    <>
      <PageHeader
        title="Usage"
        description="Credits consumed by your Cortex sessions this period."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="rounded-xl border border-border bg-surface p-4"
          >
            <p className="text-[12px] text-ink-secondary">{tile.label}</p>
            <p className="mt-2 text-[24px] font-semibold tracking-tight text-ink">
              {loading ? "…" : tile.value}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-5 rounded-xl border border-border bg-surface p-5">
        <p className="text-[13px] font-medium text-ink">Usage details</p>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-secondary">
          Per-request logs are not exposed yet. The totals above come from
          /api/dashboard-usage and refresh on every visit.
        </p>
      </div>
    </>
  );
}
