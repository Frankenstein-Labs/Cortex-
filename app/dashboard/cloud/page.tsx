import { Metadata } from "next/types";
import Link from "next/link";
import { Terminal } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import { constructMetadata } from "@/lib/utils";

export const metadata: Metadata = constructMetadata({
  title: "Cloud sessions",
  noindex: true,
  description: "Cortex cloud agent sessions.",
  canonical: "/dashboard/cloud",
});

const COLUMNS = ["Session", "Repository", "Status", "Cost"];

export default function CloudSessionsPage() {
  return (
    <>
      <PageHeader
        title="Sessions"
        description="Cloud agent runs started from Cortex."
        actions={
          <Link
            href="/dashboard/cloud/agent"
            className="inline-flex h-9 items-center rounded-lg bg-surface-strong px-3 text-[13px] font-medium text-ink transition-colors hover:bg-surface-hover"
          >
            New session
          </Link>
        }
      />
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-border text-[11px] uppercase tracking-[0.1em] text-ink-muted">
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} className="px-4 py-3 font-medium">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={COLUMNS.length} className="px-4 py-16">
                <div className="flex flex-col items-center gap-3 text-center">
                  <span className="grid h-11 w-11 place-items-center rounded-full border border-border">
                    <Terminal className="h-5 w-5 text-ink-muted" />
                  </span>
                  <p className="text-[14px] font-medium text-ink">
                    No sessions yet
                  </p>
                  <p className="max-w-sm text-[12px] leading-relaxed text-ink-secondary">
                    Sessions started from the Cortex desktop app will show up
                    here with their repository, status and cost.
                  </p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
