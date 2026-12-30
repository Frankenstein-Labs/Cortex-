"use client";

import { useEffect, useState } from "react";

const DEMO_BACKEND = {
  id: "default-local",
  name: "Local",
  host: "https://work-2-xbfwewpvxqaesisy.prod-runtime.all-hands.dev",
  apiKey: "cortex-demo-key",
  kind: "local",
};

const BACKENDS_KEY = "openhands-backends";
const ACTIVE_KEY = "openhands-active-backend";
const ONBOARDED_KEY = "openhands-onboarded";
const CONSENT_KEY = "agent-canvas-consent";

export default function CloudAgentWorkspace({
  fullscreen = false,
}: {
  fullscreen?: boolean;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(BACKENDS_KEY)) {
        window.localStorage.setItem(
          BACKENDS_KEY,
          JSON.stringify([DEMO_BACKEND]),
        );
      }
      window.localStorage.setItem(
        ACTIVE_KEY,
        JSON.stringify({ backendId: DEMO_BACKEND.id }),
      );
      window.localStorage.setItem(ONBOARDED_KEY, "1");
      window.localStorage.setItem(CONSENT_KEY, "0");
    } catch {
      // Storage unavailable: the workspace falls back to its own wizard.
    }
    setReady(true);
  }, []);

  if (!ready) return null;

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-50 bg-background"
          : "h-[calc(100dvh-4rem)] w-full bg-background"
      }
    >
      <iframe
        src="/agent"
        title="Cortex Cloud Agent"
        className="h-full w-full border-0"
      />
    </div>
  );
}
