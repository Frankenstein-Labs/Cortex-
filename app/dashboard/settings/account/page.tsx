import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { SettingsSection } from "@/components/dashboard/settings/settings-section";
import CopyButton from "@/components/dashboard/copy-button";

export const dynamic = "force-dynamic";

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function AccountSettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const provider =
    (user?.app_metadata?.provider as string | undefined) ?? "email";

  return (
    <SettingsSection
      title="Account"
      description="Inspect your connection method, account identifier, and linked workspace resources."
    >
      <div className="dash-card divide-y divide-border overflow-hidden">
        <div className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-muted-foreground">Email</span>
          <span className="text-sm font-medium text-foreground">
            {user?.email ?? "—"}
          </span>
        </div>
        <div className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-muted-foreground">
            Sign-in provider
          </span>
          <span className="text-sm font-medium capitalize text-foreground">
            {provider === "email" ? "Email & password" : provider}
          </span>
        </div>
        <div className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-muted-foreground">Member since</span>
          <span className="text-sm font-medium text-foreground">
            {formatDate(user?.created_at)}
          </span>
        </div>
        <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-muted-foreground">User ID</span>
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
              {user?.id ?? "—"}
            </code>
            {user?.id && <CopyButton value={user.id} label="Copy" />}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/dashboard/organizations"
          className="dash-card flex items-center justify-between gap-3 p-4 transition-colors hover:bg-muted/40"
        >
          <div>
            <p className="text-sm font-medium text-foreground">Organizations</p>
            <p className="text-xs text-muted-foreground">
              Create or manage team workspaces
            </p>
          </div>
          <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
        </Link>
        <Link
          href="/dashboard/billing"
          className="dash-card flex items-center justify-between gap-3 p-4 transition-colors hover:bg-muted/40"
        >
          <div>
            <p className="text-sm font-medium text-foreground">
              Billing & Plan
            </p>
            <p className="text-xs text-muted-foreground">
              Credits, invoices, and upgrades
            </p>
          </div>
          <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
        </Link>
      </div>
    </SettingsSection>
  );
}
