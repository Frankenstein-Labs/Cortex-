import Link from "next/link";
import { ExternalLink, FileCode2, FolderTree } from "lucide-react";
import {
  GitHubError,
  getRepoFile,
  getRepoInfo,
  getRepoTree,
} from "@/lib/github";

const MAX_RENDERED_ENTRIES = 400;

export default async function RepositoryBrowser({
  projectId,
  owner,
  repo,
  defaultBranch,
  selectedPath,
  requestedRef,
}: {
  projectId: string;
  owner: string;
  repo: string;
  defaultBranch?: string | null;
  selectedPath?: string;
  requestedRef?: string;
}) {
  try {
    const info = await getRepoInfo(owner, repo);
    const ref = requestedRef ?? defaultBranch ?? info.default_branch;
    const { entries, truncated } = await getRepoTree(owner, repo, ref);

    let file = null;
    let fileError: string | null = null;
    if (selectedPath) {
      try {
        file = await getRepoFile(owner, repo, selectedPath, ref);
      } catch (error) {
        fileError =
          error instanceof GitHubError
            ? error.message
            : "File could not be read.";
      }
    }

    const visibleEntries = entries.slice(0, MAX_RENDERED_ENTRIES);

    return (
      <div>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-mono text-[12.5px] text-ink-secondary">
            {info.full_name}
            <span className="text-ink-muted"> · {ref}</span>
            {info.private && (
              <span className="ml-2 rounded-full border border-border px-2 py-0.5 text-[10.5px] uppercase tracking-wide text-ink-muted">
                private
              </span>
            )}
          </p>
          <span className="text-[11.5px] text-ink-muted">
            {entries.length} files
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="rounded-xl border border-border bg-surface-subtle">
            <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Files
              </span>
              <span className="text-[11px] text-ink-muted">
                {entries.length}
              </span>
            </div>
            <ul className="cx-scroll max-h-[65vh] overflow-y-auto py-1.5">
              {visibleEntries.map((entry) => {
                const depth = entry.path.split("/").length - 1;
                const selected = entry.path === selectedPath;
                return (
                  <li key={entry.path}>
                    <Link
                      href={`/dashboard/projects/${projectId}/code?path=${encodeURIComponent(entry.path)}&ref=${encodeURIComponent(ref)}`}
                      className={`flex items-center gap-1.5 truncate px-2 py-[3px] text-[12px] transition-colors ${
                        selected
                          ? "bg-brand-soft text-brand"
                          : "text-ink-secondary hover:bg-surface-hover hover:text-ink"
                      }`}
                      style={{ paddingLeft: `${8 + depth * 10}px` }}
                      title={entry.path}
                    >
                      <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-60" />
                      <span className="truncate">
                        {entry.path.split("/").pop()}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {truncated && (
              <p className="border-t border-border px-3 py-2 text-[11px] text-ink-muted">
                Showing the first {MAX_RENDERED_ENTRIES} files of a larger
                repository.
              </p>
            )}
          </aside>

          <section className="min-w-0 rounded-xl border border-border bg-surface-subtle">
            {fileError ? (
              <p className="p-5 text-[13px] text-rose-300">{fileError}</p>
            ) : file ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
                  <span className="truncate font-mono text-[12px] text-ink">
                    {file.path}
                  </span>
                  <span className="flex items-center gap-3 text-[11.5px] text-ink-muted">
                    {(file.size / 1024).toFixed(1)} KB
                    <a
                      href={file.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-brand hover:text-brand-hover"
                    >
                      GitHub
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </span>
                </div>
                <pre className="cx-scroll max-h-[65vh] overflow-auto p-4 font-mono text-[11.5px] leading-[1.55] text-ink-secondary">
                  <code>{file.content}</code>
                </pre>
              </>
            ) : (
              <div className="p-10 text-center">
                <FolderTree className="mx-auto h-5 w-5 text-ink-tertiary" />
                <p className="mt-3 text-[13.5px] font-medium text-ink">
                  Pick a file
                </p>
                <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-ink-secondary">
                  The tree is read live from GitHub through the server. Files
                  above 200 KB and binary files are not rendered.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    );
  } catch (error) {
    const message =
      error instanceof GitHubError
        ? error.message
        : "The repository could not be read.";
    return (
      <div className="rounded-xl border border-amber-400/30 bg-amber-400/[0.06] p-5">
        <p className="text-[13.5px] font-semibold text-ink">
          GitHub did not answer
        </p>
        <p className="mt-1 text-[13px] text-ink-secondary">{message}</p>
        <p className="mt-2 text-[12.5px] text-ink-muted">
          Configure CORTEX_GITHUB_TOKEN for private repositories and a higher
          rate limit.
        </p>
      </div>
    );
  }
}
