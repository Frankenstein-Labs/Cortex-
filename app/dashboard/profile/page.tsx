import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <dt className="text-[12.5px] text-ink-muted">{label}</dt>
      <dd className="text-[13px] font-medium text-ink">{value}</dd>
    </div>
  );
}

export default async function ProfilePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, full_name, avatar_url, created_at")
    .eq("id", user?.id ?? "")
    .maybeSingle();

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("pricing_tier, status, current_period_end, cancel_at_period_end")
    .eq("user_id", user?.id ?? "")
    .maybeSingle();

  const metadata = user?.user_metadata ?? {};
  const provider =
    (user?.app_metadata?.provider as string | undefined) ?? "email";
  const name =
    profile?.full_name ??
    metadata.full_name ??
    metadata.name ??
    user?.email?.split("@")[0] ??
    "Your account";

  return (
    <div>
      <PageHeader
        title="Your Profile"
        description="The identity attached to your Cortex account."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-xl border border-border bg-surface-subtle p-5">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Account
          </h2>
          <dl className="mt-2">
            <Row label="Name" value={name} />
            <Row label="Email" value={user?.email ?? "—"} />
            <Row
              label="Sign-in method"
              value={provider === "email" ? "Email and password" : provider}
            />
            <Row
              label="Member since"
              value={formatDate(profile?.created_at ?? user?.created_at)}
            />
            <Row
              label="User id"
              value={
                <code className="rounded bg-surface-strong px-1.5 py-0.5 font-mono text-[11.5px] text-ink-secondary">
                  {user?.id ?? "—"}
                </code>
              }
            />
          </dl>
        </section>

        <div className="space-y-4">
          <section className="rounded-xl border border-border bg-surface-subtle p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Plan
            </h2>
            <p className="mt-3 text-[15px] font-semibold capitalize text-ink">
              {subscription?.pricing_tier ?? "Free"}
            </p>
            <p className="mt-1 text-[12.5px] text-ink-secondary">
              Status: {subscription?.status ?? "inactive"}
              {subscription?.current_period_end
                ? ` · renews ${formatDate(subscription.current_period_end)}`
                : ""}
              {subscription?.cancel_at_period_end
                ? " · cancels at period end"
                : ""}
            </p>
            <Link
              href="/dashboard/billing"
              className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand transition-colors hover:text-brand-hover"
            >
              Manage billing
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </section>

          <section className="rounded-xl border border-border bg-surface-subtle p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Editing
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-ink-secondary">
              Name and avatar come from your sign-in provider and are read-only
              here. Editing them lands with the Settings page, together with the
              organisation profile.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
