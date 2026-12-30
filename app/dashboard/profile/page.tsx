import Link from "next/link";
import { ArrowUpRight, Pencil } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import CopyButton from "@/components/dashboard/copy-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
    <div className="flex flex-col gap-1 border-b border-border/70 py-3.5 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground">{value}</dd>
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
  const avatarUrl = profile?.avatar_url ?? metadata.avatar_url ?? undefined;
  const initials = (name || user?.email || "U")
    .split(/\s+/)
    .map((p: string) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Profile"
        description="Your identity and plan attached to this Cortex account."
        className="mb-0"
        actions={
          <Link
            href="/dashboard/settings/profile"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
            Edit profile
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="dash-card p-6">
          <div className="mb-5 flex items-center gap-4 border-b border-border pb-5">
            <Avatar className="h-14 w-14 rounded-xl border border-border">
              <AvatarImage
                src={avatarUrl}
                alt={name}
                className="object-cover"
              />
              <AvatarFallback className="rounded-xl bg-muted text-sm font-semibold text-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-foreground">
                {name}
              </h2>
              <p className="truncate text-sm text-muted-foreground">
                {user?.email ?? "—"}
              </p>
            </div>
          </div>

          <dl>
            <Row label="Display name" value={name} />
            <Row label="Email" value={user?.email ?? "—"} />
            <Row
              label="Sign-in method"
              value={
                <span className="capitalize">
                  {provider === "email" ? "Email & password" : provider}
                </span>
              }
            />
            <Row
              label="Member since"
              value={formatDate(profile?.created_at ?? user?.created_at)}
            />
            <Row
              label="User ID"
              value={
                <div className="flex flex-wrap items-center gap-2">
                  <code className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
                    {user?.id ?? "—"}
                  </code>
                  {user?.id && <CopyButton value={user.id} label="Copy" />}
                </div>
              }
            />
          </dl>
        </section>

        <div className="space-y-4">
          <section className="dash-card p-5">
            <h2 className="text-sm font-semibold text-foreground">Plan</h2>
            <p className="mt-2 text-2xl font-semibold capitalize text-foreground">
              {subscription?.pricing_tier ?? "Free Trial"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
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
              className="mt-4 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/40 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              Manage billing
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </section>

          <section className="dash-card p-5">
            <h2 className="text-sm font-semibold text-foreground">Security</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Update your password or manage your active session in Security
              settings.
            </p>
            <Link
              href="/dashboard/settings/security"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline"
            >
              Open security settings
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
