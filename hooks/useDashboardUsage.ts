"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export type UsageType = {
  percent_credit_used: number | null;
  remaining_topup_credits: number | null;
  pay_as_you_go_credits: number | null;
  ttl: number | null;
};

const EMPTY_USAGE: UsageType = {
  percent_credit_used: null,
  remaining_topup_credits: null,
  pay_as_you_go_credits: null,
  ttl: -4,
};

export function useDashboardUsage() {
  const [usage, setUsage] = useState<UsageType>(EMPTY_USAGE);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/dashboard-usage", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch requests usage.");
      }

      setUsage(await response.json());
    } catch (error) {
      console.error("Error fetching requests usage:", error);
      toast.error("Failed to fetch usage data. Please try again later.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { usage, loading, refresh };
}
