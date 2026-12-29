export type AuthProviders = Record<string, boolean>;

/**
 * Which external providers the Supabase project actually has enabled.
 *
 * Rendering a button for a disabled provider sends the visitor to Supabase's
 * `/auth/v1/authorize`, which answers a bare 400 JSON error instead of a login
 * screen. Returns `undefined` when the settings cannot be read, so callers keep
 * their previous behaviour.
 */
export async function getEnabledAuthProviders(): Promise<
  AuthProviders | undefined
> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return undefined;

  try {
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      next: { revalidate: 300 },
    });
    if (!res.ok) return undefined;

    const settings = (await res.json()) as { external?: AuthProviders };
    return settings.external ?? undefined;
  } catch (error) {
    console.error("Failed to read Supabase auth settings:", error);
    return undefined;
  }
}
