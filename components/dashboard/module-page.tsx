import Link from "next/link";
import { ArrowRight, Check, CircleDashed, Info } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import {
  MODULES,
  type ModuleDef,
  type ModuleKey,
} from "@/components/dashboard/modules";
import { cn } from "@/lib/utils";

const STATUS_COPY = {
  live: {
    label: "Live",
    badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-500",
  },
  beta: {
    label: "Beta",
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-500",
  },
  planned: {
    label: "Backend pending",
    badge: "border-border bg-muted text-muted-foreground",
  },
} as const;

export default function ModulePage({
  moduleKey,
  context,
}: {
  moduleKey: ModuleKey;
  context?: string;
}) {
  const definition: ModuleDef = MODULES[moduleKey];
  const status = STATUS_COPY[definition.status];

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title={definition.title}
        description={
          context ? `${definition.subtitle} ${context}` : definition.subtitle
        }
        className="mb-0"
        actions={
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium",
              status.badge,
            )}
          >
            {status.label}
          </span>
        }
      />

      {definition.status !== "live" && (
        <div className="dash-card flex items-start gap-3 p-4">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-muted-foreground">
            <Info className="h-4 w-4" />
          </span>
          <div className="space-y-0.5 text-sm">
            <p className="font-medium text-foreground">
              Backend integration not connected yet
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              This route is ready in the new dashboard layout without simulated
              data. Below are the planned capabilities and backend dependencies.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="dash-card p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Capabilities
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            What this module handles once connected
          </p>
          <ul className="mt-4 space-y-2.5">
            {definition.capabilities.map((capability) => (
              <li
                key={capability}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
              >
                {definition.status === "live" ? (
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                ) : (
                  <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/70" />
                )}
                <span>{capability}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="dash-card flex flex-col justify-between p-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Backend dependencies
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Required tables, APIs, or OAuth credentials
            </p>
            <ul className="mt-4 space-y-2.5">
              {definition.requires.map((requirement) => (
                <li
                  key={requirement}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                  <span>{requirement}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Link
              href="/dashboard/setup"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              Check Database Setup
            </Link>
            <Link
              href="/agent"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Open Cloud Agent
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
