"use client";

import * as React from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";

const STORAGE_KEY = "cortex-dashboard-notif-prefs";

type Prefs = {
  agentFinished: boolean;
  usageThreshold: boolean;
  teamInvites: boolean;
  securityAlerts: boolean;
};

const DEFAULT_PREFS: Prefs = {
  agentFinished: true,
  usageThreshold: true,
  teamInvites: true,
  securityAlerts: true,
};

const ITEMS: {
  key: keyof Prefs;
  title: string;
  description: string;
}[] = [
  {
    key: "agentFinished",
    title: "Cloud Agent updates",
    description:
      "Notify when a long-running agent task completes or needs input.",
  },
  {
    key: "usageThreshold",
    title: "Usage & credit alerts",
    description:
      "Alert when monthly credits pass 80% or pay-as-you-go triggers.",
  },
  {
    key: "teamInvites",
    title: "Organization & team activity",
    description: "Notify when members join or role permissions change.",
  },
  {
    key: "securityAlerts",
    title: "Security alerts",
    description: "Password updates and important sign-in events.",
  },
];

export default function NotificationsForm() {
  const [prefs, setPrefs] = React.useState<Prefs>(DEFAULT_PREFS);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(saved) });
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggle = (key: keyof Prefs, checked: boolean) => {
    const next = { ...prefs, [key]: checked };
    setPrefs(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    toast.success("Notification preference saved locally");
  };

  return (
    <div className="dash-card divide-y divide-border overflow-hidden">
      {ITEMS.map((item) => (
        <div
          key={item.key}
          className="flex items-center justify-between gap-4 p-4"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">{item.title}</p>
            <p className="text-xs text-muted-foreground">{item.description}</p>
          </div>
          <Switch
            checked={prefs[item.key]}
            onCheckedChange={(checked) => toggle(item.key, checked)}
            aria-label={item.title}
          />
        </div>
      ))}
    </div>
  );
}
