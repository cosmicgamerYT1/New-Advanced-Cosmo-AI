# Advanced Cosmo AI

A Claude-style AI chat app with a dark cosmic theme, built with Next.js, ready to deploy on Vercel — powered by **Groq's API, on its genuinely free, no-credit-card tier**.

- Sidebar with conversation history (saved in the browser)
- Streaming responses, markdown + code formatting
- Model picker (Cosmo Opus / Sonnet / Haiku — mapped to Groq's Llama 3.3 70B / Llama 3.1 8B models)
- No API key prompt for visitors — the key lives securely on the server

## What's new in this update

**1. Custom avatar** — the AI's logo/avatar throughout the app (sidebar, chat bubbles, welcome screen) now uses your own image at `public/cosmo-avatar.png`. Swap that file for a different image any time; no code changes needed.

**2. Much better coding** — two changes:
   - The default model is now `openai/gpt-oss-120b` (OpenAI's open-weight model, trained with reasoning + code execution) instead of a general Llama model, specifically because it's stronger at code.
   - The system prompt now enforces real engineering discipline for anything interactive: per-frame movement using held-key tracking and delta time (not raw `keydown` events), camera-relative controls, lit materials with actual lights, pointer-lock mouse-look, resize handling, collision/bounds, and an actual win/lose or scoring objective — not just a floating demo.
   - Code blocks in the chat now render with real syntax highlighting and a one-click **Copy** button, instead of plain monospace text.

**3. Free AI image generation — no extra API key needed** — when you ask Cosmo to "draw," "generate," or "create an image of" something, it now actually produces one. This uses [Pollinations.ai](https://pollinations.ai), a public image-generation service that's free and requires no API key or account at all. The AI decides on its own when to generate an image and writes a prompt for it; the frontend turns that into a real picture inline in the chat.
   - This produces genuine 2D illustrations and 3D-render-*styled* images (rendered scenes that look three-dimensional). It does **not** produce literal 3D model files (.glb/.obj) you could import into a game engine — that's a meaningfully different, more specialized capability. If you ever want actual exportable 3D assets, that requires a separate paid API (e.g. Meshy or similar) and is a bigger addition — let me know if you want to go that route later.



Anthropic's Claude API is billed per use with no free tier — if your credit
runs out, it stops working. Google's Gemini API has a free tier, but some
people run into account/region hiccups just trying to reach the key-creation
page. Groq's signup is generally the smoothest of the three: email, Google,
or GitHub login, no credit card, and you're making real API calls within
minutes. It runs real open-weight models (Meta's Llama 3.3 70B, etc.) —
not as "smart" on paper as Claude's frontier models, but genuinely capable
and very fast, and it costs nothing on the free tier.

The tradeoff: free-tier rate limits (roughly 30 requests/minute and a daily
cap that varies by model). That's generous for personal use, but Groq could
change these terms — check https://console.groq.com/docs/rate-limits for
the current numbers before relying on this long-term.

## How it works

Your site's frontend never talks to Groq directly and never asks anyone
for a key. Instead, the browser calls your own `/api/chat` route, and that
server-side route calls the Groq API using a key stored as an
**environment variable**. This is the standard, secure way to do this —
the key never reaches the browser or gets bundled into your site's code.

## 1. Get a free Groq API key

1. Go to https://console.groq.com/keys
2. Sign up with your email, or log in with Google or GitHub — no credit card
3. Click **Create API Key**, give it any name
4. Copy the key immediately (it's shown only once, looks like `gsk_...`)

## 2. Run locally (optional)

```bash
npm install
cp .env.example .env.local
# edit .env.local and paste your real key after GROQ_API_KEY=
npm run dev
```

Visit http://localhost:3000.

## 3. Deploy to Vercel

1. Push this folder to a GitHub repo (or drag-and-drop deploy via the Vercel dashboard).
2. Go to https://vercel.com/new and import the repo.
3. Before your first deploy finishes (or any time after), go to your
   **Project → Settings → Environment Variables** and add:
   - Name: `GROQ_API_KEY`
   - Value: your free Groq API key
   - Environment: Production (and Preview/Development if you want)
4. Click **Deploy** (or **Redeploy** if you added the variable after deploying).

That's it — your live URL will work immediately for anyone who visits it,
with no key prompt in the UI, and no billing required.

## If you hit rate-limit errors

If your site gets a lot of traffic in a short window, you may see a
rate-limit error. Options if that happens:
- Wait a minute and try again (limits reset quickly)
- Switch the default model to `fast` (`llama-3.1-8b-instant`) in
  `app/api/chat/route.ts`, which tends to have the most generous free quota
- Eventually upgrade to Groq's paid Developer tier, which is inexpensive
  per token compared to most providers

## Changing the models

Model IDs are set in `app/api/chat/route.ts` in the `MODEL_MAP` object.
Check https://console.groq.com/docs/models for the current list if one
of these ever stops working.

## Customizing

- Colors/theme: `tailwind.config.js` (`cosmo` color palette)
- System prompt / personality: `SYSTEM_PROMPT` in `app/api/chat/route.ts`
- Sidebar, bubbles, input box: `app/components/`
