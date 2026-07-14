import { NextRequest } from "next/server";

export const runtime = "edge";

// Map friendly, user-facing model choices to real Gemini model IDs.
// Google occasionally renames/retires models — check https://ai.google.dev/gemini-api/docs/models
// if one of these ever stops working, and swap in the current name.
const MODEL_MAP: Record<string, string> = {
  capable: "gemini-2.5-pro",
  balanced: "gemini-2.5-flash",
  fast: "gemini-2.5-flash-lite",
};

const SYSTEM_PROMPT = `You are Advanced Cosmo AI, a helpful, sharp, and friendly assistant built for a general audience.
Be clear, direct, and genuinely useful. Use markdown formatting (headings, lists, code blocks) when it improves readability, but don't overdo it for short conversational replies. Think carefully about tricky questions before answering. Be honest when you're unsure rather than guessing confidently.`;

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          "Server is missing GEMINI_API_KEY. Get a free key at https://aistudio.google.com/apikey, add it in your Vercel project's Environment Variables settings, then redeploy.",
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

  // Gemini uses "model" instead of "assistant" for the AI turn, and a
  // "contents" array of {role, parts:[{text}]} instead of Anthropic's format.
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${resolvedModel}:streamGenerateContent?alt=sse`;

  const geminiRes = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      generationConfig: { maxOutputTokens: 4096 },
    }),
  });

  if (!geminiRes.ok || !geminiRes.body) {
    let message = `Upstream API error (${geminiRes.status})`;
    try {
      const errJson = await geminiRes.json();
      message = errJson?.error?.message || message;
    } catch {
      // response wasn't JSON; keep default message
    }
    if (geminiRes.status === 429) {
      message +=
        " — you've hit Gemini's free-tier rate limit. Free tier allows only a handful of requests per minute; wait a bit and try again.";
    }
    return new Response(JSON.stringify({ error: message }), {
      status: geminiRes.status || 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Transform Gemini's SSE stream into a plain text stream of token deltas
  // that the frontend can read incrementally.
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = geminiRes.body!.getReader();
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
              const parts = evt?.candidates?.[0]?.content?.parts;
              if (Array.isArray(parts)) {
                for (const p of parts) {
                  if (typeof p.text === "string" && p.text.length > 0) {
                    controller.enqueue(encoder.encode(p.text));
                  }
                }
              }
              const blockReason = evt?.promptFeedback?.blockReason;
              if (blockReason) {
                controller.enqueue(
                  encoder.encode(`\n\n[Response blocked: ${blockReason}]`)
                );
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
