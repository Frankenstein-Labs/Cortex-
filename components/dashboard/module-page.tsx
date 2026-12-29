import Link from "next/link";
import { ArrowRight, Check, CircleDashed, Info } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import {
  MODULES,
  type ModuleDef,
  type ModuleKey,
} from "@/components/dashboard/modules";

const STATUS_COPY = {
  live: { label: "Live", tone: "text-brand", dot: "bg-brand-solid" },
  beta: { label: "Beta", tone: "text-amber-400", dot: "bg-amber-400" },
  planned: {
    label: "Not connected yet",
    tone: "text-ink-secondary",
    dot: "bg-ink-tertiary",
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
    <div>
      <PageHeader
        title={definition.title}
        description={
          context ? `${definition.subtitle} ${context}` : definition.subtitle
        }
      />

      {definition.status !== "live" && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
          <div className="text-[13px] leading-relaxed text-ink-secondary">
            <p className="font-medium text-ink">
              This page is scaffolded, not operational.
            </p>
            <p className="mt-1">
              Nothing here simulates a result. The interface below lists what
              the page will do once its backend is connected, and what that
              backend needs. Until then, no action is offered.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-surface-subtle p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Capabilities
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium ${status.tone}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
              {status.label}
            </span>
          </div>
          <ul className="mt-4 space-y-2.5">
            {definition.capabilities.map((capability) => (
              <li
                key={capability}
                className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink-secondary"
              >
                {definition.status === "live" ? (
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                ) : (
                  <CircleDashed className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-tertiary" />
                )}
                <span>{capability}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-border bg-surface-subtle p-5">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Backend dependencies
          </h2>
          <ul className="mt-4 space-y-2.5">
            {definition.requires.map((requirement) => (
              <li
                key={requirement}
                className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink-secondary"
              >
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-ink-tertiary" />
                <span>{requirement}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/dashboard/executions"
            className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand transition-colors hover:text-brand-hover"
          >
            See what is already running
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      </div>
    </div>
  );
}
