import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/utils/withAuth";
import { User } from "@supabase/supabase-js";

// Server-side Hugging Face inference. The token never reaches the browser.
// HF_MODEL_ID may be a base (non-chat) model such as Frankenstein-Labs/Cortex.0:
// the router rejects those on /v1/chat/completions, so fall back to /v1/completions.
const ROUTER = "https://router.huggingface.co/v1";
const CHAT_MODEL = process.env.HF_CHAT_MODEL_ID ?? process.env.HF_MODEL_ID;

type Message = { role: string; content: string };

function toPrompt(messages: Message[]) {
  return messages
    .map((m) =>
      m.role === "assistant" ? `Assistant: ${m.content}` : `User: ${m.content}`,
    )
    .join("\n")
    .concat("\nAssistant:");
}

async function infer(token: string, messages: Message[], maxTokens: number) {
  const chat = await fetch(`${ROUTER}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages,
      max_tokens: maxTokens,
    }),
  });

  if (chat.ok) {
    return { ok: true as const, body: await chat.json() };
  }

  const detail = await chat.text();
  if (chat.status !== 400 || !/not a chat model/i.test(detail)) {
    return { ok: false as const, status: chat.status, detail };
  }

  const completion = await fetch(`${ROUTER}/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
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

  const payload = await completion.json();
  const text = payload?.choices?.[0]?.text ?? "";
  return {
    ok: true as const,
    body: {
      choices: [{ message: { role: "assistant", content: text } }],
      raw: payload,
    },
  };
}

async function chat(request: NextRequest & { user: User }) {
  const token = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: "Hugging Face token is not configured on the server" },
      { status: 503 },
    );
  }
  if (!CHAT_MODEL) {
    return NextResponse.json(
      {
        error: "No inference model configured",
        detail: "Set HF_CHAT_MODEL_ID or HF_MODEL_ID",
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

    const result = await infer(token, messages, max_tokens ?? 512);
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
