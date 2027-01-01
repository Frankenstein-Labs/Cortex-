import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/utils/withAuth";
import { User } from "@supabase/supabase-js";
import { createAdminClient } from "@/utils/supabase/admin";

// Server-side inference. Keys never reach the browser.
//
// Providers are tried in order until one answers; a 402/429/5xx or an empty
// completion moves on to the next one. Default order:
//   deepseek -> groq -> gemini -> huggingface
// Override with AI_PROVIDER_ORDER="groq,gemini", or pin a single provider with
// AI_PROVIDER=deepseek (then there is no fallback).
const DEEPSEEK_KEY = process.env.DEEPSEEK_API_KEY;
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL_ID ?? "deepseek-flash";
const DEEPSEEK_URL = "https://api.deepseek.com";

const GROQ_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL_ID ?? "openai/gpt-oss-120b";
const GROQ_URL = "https://api.groq.com/openai/v1";

const GEMINI_KEY = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL_ID ?? "gemini-3.5-flash-lite";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta";

const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL_ID ?? "claude-sonnet-5-6";
const ANTHROPIC_URL = "https://api.anthropic.com/v1";
const ANTHROPIC_VERSION = "2023-06-01";

const OPENAI_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL_ID ?? "gpt-5.4-mini";
const OPENAI_URL = "https://api.openai.com/v1";

const XAI_KEY = process.env.XAI_API_KEY;
const XAI_MODEL = process.env.XAI_MODEL_ID ?? "grok-4";
const XAI_URL = "https://api.x.ai/v1";

const HF_ROUTER = "https://router.huggingface.co/v1";
const HF_MODEL = process.env.HF_CHAT_MODEL_ID ?? process.env.HF_MODEL_ID;
const HF_TOKEN = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_TOKEN;

const ALL: Provider[] = [
  "groq",
  "gemini",
  "xai",
  "anthropic",
  "openai",
  "deepseek",
  "huggingface",
];

type Provider =
  | "groq"
  | "gemini"
  | "xai"
  | "anthropic"
  | "openai"
  | "deepseek"
  | "huggingface";
type Message = { role: string; content: string };
type Failure = { ok: false; status: number; detail: string };
type Success = { ok: true; body: Record<string, unknown> };

function isConfigured(provider: Provider) {
  switch (provider) {
    case "deepseek":
      return Boolean(DEEPSEEK_KEY);
    case "groq":
      return Boolean(GROQ_KEY);
    case "gemini":
      return Boolean(GEMINI_KEY);
    case "xai":
      return Boolean(XAI_KEY);
    case "anthropic":
      return Boolean(ANTHROPIC_KEY);
    case "openai":
      return Boolean(OPENAI_KEY);
    case "huggingface":
      return Boolean(HF_MODEL && HF_TOKEN);
  }
}

type Usage = {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
};

function normalizeUsage(raw: unknown): Usage | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const num = (k: string) =>
    typeof value[k] === "number" ? (value[k] as number) : undefined;
  const usage: Usage = {
    prompt_tokens: num("prompt_tokens"),
    completion_tokens: num("completion_tokens"),
    total_tokens: num("total_tokens"),
  };
  if (
    usage.prompt_tokens === undefined &&
    usage.completion_tokens === undefined &&
    usage.total_tokens === undefined
  ) {
    return null;
  }
  return usage;
}

// Best effort: a missing table or a duplicate request id must never fail the
// user's request. request_id is unique, so a retried call cannot double count.
async function recordUsage(event: {
  requestId: string;
  userId: string;
  provider: string;
  model: string;
  usage: Usage | null;
  latencyMs: number;
  status: number;
}) {
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from("ai_usage_events").insert({
      request_id: event.requestId,
      user_id: event.userId,
      provider: event.provider,
      model: event.model,
      prompt_tokens: event.usage?.prompt_tokens ?? null,
      completion_tokens: event.usage?.completion_tokens ?? null,
      total_tokens: event.usage?.total_tokens ?? null,
      latency_ms: event.latencyMs,
      status: event.status === 200 ? "ok" : "error",
    });
    if (error && error.code !== "23505") {
      console.error("ai usage insert failed", error.message);
    }

    // Request Logs are org-scoped. A user with no organization simply has no
    // row to write; the per-user usage event above still records the call.
    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id")
      .eq("user_id", event.userId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (membership?.org_id) {
      const { error: logError } = await supabase.from("request_logs").insert({
        org_id: membership.org_id,
        route: "/api/ai/chat",
        model: event.model || null,
        status: event.status,
        latency_ms: event.latencyMs,
        tokens_in: event.usage?.prompt_tokens ?? 0,
        tokens_out: event.usage?.completion_tokens ?? 0,
        cost_usd: 0,
      });
      if (logError) {
        console.error("request log insert failed", logError.message);
      }
    }
  } catch (error) {
    console.error("ai usage record failed", (error as Error).message);
  }
}

