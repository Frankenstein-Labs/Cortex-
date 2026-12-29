import Link from "next/link";
import { ArrowRight, Database } from "lucide-react";

export default function SetupNotice({
  title,
  description,
  steps,
}: {
  title: string;
  description: string;
  steps: string[];
}) {
  return (
    <div className="rounded-xl border border-amber-400/30 bg-amber-400/[0.06] p-5">
      <div className="flex items-start gap-3">
        <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div>
          <p className="text-[13.5px] font-semibold text-ink">{title}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">
            {description}
          </p>
          <ol className="mt-3 space-y-1.5">
            {steps.map((step, index) => (
              <li
                key={step}
                className="flex items-start gap-2 text-[12.5px] text-ink-secondary"
              >
                <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-surface-strong text-[10px] font-medium text-ink">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <Link
            href="/dashboard/setup"
            className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:text-brand-hover"
          >
            Open the setup guide
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
