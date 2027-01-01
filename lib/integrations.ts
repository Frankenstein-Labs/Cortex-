export type Provider = "github" | "gitlab";

export type ProviderAccount = {
  login: string;
  name: string | null;
  avatarUrl: string | null;
  scopes: string[];
};

export type ProviderRepo = {
  fullName: string;
  url: string;
  private: boolean;
  updatedAt: string | null;
};

type VerifyResult =
  | { ok: true; account: ProviderAccount; repos: ProviderRepo[] }
  | { ok: false; error: string };

const TIMEOUT_MS = 10_000;

async function call(url: string, headers: Record<string, string>) {
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(
      response.status === 401
        ? "The token was rejected by the provider."
        : `The provider answered HTTP ${response.status}.`,
    );
  }
  return response;
}

/**
 * Checks the token against the provider before it is stored, so a typo fails
 * here instead of silently breaking every later repository call.
 */
export async function verifyToken(
  provider: Provider,
  token: string,
): Promise<VerifyResult> {
  try {
    if (provider === "github") {
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      };
      const userResponse = await call("https://api.github.com/user", headers);
      const user = (await userResponse.json()) as {
        login: string;
        name: string | null;
        avatar_url: string | null;
      };
      const scopes = (userResponse.headers.get("x-oauth-scopes") ?? "")
        .split(",")
        .map((scope) => scope.trim())
        .filter(Boolean);
      const repoResponse = await call(
        "https://api.github.com/user/repos?per_page=5&sort=updated&affiliation=owner,collaborator,organization_member",
        headers,
      );
      const repos = (await repoResponse.json()) as Array<{
        full_name: string;
        html_url: string;
        private: boolean;
        updated_at: string | null;
      }>;
      return {
        ok: true,
        account: {
          login: user.login,
          name: user.name,
          avatarUrl: user.avatar_url,
          scopes,
        },
        repos: repos.map((repo) => ({
          fullName: repo.full_name,
          url: repo.html_url,
          private: repo.private,
          updatedAt: repo.updated_at,
        })),
      };
    }

    const headers = { "PRIVATE-TOKEN": token };
    const userResponse = await call("https://gitlab.com/api/v4/user", headers);
    const user = (await userResponse.json()) as {
      username: string;
      name: string | null;
      avatar_url: string | null;
    };
    const repoResponse = await call(
      "https://gitlab.com/api/v4/projects?membership=true&per_page=5&order_by=last_activity_at",
      headers,
    );
    const repos = (await repoResponse.json()) as Array<{
      path_with_namespace: string;
      web_url: string;
      visibility: string;
      last_activity_at: string | null;
    }>;
    return {
      ok: true,
      account: {
        login: user.username,
        name: user.name,
        avatarUrl: user.avatar_url,
        scopes: (userResponse.headers.get("x-oauth-scopes") ?? "")
          .split(",")
          .map((scope) => scope.trim())
          .filter(Boolean),
      },
      repos: repos.map((repo) => ({
        fullName: repo.path_with_namespace,
        url: repo.web_url,
        private: repo.visibility !== "public",
        updatedAt: repo.last_activity_at,
      })),
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "The provider is unreachable.",
    };
  }
}

export const PROVIDERS: Record<
  Provider,
  { label: string; tokenLabel: string; tokenHint: string; tokenUrl: string }
> = {
  github: {
    label: "GitHub",
    tokenLabel: "Personal access token",
    tokenHint: "repo scope, or a fine-grained token with Contents: read",
    tokenUrl: "https://github.com/settings/tokens",
  },
  gitlab: {
    label: "GitLab",
    tokenLabel: "Personal access token",
    tokenHint: "read_api scope on gitlab.com",
    tokenUrl: "https://gitlab.com/-/user_settings/personal_access_tokens",
  },
};
