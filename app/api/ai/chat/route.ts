import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/utils/withAuth";
import { User } from "@supabase/supabase-js";

// Server-side inference. Keys never reach the browser.
//
// Provider order:
//   1. Google Gemini, when GEMINI_API_KEY is set (the default for Cortex).
//   2. Hugging Face router, when only HF_TOKEN is set. HF_MODEL_ID may be a base
//      (non-chat) model such as Frankenstein-Labs/Cortex.0, so a 400
//      "not a chat model" falls back to /v1/completions.
const GEMINI_KEY = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL_ID ?? "gemini-3.5-flash-lite";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta";

const HF_ROUTER = "https://router.huggingface.co/v1";
const HF_MODEL = process.env.HF_CHAT_MODEL_ID ?? process.env.HF_MODEL_ID;

type Message = { role: string; content: string };
type ChatBody = {
  choices: { message: { role: string; content: string } }[];
  provider: string;
  model: string;
};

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

async function geminiChat(messages: Message[], maxTokens: number) {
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
    return { ok: false as const, status: res.status, detail: await res.text() };
  }

  const payload = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text =
    payload.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("") ?? "";
  const body: ChatBody = {
    choices: [{ message: { role: "assistant", content: text } }],
    provider: "gemini",
    model: GEMINI_MODEL,
  };
  return { ok: true as const, body };
}

function toPrompt(messages: Message[]) {
  return messages
    .map((m) =>
      m.role === "assistant" ? `Assistant: ${m.content}` : `User: ${m.content}`,
    )
    .join("\n")
    .concat("\nAssistant:");
}

async function huggingFaceChat(messages: Message[], maxTokens: number) {
  const token =
    process.env.HF_TOKEN ?? (process.env.HUGGINGFACE_API_TOKEN as string);
  const headers = {
    "Content-Type": "application/json",
    Authorization: "Bearer " + token,
  };

  const chat = await fetch(`${HF_ROUTER}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: HF_MODEL,
      messages,
      max_tokens: maxTokens,
    }),
  });

  if (chat.ok) {
    return {
      ok: true as const,
      body: {
        ...(await chat.json()),
        provider: "huggingface",
        model: HF_MODEL,
      },
    };
  }

  const detail = await chat.text();
  if (chat.status !== 400 || !/not a chat model/i.test(detail)) {
    return { ok: false as const, status: chat.status, detail };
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
      ok: false as const,
      status: completion.status,
      detail: await completion.text(),
    };
  }

  const payload = (await completion.json()) as {
    choices?: { text?: string }[];
  };
  const text = payload.choices?.[0]?.text ?? "";
  return {
    ok: true as const,
    body: {
      choices: [{ message: { role: "assistant", content: text } }],
      provider: "huggingface",
      model: HF_MODEL,
    },
  };
}

async function chat(request: NextRequest & { user: User }) {
  if (!GEMINI_KEY && !HF_MODEL) {
    return NextResponse.json(
      {
        error: "No inference model configured",
        detail: "Set GEMINI_API_KEY or HF_CHAT_MODEL_ID / HF_MODEL_ID",
      },
      { status: 503 },
    );
  }
  if (
    !GEMINI_KEY &&
    !(process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_TOKEN)
  ) {
    return NextResponse.json(
      { error: "Hugging Face token is not configured on the server" },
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
    const result = GEMINI_KEY
      ? await geminiChat(messages, maxTokens)
      : await huggingFaceChat(messages, maxTokens);

    if (!result.ok) {
      return NextResponse.json(
        { error: "Inference failed", detail: result.detail.slice(0, 500) },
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
