import { type EmailOtpType } from "@supabase/supabase-js";
import { type CookieOptions, createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getRequestOrigin, getSafeRedirectPath } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const redirectOrigin = getRequestOrigin(request);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = getSafeRedirectPath(searchParams.get("next"), "/dashboard");
  const redirectUrl = searchParams.get("redirectUrl");

  let redirectTo = new URL(next, redirectOrigin);

  // If redirectUrl is present, only allow same-origin targets to prevent open redirects.
  if (redirectUrl) {
    try {
      const candidate = new URL(redirectUrl, redirectOrigin);
      if (candidate.origin === redirectOrigin) {
        redirectTo = candidate;
      }
    } catch {
      // Fall back to safe `next` path if redirectUrl is malformed.
    }
  }

  redirectTo.searchParams.delete("token_hash");
  redirectTo.searchParams.delete("type");
  redirectTo.searchParams.delete("next");
  redirectTo.searchParams.delete("redirectUrl");

  const pendingCookies = new Map<
    string,
    { name: string; value: string; options: CookieOptions }
  >();

  const redirectWithCookies = (url: URL) => {
    const response = NextResponse.redirect(url);
    pendingCookies.forEach(({ name, value, options }) => {
      response.cookies.set({ name, value, ...options });
    });
    return response;
  };

  if (token_hash && type) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            pendingCookies.set(name, { name, value, options });
          },
          remove(name: string, options: CookieOptions) {
            pendingCookies.set(name, { name, value: "", options });
          },
        },
      },
    );

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });
    if (!error) {
      return redirectWithCookies(redirectTo);
    }
  }

  // If verification fails or parameters are missing, redirect to sign-in with an error message.
  const errorUrl = new URL("/signin", redirectOrigin);
  errorUrl.searchParams.set("message", "cannot-verify-otp");
  return redirectWithCookies(errorUrl);
}