function chain(): Provider[] {
  const forced = process.env.AI_PROVIDER?.toLowerCase() as Provider | undefined;
  if (forced && ALL.includes(forced) && isConfigured(forced)) {
    return [forced];
  }
  const order = (process.env.AI_PROVIDER_ORDER ?? ALL.join(","))
    .split(",")
    .map((name) => name.trim().toLowerCase() as Provider);
  return order.filter((p) => ALL.includes(p) && isConfigured(p));
}

function contentOf(body: Record<string, unknown>) {
  const choices = body.choices as
    | { message?: { content?: string }; text?: string }[]
    | undefined;
  const first = choices?.[0];
  return (first?.message?.content ?? first?.text ?? "").trim();
}

async function deepseekChat(
  messages: Message[],
  maxTokens: number,
): Promise<Success | Failure> {
  const res = await fetch(`${DEEPSEEK_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${DEEPSEEK_KEY}`,
    },
    body: JSON.stringify({
      model: DEEPSEEK_MODEL,
      messages,
      max_tokens: maxTokens,
      stream: false,
    }),
  });

  if (!res.ok) {
    return { ok: false, status: res.status, detail: await res.text() };
  }
  const json = (await res.json()) as Record<string, unknown>;
  return {
    ok: true,
    body: { ...json, provider: "deepseek", model: DEEPSEEK_MODEL },
  };
}

async function groqChat(
  messages: Message[],
  maxTokens: number,
): Promise<Success | Failure> {
  const payload: Record<string, unknown> = {
    model: GROQ_MODEL,
    messages,
    max_tokens: maxTokens,
  };
  // Reasoning models spend the budget thinking and answer with empty content.
  if (GROQ_MODEL.includes("gpt-oss")) {
    payload.reasoning_effort = "low";
  }

  const res = await fetch(`${GROQ_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    return { ok: false, status: res.status, detail: await res.text() };
  }
  const json = (await res.json()) as Record<string, unknown>;
  return { ok: true, body: { ...json, provider: "groq", model: GROQ_MODEL } };
}

function toGeminiContents(messages: Message[]) {
  const systemInstruction = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));
  return { contents, systemInstruction };
}

async function geminiChat(
  messages: Message[],
  maxTokens: number,
): Promise<Success | Failure> {
  const { contents, systemInstruction } = toGeminiContents(messages);
  const base = {
    contents,
    ...(systemInstruction
      ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
      : {}),
    generationConfig: {
      maxOutputTokens: maxTokens,
      thinkingConfig: { thinkingBudget: 0 },
    },
  };

  const send = (body: unknown) =>
    fetch(`${GEMINI_URL}/models/${GEMINI_MODEL}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_KEY as string,
      },
      body: JSON.stringify(body),
    });

  let res = await send(base);
  if (res.status === 400) {
    // Models without thinking support reject thinkingConfig; retry plainly.
    res = await send({
      ...base,
      generationConfig: { maxOutputTokens: maxTokens },
    });
  }

  if (!res.ok) {
    return { ok: false, status: res.status, detail: await res.text() };
  }

  const payload = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
    };
  };
  const usageMetadata = payload.usageMetadata;
  const text =
    payload.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("") ?? "";
  return {
    ok: true,
    body: {
      choices: [{ message: { role: "assistant", content: text } }],
      provider: "gemini",
      model: GEMINI_MODEL,
      usage: {
        prompt_tokens: usageMetadata?.promptTokenCount,
        completion_tokens: usageMetadata?.candidatesTokenCount,
        total_tokens: usageMetadata?.totalTokenCount,
      },
    },
  };
}

function toPrompt(messages: Message[]) {
  return messages
    .map((m) =>
      m.role === "assistant" ? `Assistant: ${m.content}` : `User: ${m.content}`,
    )
    .join("\n")
    .concat("\nAssistant:");
}

async function huggingFaceChat(
  messages: Message[],
  maxTokens: number,
): Promise<Success | Failure> {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${HF_TOKEN}`,
  };

  const chat = await fetch(`${HF_ROUTER}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({ model: HF_MODEL, messages, max_tokens: maxTokens }),
  });

  if (chat.ok) {
    const json = (await chat.json()) as Record<string, unknown>;
    return {
      ok: true,
      body: { ...json, provider: "huggingface", model: HF_MODEL },
    };
  }

  const detail = await chat.text();
  if (chat.status !== 400 || !/not a chat model/i.test(detail)) {
    return { ok: false, status: chat.status, detail };
  }

  const completion = await fetch(`${HF_ROUTER}/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: HF_MODEL,
      prompt: toPrompt(messages),
      max_tokens: maxTokens,
    }),
  });

  if (!completion.ok) {
    return {
      ok: false,
      status: completion.status,
      detail: await completion.text(),
    };
  }

  const payload = (await completion.json()) as {
    choices?: { text?: string }[];
  };
  return {
    ok: true,
    body: {
      choices: [
        {
          message: {
            role: "assistant",
            content: payload.choices?.[0]?.text ?? "",
          },
        },
      ],
      provider: "huggingface",
      model: HF_MODEL,
    },
  };
}

async function xaiChat(
  messages: Message[],
  maxTokens: number,
): Promise<Success | Failure> {
  const res = await fetch(`${XAI_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${XAI_KEY}`,
    },
    body: JSON.stringify({
      model: XAI_MODEL,
      messages,
      max_tokens: maxTokens,
    }),
  });

  if (!res.ok) {
    return { ok: false, status: res.status, detail: await res.text() };
  }
  const json = (await res.json()) as Record<string, unknown>;
  return { ok: true, body: { ...json, provider: "xai", model: XAI_MODEL } };
}

async function openaiChat(
  messages: Message[],
  maxTokens: number,
): Promise<Success | Failure> {
  const res = await fetch(`${OPENAI_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages,
      max_completion_tokens: maxTokens,
    }),
  });

  if (!res.ok) {
    return { ok: false, status: res.status, detail: await res.text() };
  }
  const json = (await res.json()) as Record<string, unknown>;
  return {
    ok: true,
    body: { ...json, provider: "openai", model: OPENAI_MODEL },
  };
}

