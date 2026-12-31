import { NextResponse } from "next/server";

// Public bootstrap for the desktop editor: where Supabase lives and which key
// the editor uses to refresh its own session. The anon key is a public client
// key (it already ships in the browser bundle); no secret is returned here.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      { error: "Supabase is not configured on this deployment" },
      { status: 503 },
    );
  }

  return NextResponse.json(
    {
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? null,
      supabaseUrl,
      supabaseAnonKey,
      endpoints: {
        me: "/api/me",
        chat: "/api/ai/chat",
        usage: "/api/dashboard-usage",
        download: "/api/download",
        health: "/api/health",
      },
    },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
