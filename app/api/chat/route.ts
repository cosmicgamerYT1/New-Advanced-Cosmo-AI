import { NextRequest } from "next/server";

export const runtime = "edge";

// Map friendly, user-facing model choices to real Anthropic model IDs.
// Update these strings any time Anthropic ships new model versions.
const MODEL_MAP: Record<string, string> = {
  balanced: "claude-sonnet-5",
  capable: "claude-opus-4-8",
  fast: "claude-haiku-4-5-20251001",
};

const SYSTEM_PROMPT = `You are Advanced Cosmo AI, a helpful, sharp, and friendly assistant built for a general audience.
Be clear, direct, and genuinely useful. Use markdown formatting (headings, lists, code blocks) when it improves readability, but don't overdo it for short conversational replies. Think carefully about tricky questions before answering. Be honest when you're unsure rather than guessing confidently.`;

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          "Server is missing ANTHROPIC_API_KEY. Add it in your Vercel project's Environment Variables settings, then redeploy.",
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

  const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: resolvedModel,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      stream: true,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    }),
  });

  if (!anthropicRes.ok || !anthropicRes.body) {
    const errText = await anthropicRes.text().catch(() => "Unknown error");
    return new Response(
      JSON.stringify({ error: `Upstream API error: ${errText}` }),
      { status: anthropicRes.status || 500, headers: { "Content-Type": "application/json" } }
    );
  }

  // Transform Anthropic's SSE stream into a plain text stream of token deltas
  // that the frontend can read incrementally.
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = anthropicRes.body!.getReader();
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
              if (
                evt.type === "content_block_delta" &&
                evt.delta?.type === "text_delta"
              ) {
                controller.enqueue(encoder.encode(evt.delta.text));
              }
              if (evt.type === "error") {
                controller.enqueue(
                  encoder.encode(`\n\n[Error: ${evt.error?.message ?? "unknown"}]`)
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
