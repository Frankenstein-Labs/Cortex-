import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "./utils/supabase/middleware";
import { CORS_HEADERS, readBearerToken } from "./utils/cors";

export async function middleware(request: NextRequest) {
  const isApiRoute = request.nextUrl.pathname.startsWith("/api");

  // Next.js answers OPTIONS before reaching a route handler, and without these
  // headers a cross-origin client (the editor's webview) fails the preflight.
  if (isApiRoute && request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
  }

  // Supabase redirects to the project's Site URL when the requested
  // `redirect_to` is not allow-listed, which drops the PKCE `code` (or an email
  // confirmation `token_hash`) on whatever page is the site root. Forward those
  // params to the code-exchange route so the visitor still gets a session.
  const { pathname, searchParams } = request.nextUrl;
  const carriesAuthResult =
    searchParams.has("code") ||
    (searchParams.has("token_hash") && searchParams.has("type")) ||
    searchParams.has("error_description");
  const shouldRecoverAuthResult =
    carriesAuthResult &&
    request.method === "GET" &&
    !isApiRoute &&
    !pathname.startsWith("/auth/");

  // Update the session safely and attach any refreshed cookies to `response`.
  const { response, user } = await updateSession(request);

  if (shouldRecoverAuthResult && !user) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  // Check if the route should be protected
  const protectedPaths = ["/api"];
  const excludedPaths = [
    "/api/download",
    "/api/signup",
    "/api/health",
    "/api/editor",
    // Stripe delivers with no session; the route verifies the signature itself.
    "/api/webhooks",
  ];
  const isProtectedRoute = protectedPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path),
  );
  const isExcludedRoute = excludedPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path),
  );

  if (isProtectedRoute && !isExcludedRoute) {
    // Bearer clients (the desktop editor) hold no cookie; the route handler
    // validates their token and answers 401 itself, so let the request through.
    const hasBearerToken = readBearerToken(
      request.headers.get("authorization"),
    );

    if (!hasBearerToken && !user) {
      // redirect to login page if no session
      return NextResponse.redirect(new URL("/signin", request.url));
    }
  }

  // if everything fine return response from updateSession
  return response;
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    "/signin",
    "/signup",
  ],
};
