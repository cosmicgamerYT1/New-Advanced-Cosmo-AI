import { NextRequest } from "next/server";

export const runtime = "edge";

// Map friendly, user-facing model choices to real Groq model IDs.
// Groq occasionally retires older open models — check https://console.groq.com/docs/models
// if one of these ever stops working, and swap in the current name.
const MODEL_MAP: Record<string, string> = {
  capable: "llama-3.3-70b-versatile",
  balanced: "llama-3.3-70b-versatile",
  fast: "llama-3.1-8b-instant",
};

const SYSTEM_PROMPT = `You are Advanced Cosmo AI, a helpful, sharp, and friendly assistant built for a general audience.
Be clear, direct, and genuinely useful. Use markdown formatting (headings, lists, code blocks) when it improves readability, but don't overdo it for short conversational replies. Think carefully about tricky questions before answering. Be honest when you're unsure rather than guessing confidently.`;

export async function POST(req: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          "Server is missing GROQ_API_KEY. Get a free key at https://console.groq.com/keys, add it in your Vercel project's Environment Variables settings, then redeploy.",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid request body." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { messages, model } = body as {
    messages: { role: "user" | "assistant"; content: string }[];
    model?: string;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return new Response(JSON.stringify({ error: "No messages provided." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const resolvedModel = MODEL_MAP[model ?? "balanced"] ?? MODEL_MAP.balanced;

  // Groq's API is OpenAI-compatible: a flat "messages" array including a
  // "system" role entry, rather than Anthropic/Gemini's separate system field.
  const groqMessages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: resolvedModel,
      messages: groqMessages,
      stream: true,
      max_tokens: 4096,
    }),
  });

  if (!groqRes.ok || !groqRes.body) {
    let message = `Upstream API error (${groqRes.status})`;
    try {
      const errJson = await groqRes.json();
      message = errJson?.error?.message || message;
    } catch {
      // response wasn't JSON; keep default message
    }
    if (groqRes.status === 429) {
      message +=
        " — you've hit Groq's free-tier rate limit. Wait a bit and try again.";
    }
    return new Response(JSON.stringify({ error: message }), {
      status: groqRes.status || 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Groq streams standard OpenAI-format SSE: lines like
  // `data: {"choices":[{"delta":{"content":"..."}}]}` ending with `data: [DONE]`.
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = groqRes.body!.getReader();
      let buffer = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;

            const jsonStr = trimmed.slice(5).trim();
            if (!jsonStr || jsonStr === "[DONE]") continue;

            try {
              const evt = JSON.parse(jsonStr);
              const delta = evt?.choices?.[0]?.delta?.content;
              if (typeof delta === "string" && delta.length > 0) {
                controller.enqueue(encoder.encode(delta));
              }
            } catch {
              // Ignore malformed SSE fragments
            }
          }
        }
      } catch (err) {
        controller.error(err);
        return;
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
