import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { type CookieOptions, createServerClient } from "@supabase/ssr";
import { type EmailOtpType } from "@supabase/supabase-js";
import { getRequestOrigin, getSafeRedirectPath } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const redirectOrigin = getRequestOrigin(request);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  // If callback is present, pass it to /dashboard so the client hands tokens to the desktop app.
  const callback = searchParams.get("callback");
  const next = getSafeRedirectPath(searchParams.get("next"), "/dashboard");
  let authError = "";

  const cookieStore = cookies();
  const pendingCookies = new Map<
    string,
    { name: string; value: string; options: CookieOptions }
  >();

  const redirectWithCookies = (url: URL | string) => {
    const response = NextResponse.redirect(url);
    pendingCookies.forEach(({ name, value, options }) => {
      response.cookies.set({ name, value, ...options });
    });
    return response;
  };

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          pendingCookies.set(name, { name, value, options });
          try {
            cookieStore.set({ name, value, ...options });
          } catch {
            // Cookies are explicitly copied onto the redirect response below.
          }
        },
        remove(name: string, options: CookieOptions) {
          pendingCookies.set(name, { name, value: "", options });
          try {
            cookieStore.set({ name, value: "", ...options });
          } catch {
            // Cookies are explicitly copied onto the redirect response below.
          }
        },
      },
    },
  );

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const targetUrl = new URL(next, redirectOrigin);
      if (callback) {
        targetUrl.searchParams.set("callback", callback);
      }
      return redirectWithCookies(targetUrl);
    }
    authError = error.message || "Error during code exchange for oauth session";
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      const targetUrl = new URL(next, redirectOrigin);
      if (callback) {
        targetUrl.searchParams.set("callback", callback);
      }
      return redirectWithCookies(targetUrl);
    }
    authError = error.message || "Error verifying email confirmation link";
  } else {
    authError =
      searchParams.get("error_description") ||
      searchParams.get("error") ||
      "No auth code in params";
  }

  // Return the user to an error page with instructions.
  const errorUrl = new URL("/auth/auth-code-error", redirectOrigin);
  errorUrl.searchParams.set("error", authError);
  return redirectWithCookies(errorUrl);
}
