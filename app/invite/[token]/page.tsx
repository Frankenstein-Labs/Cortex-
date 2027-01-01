import Link from "next/link";
import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { acceptInvitation } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Organization invitation — Cortex",
  description: "Join a Cortex organization.",
};

const ERRORS: Record<string, string> = {
  email:
    "This invitation was sent to another email address. Sign in with that address and open the link again.",
  expired: "This invitation has expired. Ask an owner to send a new one.",
  revoked: "This invitation was revoked by the organization.",
  used: "This invitation was already used.",
  invalid: "This invitation link is not valid.",
};

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: { token: string };
  searchParams: { error?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const error = searchParams.error ? ERRORS[searchParams.error] : null;
  const next = encodeURIComponent(`/invite/${params.token}`);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="dash-card w-full max-w-md p-8">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted/60">
          <Mail className="h-5 w-5 text-foreground" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          Organization invitation
        </h1>

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {error}
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            {user
              ? `You are signed in as ${user.email}. Accepting adds this organization to your dashboard.`
              : "Sign in or create an account with the address that received this invitation, then accept it."}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2">
          {user ? (
            <form action={acceptInvitation}>
              <input type="hidden" name="token" value={params.token} />
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Accept invitation
              </button>
            </form>
          ) : (
            <>
              <Link
                href={`/signin?next=${next}`}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Sign in to accept
              </Link>
              <Link
                href={`/signup?next=${next}`}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                Create an account
              </Link>
            </>
          )}
        </div>

        <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
          Invitations expire after seven days and can only be used once, with
          the email address they were sent to.
        </p>
      </div>
    </main>
  );
}
