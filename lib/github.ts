/**
 * Read-only GitHub access used by the Repository Explorer. The token stays on
 * the server: the browser only ever receives the JSON this module returns.
 *
 * Without a token the GitHub API still answers for public repositories, at 60
 * requests per hour. CORTEX_GITHUB_TOKEN overrides GITHUB_TOKEN so the product
 * can use its own credential instead of the release-download one.
 */

const API = "https://api.github.com";
const MAX_FILE_BYTES = 200_000;
const MAX_TREE_ENTRIES = 1_500;

export class GitHubError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "GitHubError";
    this.status = status;
  }
}

function authHeaders(): Record<string, string> {
  const token = process.env.CORTEX_GITHUB_TOKEN ?? process.env.GITHUB_TOKEN;
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function github<T>(path: string): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    headers: authHeaders(),
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new GitHubError(
        404,
        "Repository or path not found, or not public.",
      );
    }
    if (response.status === 401) {
      throw new GitHubError(401, "GitHub rejected the configured token.");
    }
    if (response.status === 403) {
      const remaining = response.headers.get("x-ratelimit-remaining");
      throw new GitHubError(
        403,
        remaining === "0"
          ? "GitHub rate limit reached for this server. Configure CORTEX_GITHUB_TOKEN to raise it."
          : "GitHub refused the request (private repository or missing scope).",
      );
    }
    throw new GitHubError(response.status, `GitHub error ${response.status}.`);
  }

  return (await response.json()) as T;
}

export type RepoInfo = {
  full_name: string;
  description: string | null;
  default_branch: string;
  private: boolean;
  html_url: string;
  language: string | null;
};

export type TreeEntry = {
  path: string;
  type: "blob" | "tree";
  size?: number;
};

export async function getRepoInfo(owner: string, repo: string) {
  return github<RepoInfo>(`/repos/${owner}/${repo}`);
}

export async function getRepoTree(owner: string, repo: string, ref: string) {
  const data = await github<{
    tree: TreeEntry[];
    truncated: boolean;
  }>(
    `/repos/${owner}/${repo}/git/trees/${encodeURIComponent(ref)}?recursive=1`,
  );

  return {
    entries: data.tree
      .filter((entry) => entry.type === "blob")
      .slice(0, MAX_TREE_ENTRIES),
    truncated: data.truncated || data.tree.length > MAX_TREE_ENTRIES,
  };
}

export type RepoFile = {
  path: string;
  size: number;
  htmlUrl: string;
  content: string;
};

export async function getRepoFile(
  owner: string,
  repo: string,
  path: string,
  ref: string,
): Promise<RepoFile> {
  const data = await github<{
    path: string;
    size: number;
    html_url: string;
    content?: string;
    encoding?: string;
  }>(
    `/repos/${owner}/${repo}/contents/${path
      .split("/")
      .map(encodeURIComponent)
      .join("/")}?ref=${encodeURIComponent(ref)}`,
  );

  if (data.size > MAX_FILE_BYTES) {
    throw new GitHubError(413, `File is larger than ${MAX_FILE_BYTES} bytes.`);
  }
  if (!data.content || data.encoding !== "base64") {
    throw new GitHubError(415, "This file is not text and cannot be shown.");
  }

  const content = Buffer.from(data.content, "base64").toString("utf8");
  // A NUL byte means binary content that GitHub still returned as base64.
  if (content.includes("\u0000")) {
    throw new GitHubError(415, "This file is binary and cannot be shown.");
  }

  return {
    path: data.path,
    size: data.size,
    htmlUrl: data.html_url,
    content,
  };
}
