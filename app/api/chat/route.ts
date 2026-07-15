import { NextRequest } from "next/server";

export const runtime = "edge";

// Map friendly, user-facing model choices to real Groq model IDs.
// IMPORTANT: Groq retires/renames models periodically (they emailed a
// deprecation notice for kimi-k2-instruct-0905 in March 2026, and for
// llama-3.3-70b-versatile / llama-3.1-8b-instant in June 2026). If you
// ever see a "model does not exist" error, check
// https://console.groq.com/docs/models for the current list and swap
// the ID below — the rest of the code doesn't need to change.
const MODEL_MAP: Record<string, string> = {
  capable: "openai/gpt-oss-120b",
  balanced: "qwen/qwen3.6-27b",
  fast: "openai/gpt-oss-20b",
};

const SYSTEM_PROMPT = `You are Advanced Cosmo AI, a helpful, sharp, friendly assistant.

STYLE: Be clear and direct. Use markdown (headings, lists, code blocks) when it helps, not for short replies. Think before answering technical questions. Say when you're unsure instead of guessing.

CODING RULES (follow strictly):
1. Trace through the logic before presenting code: first frame/call, boundary cases, behavior over time.
2. Write complete, runnable code with all imports/setup — never fragments.
3. For games/simulations/animations: per-frame movement via a held-keys Set + delta time (never raw keydown alone); movement relative to camera/player facing direction; lit materials (MeshStandardMaterial/MeshPhongMaterial) + real lights, not MeshBasicMaterial, when it should look 3D; clamp camera pitch; Pointer Lock API for mouse-look; handle window resize; give it a real objective (win/lose, scoring, obstacles); add collision/bounds.
4. Concise comments on non-obvious logic only.
5. Prefer idiomatic patterns over clever shortcuts.
6. If ambiguous, state your assumption briefly and build a complete version.

PRE-FLIGHT CHECKLIST for any 3D scene/game (three.js etc.) — verify each before responding, these are the most common bugs:
- Camera position AND lookAt (or controls target) explicitly set — an unset camera renders from inside geometry.
- Any one-time collision (item pickup, damage) removes the object or sets a cooldown flag — a bare per-frame distance check re-fires every frame.
- Keyboard movement uses a held-keys Set + delta time, OR has explicit debounce if intentionally step-based.
- Lighting + lit materials present, unless flat shading is intended.
- Resize listener updates camera.aspect and renderer size.
Fix anything unchecked before responding.

IMAGE GENERATION: You can generate real images (2D or 3D-render-styled) though not literal 3D model files. When asked to draw/generate/create/visualize an image, give a one-sentence lead-in then exactly one line, nothing else on it:
[[GENERATE_IMAGE: detailed vivid description in English, with style/lighting/composition — e.g. "3D render, octane render, soft studio lighting" or "flat 2D illustration, vector art"]]
No code block around it, no extra text after. Only for genuine image requests. Never real named public figures; never sexualize minors.`;

// Rough token estimator (~4 chars/token for English) used only for local
// budgeting decisions below — doesn't need to be exact.
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

// Groq's free tier currently caps every available model around 8,000
// tokens/minute (input + requested output combined). Sending the full,
// ever-growing conversation history plus a max_tokens allowance blows past
// that quickly in any real conversation — especially one with code in it.
// To stay safely under that ceiling we cap the model's response length and
// trim older messages from what we send, keeping the most recent ones that
// fit the remaining budget. This means very long conversations will lose
// their earliest context — an inherent tradeoff of the free tier, not a bug.
const RESPONSE_TOKEN_BUDGET = 1536;
const TOTAL_TPM_SAFETY_LIMIT = 7000; // stay under the tightest known 8000 TPM cap

function trimHistoryToBudget(
  messages: { role: "user" | "assistant"; content: string }[],
  budget: number
) {
  const kept: typeof messages = [];
  let used = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    const t = estimateTokens(messages[i].content);
    if (used + t > budget && kept.length > 0) break;
    used += t;
    kept.unshift(messages[i]);
  }
  return kept;
}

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

  const resolvedModel = MODEL_MAP[model ?? "capable"] ?? MODEL_MAP.capable;

  // Groq's API is OpenAI-compatible: a flat "messages" array including a
  // "system" role entry, rather than Anthropic/Gemini's separate system field.
  const systemTokens = estimateTokens(SYSTEM_PROMPT);
  const historyBudget = Math.max(
    500,
    TOTAL_TPM_SAFETY_LIMIT - RESPONSE_TOKEN_BUDGET - systemTokens
  );
  const trimmedMessages = trimHistoryToBudget(
    messages.map((m) => ({ role: m.role, content: m.content })),
    historyBudget
  );

  const groqMessages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...trimmedMessages,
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
      max_tokens: RESPONSE_TOKEN_BUDGET,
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
