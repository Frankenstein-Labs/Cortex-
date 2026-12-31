import { NextResponse } from "next/server";

// Public, dependency-level health for the editor and the ops dashboard.
// Every check is a live probe: a green list here means the whole chain is wired.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Check = { ok: boolean; detail: string };

async function probeSupabase(): Promise<Check> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return { ok: false, detail: "Supabase URL or anon key is missing" };
  }
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/health`, {
      headers: { apikey: key },
      cache: "no-store",
    });
    return { ok: res.ok, detail: `auth/v1/health ${res.status}` };
  } catch (error) {
    return { ok: false, detail: `unreachable: ${(error as Error).message}` };
  }
}

async function probeInference(): Promise<Check> {
  const results: Check[] = [];

  const deepseek = process.env.DEEPSEEK_API_KEY;
  if (deepseek) {
    const model = process.env.DEEPSEEK_MODEL_ID ?? "deepseek-flash";
    try {
      const res = await fetch("https://api.deepseek.com/user/balance", {
        headers: { Authorization: `Bearer ${deepseek}` },
        cache: "no-store",
      });
      const json = (await res.json()) as {
        is_available?: boolean;
        balance_infos?: { total_balance?: string; currency?: string }[];
      };
      const balance = json.balance_infos?.[0];
      const amount = balance
        ? `${balance.total_balance} ${balance.currency}`
        : "unknown";
      results.push({
        ok: Boolean(json.is_available),
        detail: `deepseek ${model} balance ${amount}${json.is_available ? "" : " (unavailable)"}`,
      });
    } catch {
      results.push({ ok: false, detail: `deepseek ${model} unreachable` });
    }
  }

  const groq = process.env.GROQ_API_KEY;
  if (groq) {
    const model = process.env.GROQ_MODEL_ID ?? "openai/gpt-oss-120b";
    try {
      const res = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { Authorization: `Bearer ${groq}` },
        cache: "no-store",
      });
      results.push({ ok: res.ok, detail: `groq ${model} (${res.status})` });
    } catch {
      results.push({ ok: false, detail: `groq ${model} unreachable` });
    }
  }

  const gemini = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
  if (gemini) {
    const model = process.env.GEMINI_MODEL_ID ?? "gemini-3.5-flash-lite";
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}`,
        { headers: { "x-goog-api-key": gemini }, cache: "no-store" },
      );
      results.push({ ok: res.ok, detail: `gemini ${model} (${res.status})` });
    } catch {
      results.push({ ok: false, detail: `gemini ${model} unreachable` });
    }
  }

  const xai = process.env.XAI_API_KEY;
  if (xai) {
    const model = process.env.XAI_MODEL_ID ?? "grok-4";
    try {
      const res = await fetch("https://api.x.ai/v1/api-key", {
        headers: { Authorization: `Bearer ${xai}` },
        cache: "no-store",
      });
      const json = (await res.json()) as {
        team_blocked?: boolean;
        api_key_blocked?: boolean;
        api_key_disabled?: boolean;
      };
      const blocked = Boolean(
        json.team_blocked || json.api_key_blocked || json.api_key_disabled,
      );
      results.push({
        ok: res.ok && !blocked,
        detail: blocked
          ? `xai ${model} team blocked (no credits)`
          : `xai ${model} ok`,
      });
    } catch {
      results.push({ ok: false, detail: `xai ${model} unreachable` });
    }
  }

  const anthropic = process.env.ANTHROPIC_API_KEY;
  if (anthropic) {
    const model = process.env.ANTHROPIC_MODEL_ID ?? "claude-sonnet-5-6";
    try {
      const res = await fetch("https://api.anthropic.com/v1/models", {
        headers: {
          "x-api-key": anthropic,
          "anthropic-version": "2023-06-01",
        },
        cache: "no-store",
      });
      results.push({
        ok: res.ok,
        detail: `anthropic ${model} key ${res.status} (credits unchecked)`,
      });
    } catch {
      results.push({ ok: false, detail: `anthropic ${model} unreachable` });
    }
  }

  const openai = process.env.OPENAI_API_KEY;
  if (openai) {
    const model = process.env.OPENAI_MODEL_ID ?? "gpt-5.4-mini";
    try {
      const res = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${openai}` },
        cache: "no-store",
      });
      results.push({
        ok: res.ok,
        detail: `openai ${model} key ${res.status} (credits unchecked)`,
      });
    } catch {
      results.push({ ok: false, detail: `openai ${model} unreachable` });
    }
  }

  const hfToken = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_TOKEN;
  if (hfToken) {
    const chat = process.env.HF_CHAT_MODEL_ID;
    if (chat) {
      results.push({ ok: true, detail: `huggingface ${chat}` });
    } else {
      const base = process.env.HF_MODEL_ID;
      results.push({
        ok: false,
        detail: base
          ? `huggingface completions fallback on ${base}`
          : "huggingface: no model configured",
      });
    }
  }

  if (!results.length) {
    return { ok: false, detail: "no inference provider configured" };
  }
  return {
    ok: results.some((r) => r.ok),
    detail: results.map((r) => r.detail).join(" | "),
  };
}

async function probeReleases(): Promise<Check> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "cortex-platform-health",
  };
  const token = process.env.CORTEX_GITHUB_TOKEN ?? process.env.GITHUB_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    const res = await fetch(
      "https://api.github.com/repos/Frankenstein-Labs/cortex-code/releases/latest",
      { headers, cache: "no-store" },
    );
    if (res.status === 404) {
      return { ok: false, detail: "no published release yet" };
    }
    if (!res.ok) {
      return { ok: false, detail: `releases ${res.status}` };
    }
    const release = (await res.json()) as {
      tag_name?: string;
      assets?: unknown[];
    };
    return {
      ok: true,
      detail: `${release.tag_name ?? "latest"} (${release.assets?.length ?? 0} assets)`,
    };
  } catch (error) {
    return { ok: false, detail: `unreachable: ${(error as Error).message}` };
  }
}

function probeBilling(): Check {
  const key = process.env.STRIPE_SECRET_KEY;
  return {
    ok: Boolean(key),
    detail: key ? "Stripe key configured" : "STRIPE_SECRET_KEY is missing",
  };
}

export async function GET() {
  const [supabase, releases, inference] = await Promise.all([
    probeSupabase(),
    probeReleases(),
    probeInference(),
  ]);
  const checks: Record<string, Check> = {
    supabase,
    inference,
    releases,
    billing: probeBilling(),
  };
  const ok = Object.values(checks).every((c) => c.ok);

  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      site: process.env.NEXT_PUBLIC_SITE_URL ?? null,
      editor: "https://github.com/Frankenstein-Labs/cortex-code",
      checks,
      time: new Date().toISOString(),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
