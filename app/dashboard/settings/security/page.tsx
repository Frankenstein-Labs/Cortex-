import { LogOut, ShieldCheck } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { SettingsSection } from "@/components/dashboard/settings/settings-section";
import SubmitButton from "@/components/dashboard/submit-button";
import { signOut } from "@/app/dashboard/actions";
import { updateAccountPassword } from "../actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  length: "Password must be at least 8 characters long.",
  mismatch: "The two passwords do not match.",
  failed: "Could not update your password. Please try again.",
};

export default async function SecuritySettingsPage({
  searchParams,
}: {
  searchParams: { error?: string; saved?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const provider =
    (user?.app_metadata?.provider as string | undefined) ?? "email";
  const isEmailAuth = provider === "email";
  const errorMessage = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <SettingsSection
      title="Security"
      description="Manage your password, sign-in method, and active session."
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
          Your password has been updated.
        </p>
      )}

      <div className="dash-card flex items-start gap-3 p-4">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-foreground">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-medium text-foreground">
            Authentication method:{" "}
            <span className="capitalize">
              {isEmailAuth ? "Email & password" : provider}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isEmailAuth
              ? "You sign in directly with your Cortex email and password."
              : `Your session is secured by ${provider}. Password changes are handled by that provider.`}
          </p>
        </div>
      </div>

      {isEmailAuth && (
        <form
          action={updateAccountPassword}
          className="dash-card space-y-4 p-5"
        >
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Change password
            </h3>
            <p className="text-xs text-muted-foreground">
              Use a strong password with at least 8 characters.
            </p>
          </div>
          <div className="space-y-2">
            <label
              htmlFor="password"
              className="text-sm font-medium text-foreground"
            >
              New password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="confirm_password"
              className="text-sm font-medium text-foreground"
            >
              Confirm new password
            </label>
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <SubmitButton pendingLabel="Updating..." className="w-auto px-5">
            Update password
          </SubmitButton>
        </form>
      )}

      <div className="dash-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Current session
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Signed in as {user?.email ?? "—"}. Sign out on this browser anytime.
          </p>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 text-sm font-medium text-destructive transition-colors hover:bg-destructive/20"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </form>
      </div>
    </SettingsSection>
  );
}
