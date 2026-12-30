import { createClient } from "@/utils/supabase/server";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SettingsSection } from "@/components/dashboard/settings/settings-section";
import SubmitButton from "@/components/dashboard/submit-button";
import { updateProfileName } from "../actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  name: "Display name must be between 2 and 80 characters.",
  failed: "Could not update your profile. Please try again.",
};

export default async function ProfileSettingsPage({
  searchParams,
}: {
  searchParams: { error?: string; saved?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url")
    .eq("id", user?.id ?? "")
    .maybeSingle();

  const metadata = user?.user_metadata ?? {};
  const displayName =
    profile?.full_name ??
    metadata.full_name ??
    metadata.name ??
    user?.email?.split("@")[0] ??
    "";
  const avatarUrl = profile?.avatar_url ?? metadata.avatar_url ?? undefined;
  const initials = (displayName || user?.email || "U")
    .split(/\s+/)
    .map((p: string) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const errorMessage = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <SettingsSection
      title="Profile"
      description="This is how your name and avatar appear across Cortex workspaces and teams."
    >
      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {errorMessage}
        </p>
      )}
      {searchParams.saved === "1" && (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-500">
          Profile updated successfully.
        </p>
      )}

      <div className="flex items-center gap-4">
        <Avatar className="h-14 w-14 rounded-xl border border-border">
          <AvatarImage
            src={avatarUrl}
            alt={displayName}
            className="object-cover"
          />
          <AvatarFallback className="rounded-xl bg-muted text-sm font-semibold text-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {displayName || "Your account"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {user?.email ?? "—"}
          </p>
        </div>
      </div>

      <form action={updateProfileName} className="space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="full_name"
            className="text-sm font-medium text-foreground"
          >
            Display name
          </label>
          <input
            id="full_name"
            name="full_name"
            defaultValue={displayName}
            required
            minLength={2}
            maxLength={80}
            placeholder="Your full name"
            className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <p className="text-xs text-muted-foreground">
            Shown in the sidebar, team directory, and organization switcher.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="email"
            className="text-sm font-medium text-foreground"
          >
            Email address
          </label>
          <input
            id="email"
            type="email"
            value={user?.email ?? ""}
            disabled
            className="flex h-9 w-full cursor-not-allowed rounded-lg border border-input bg-muted/50 px-3 text-sm text-muted-foreground"
          />
          <p className="text-xs text-muted-foreground">
            Managed by your authentication provider.
          </p>
        </div>

        <div className="pt-1">
          <SubmitButton pendingLabel="Saving..." className="w-auto px-5">
            Save changes
          </SubmitButton>
        </div>
      </form>
    </SettingsSection>
  );
}
