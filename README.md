# Advanced Cosmo AI

A Claude-style AI chat app with a dark cosmic theme, built with Next.js, ready to deploy on Vercel — powered by **Google's Gemini API, on its genuinely free tier** (no credit card required).

- Sidebar with conversation history (saved in the browser)
- Streaming responses, markdown + code formatting
- Model picker (Cosmo Opus / Sonnet / Haiku — mapped to Gemini 2.5 Pro / Flash / Flash-Lite)
- No API key prompt for visitors — the key lives securely on the server

## Why Gemini instead of Claude's API?

Anthropic's Claude API is billed per use — there's no free tier, so if your
account credit runs out, it stops working until you add funds. Google's
Gemini API currently offers real, production-grade models on a free tier
that doesn't require a credit card at all. The tradeoff: the free tier has
fairly tight rate limits (roughly 10–15 requests per minute and a few
hundred to a thousand per day, depending on the model), so if you get
"rate limit" errors under heavy use, that's why. Google could change these
terms at any time — check https://ai.google.dev/gemini-api/docs/pricing
for the current state before relying on this long-term.

## How it works

Your site's frontend never talks to Google directly and never asks anyone
for a key. Instead, the browser calls your own `/api/chat` route, and that
server-side route calls the Gemini API using a key stored as an
**environment variable**. This is the standard, secure way to do this —
the key never reaches the browser or gets bundled into your site's code.

## 1. Get a free Gemini API key

1. Go to https://aistudio.google.com/apikey
2. Sign in with a Google account
3. Click **Create API key** — no credit card needed
4. Copy the key (it looks like `AIza...`)

## 2. Run locally (optional)

```bash
npm install
cp .env.example .env.local
# edit .env.local and paste your real key after GEMINI_API_KEY=
npm run dev
```

Visit http://localhost:3000.

## 3. Deploy to Vercel

1. Push this folder to a GitHub repo (or drag-and-drop deploy via the Vercel dashboard).
2. Go to https://vercel.com/new and import the repo.
3. Before your first deploy finishes (or any time after), go to your
   **Project → Settings → Environment Variables** and add:
   - Name: `GEMINI_API_KEY`
   - Value: your free Gemini API key
   - Environment: Production (and Preview/Development if you want)
4. Click **Deploy** (or **Redeploy** if you added the variable after deploying).

That's it — your live URL will work immediately for anyone who visits it,
with no key prompt in the UI, and no billing required.

## If you hit rate-limit errors

The free tier is limited in how many requests per minute/day it allows.
If your site gets a lot of traffic, you may see errors during busy moments.
Options if that happens:
- Wait a minute and try again (limits reset quickly)
- Switch the default model to `fast` (`gemini-2.5-flash-lite`) in
  `app/api/chat/route.ts`, which tends to have the most generous free quota
- Eventually enable billing on the Google Cloud project — Gemini's paid
  rates are typically much cheaper than Claude's for comparable models

## Changing the models

Model IDs are set in `app/api/chat/route.ts` in the `MODEL_MAP` object.
Google periodically renames or retires model versions — check
https://ai.google.dev/gemini-api/docs/models if one stops working.

## Customizing

- Colors/theme: `tailwind.config.js` (`cosmo` color palette)
- System prompt / personality: `SYSTEM_PROMPT` in `app/api/chat/route.ts`
- Sidebar, bubbles, input box: `app/components/`
