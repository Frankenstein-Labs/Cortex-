import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/utils/withAuth";
import { User } from "@supabase/supabase-js";

// Server-side inference. Keys never reach the browser.
//
// Provider order, first one configured wins:
//   1. Groq (GROQ_API_KEY)      - OpenAI-compatible, fastest.
//   2. Google Gemini (GEMINI_API_KEY).
//   3. Hugging Face router (HF_TOKEN). HF_MODEL_ID may be a base (non-chat)
//      model such as Frankenstein-Labs/Cortex.0, so a 400 "not a chat model"
//      falls back to /v1/completions.
// AI_PROVIDER forces one of "groq" | "gemini" | "huggingface".
const GROQ_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL_ID ?? "openai/gpt-oss-120b";
const GROQ_URL = "https://api.groq.com/openai/v1";

const GEMINI_KEY = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL_ID ?? "gemini-3.5-flash-lite";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta";

const HF_ROUTER = "https://router.huggingface.co/v1";
const HF_MODEL = process.env.HF_CHAT_MODEL_ID ?? process.env.HF_MODEL_ID;
const HF_TOKEN = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_TOKEN;

type Provider = "groq" | "gemini" | "huggingface";
type Message = { role: string; content: string };
type Failure = { ok: false; status: number; detail: string };
type Success = { ok: true; body: Record<string, unknown> };

function hfToken() {
  return HF_TOKEN;
}

function pickProvider(): Provider | null {
  const available: Record<Provider, boolean> = {
    groq: Boolean(GROQ_KEY),
    gemini: Boolean(GEMINI_KEY),
    huggingface: Boolean(HF_MODEL && hfToken()),
  };
  const forced = process.env.AI_PROVIDER?.toLowerCase() as Provider | undefined;
  if (forced && available[forced]) {
    return forced;
  }
  const order: Provider[] = ["groq", "gemini", "huggingface"];
  return order.find((p) => available[p]) ?? null;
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
  };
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
    Authorization: `Bearer ${hfToken()}`,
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

async function chat(request: NextRequest & { user: User }) {
  const provider = pickProvider();
  if (!provider) {
    return NextResponse.json(
      {
        error: "No inference model configured",
        detail: "Set GROQ_API_KEY, GEMINI_API_KEY or HF_CHAT_MODEL_ID",
      },
      { status: 503 },
    );
  }

  try {
    const { messages, max_tokens } = await request.json();
    if (!Array.isArray(messages)) {
      return NextResponse.json(
        { error: "messages must be an array" },
        { status: 400 },
      );
    }

    const maxTokens = max_tokens ?? 1024;
    const result =
      provider === "groq"
        ? await groqChat(messages, maxTokens)
        : provider === "gemini"
          ? await geminiChat(messages, maxTokens)
          : await huggingFaceChat(messages, maxTokens);

    if (!result.ok) {
      return NextResponse.json(
        {
          error: "Inference failed",
          provider,
          detail: result.detail.slice(0, 500),
        },
        { status: result.status },
      );
    }

    return NextResponse.json(result.body);
  } catch (error) {
    console.error("ai chat error", error);
    return NextResponse.json({ error: "Inference failed" }, { status: 500 });
  }
}

export const POST = withAuth(chat);
