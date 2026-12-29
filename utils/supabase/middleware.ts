import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const pendingCookies = new Map<
    string,
    { name: string; value: string; options: CookieOptions }
  >();

  const rebuildResponse = () => {
    response = NextResponse.next({
      request: {
        headers: request.headers,
      },
    });
    pendingCookies.forEach(({ name, value, options }) => {
      response.cookies.set({ name, value, ...options });
    });
  };

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options,
          });
          pendingCookies.set(name, { name, value, options });
          rebuildResponse();
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: "",
            ...options,
          });
          pendingCookies.set(name, { name, value: "", options });
          rebuildResponse();
        },
      },
    },
  );

  // Validates the user and safely refreshes the session when needed.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user };
}
