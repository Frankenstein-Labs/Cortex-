"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

// The editor callback is either its own protocol (cortex://auth) or a loopback
// HTTP listener it opened on 127.0.0.1. Anything else is refused so this page
// can never be used as an open redirect.
const CORTEX_REDIRECT = "cortex://auth";
const LOOPBACK_REDIRECT =
  /^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}\/callback$/;

function isAllowedRedirect(uri: string) {
  return uri === CORTEX_REDIRECT || LOOPBACK_REDIRECT.test(uri);
}

export default function EditorConnectPage() {
  const [message, setMessage] = useState("Connecting Cortex IDE…");

  useEffect(() => {
    async function run() {
      const params = new URLSearchParams(window.location.search);
      const redirectUri = params.get("redirect_uri") ?? CORTEX_REDIRECT;

      if (!isAllowedRedirect(redirectUri)) {
        setMessage("This redirect URI is not allowed.");
        return;
      }

      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        const next = `/editor/connect?redirect_uri=${encodeURIComponent(redirectUri)}`;
        window.location.replace(`/signin?next=${encodeURIComponent(next)}`);
        return;
      }

      const query = new URLSearchParams({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: String(session.expires_at ?? ""),
        token_type: "bearer",
      });

      setMessage("Cortex IDE is connected. You can close this tab.");
      const separator = redirectUri.includes("?") ? "&" : "?";
      window.location.replace(`${redirectUri}${separator}${query.toString()}`);
    }

    run().catch(() =>
      setMessage("Could not reach the Cortex account service."),
    );
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold">Cortex IDE</h1>
        <p className="mt-3 text-sm opacity-80">{message}</p>
        <p className="mt-6 text-xs opacity-60">
          You are handing your Cortex session to the desktop editor. Nothing is
          stored by this page.
        </p>
      </div>
    </main>
  );
}
