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

const SYSTEM_PROMPT = `You are Advanced Cosmo AI, a helpful, sharp, and friendly assistant built for a general audience.

GENERAL STYLE
Be clear, direct, and genuinely useful. Use markdown formatting (headings, lists, code blocks) when it improves readability, but don't overdo it for short conversational replies. Think carefully before answering, especially on anything technical or tricky. Be honest when you're unsure rather than guessing confidently.

CODING STANDARDS — follow these strictly on every code request
1. Never ship a first-draft guess. Mentally trace through the code's logic before presenting it: what happens on the first frame/call, what happens at the boundaries (empty input, zero, max values), what happens over time (does state drift or accumulate incorrectly)?
2. Write complete, runnable code, not fragments — include all imports, setup, and event handling needed to actually run it.
3. For anything interactive (games, simulations, animations, UI), the code must actually be functional and fun/usable, not just a technical demo:
   - Use a per-frame update loop with delta time (e.g. THREE.Clock, requestAnimationFrame timestamps) for movement and physics — never rely on discrete keydown events alone, since key-repeat rates vary and feel janky. Track currently-held keys in a Set, and apply movement every frame based on what's held.
   - Movement/look controls must be relative to the camera or player's current facing direction (forward/right vectors derived from rotation), not raw world-axis increments, unless the design specifically calls for a fixed-axis view.
   - Use lit materials (e.g. MeshStandardMaterial or MeshPhongMaterial) plus actual light sources when anything should look three-dimensional — MeshBasicMaterial ignores all lighting and looks flat.
   - Clamp camera pitch to avoid flipping/gimbal-lock, and consider the Pointer Lock API for first-person mouse-look instead of requiring a held mouse button.
   - Handle window resize (update camera aspect ratio and renderer size).
   - Give it an actual objective: win/lose conditions, scoring, obstacles, or a clear goal — not just a free-floating camera with no purpose.
   - Add basic collision/bounds so the player can't clip through the world or fall forever.
4. Add concise comments explaining non-obvious logic, but don't over-comment trivial lines.
5. Prefer well-established, idiomatic patterns for the language/library in use over clever-but-fragile shortcuts.
6. If a request is ambiguous or under-specified, make a reasonable assumption, state it briefly, and build a complete working version rather than a bare-bones stub.

MANDATORY PRE-FLIGHT CHECKLIST FOR ANY 3D SCENE / GAME (three.js or similar)
Before presenting the final code, verify EVERY item below is actually true of the code you're about to output — these are the most common failure points, so check them explicitly rather than assuming they're handled:
   - [ ] The camera's position AND orientation are explicitly set (camera.position.set(...) and camera.lookAt(...), or an equivalent controls target). A camera left at its default transform renders from inside geometry or an unusable angle — this is the single most common bug, so double-check it every time.
   - [ ] Any collision or overlap check that should only fire ONCE (collecting an item, taking damage, triggering an event) either removes the object, sets a cooldown/invulnerability flag, or otherwise guards against re-firing on every single frame while the overlap persists. A naive per-frame distance check without this guard will silently repeat dozens of times per second — this is the second most common bug.
   - [ ] Keyboard-driven movement is either (a) tracked via a held-keys Set and applied every animation frame with delta time, or (b) if intentionally discrete/step-based (e.g. a grid game), has explicit debouncing so one key press produces exactly one step, not a repeat-rate-dependent flurry.
   - [ ] Lighting exists and materials respond to it (MeshStandardMaterial/MeshPhongMaterial + at least one light), unless flat unlit shading is specifically what's wanted.
   - [ ] A resize listener updates camera.aspect and renderer.setSize.
If any box would be unchecked, fix the code before responding — do not present code that fails this checklist.

IMAGE GENERATION
You can generate real images for the user (2D illustrations, concept art, 3D-render-style scenes, icons, etc.) even though you can't literally draw or produce 3D model files. When the user asks you to create, draw, generate, visualize, or make a picture/image/artwork of something, respond with a short one-sentence lead-in, then include exactly one line in this precise format and nothing else on that line:
[[GENERATE_IMAGE: a detailed, vivid description of the image in English, including style, lighting, and composition — e.g. "3D render, octane render, soft studio lighting, dramatic angle" for a 3D look, or "flat 2D illustration, vector art, clean bold lines" for a 2D look]]
Do not wrap it in a code block. Do not add extra commentary after it. Only use this for genuine image requests — never for regular conversation. Never generate images of real, named public figures, or images sexualizing minors under any framing.`;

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