async function anthropicChat(
  messages: Message[],
  maxTokens: number,
): Promise<Success | Failure> {
  const system = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");
  const turns = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content,
    }));

  const res = await fetch(`${ANTHROPIC_URL}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_KEY as string,
      "anthropic-version": ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: maxTokens,
      ...(system ? { system } : {}),
      messages: turns,
    }),
  });

  if (!res.ok) {
    return { ok: false, status: res.status, detail: await res.text() };
  }

  const payload = (await res.json()) as {
    content?: { type: string; text?: string }[];
    usage?: { input_tokens?: number; output_tokens?: number };
  };
  const text = (payload.content ?? [])
    .filter((part) => part.type === "text")
    .map((part) => part.text ?? "")
    .join("");
  return {
    ok: true,
    body: {
      choices: [{ message: { role: "assistant", content: text } }],
      provider: "anthropic",
      model: ANTHROPIC_MODEL,
      usage: {
        prompt_tokens: payload.usage?.input_tokens,
        completion_tokens: payload.usage?.output_tokens,
        total_tokens:
          (payload.usage?.input_tokens ?? 0) +
            (payload.usage?.output_tokens ?? 0) || undefined,
      },
    },
  };
}

function run(provider: Provider, messages: Message[], maxTokens: number) {
  switch (provider) {
    case "deepseek":
      return deepseekChat(messages, maxTokens);
    case "groq":
      return groqChat(messages, maxTokens);
    case "gemini":
      return geminiChat(messages, maxTokens);
    case "xai":
      return xaiChat(messages, maxTokens);
    case "anthropic":
      return anthropicChat(messages, maxTokens);
    case "openai":
      return openaiChat(messages, maxTokens);
    case "huggingface":
      return huggingFaceChat(messages, maxTokens);
  }
}

async function chat(request: NextRequest & { user: User }) {
  const providers = chain();
  if (!providers.length) {
    return NextResponse.json(
      {
        error: "No inference model configured",
        detail:
          "Set GROQ_API_KEY, GEMINI_API_KEY, XAI_API_KEY, ANTHROPIC_API_KEY, OPENAI_API_KEY, DEEPSEEK_API_KEY or HF_TOKEN",
      },
      { status: 503 },
    );
  }

  let payload: { messages?: Message[]; max_tokens?: number };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { messages, max_tokens } = payload;
  if (!Array.isArray(messages)) {
    return NextResponse.json(
      { error: "messages must be an array" },
      { status: 400 },
    );
  }
  const maxTokens = max_tokens ?? 1024;

  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const startedAt = Date.now();
  const attempts: { provider: string; status: number; detail: string }[] = [];
  for (const provider of providers) {
    try {
      const result = await run(provider, messages, maxTokens);
      if (!result.ok) {
        attempts.push({
          provider,
          status: result.status,
          detail: result.detail.slice(0, 300),
        });
        continue;
      }
      if (!contentOf(result.body)) {
        attempts.push({ provider, status: 200, detail: "empty completion" });
        continue;
      }
      await recordUsage({
        requestId,
        userId: request.user.id,
        provider,
        model: String(result.body.model ?? ""),
        usage: normalizeUsage(result.body.usage),
        latencyMs: Date.now() - startedAt,
        status: 200,
      });
      return NextResponse.json(result.body);
    } catch (error) {
      attempts.push({
        provider,
        status: 502,
        detail: (error as Error).message,
      });
    }
  }

  const failureStatus = attempts[0]?.status ?? 502;
  await recordUsage({
    requestId,
    userId: request.user.id,
    provider: attempts.at(-1)?.provider ?? "none",
    model: "",
    usage: null,
    latencyMs: Date.now() - startedAt,
    status: failureStatus,
  });

  return NextResponse.json(
    { error: "Inference failed", attempts },
    { status: failureStatus },
  );
}

export const POST = withAuth(chat);
