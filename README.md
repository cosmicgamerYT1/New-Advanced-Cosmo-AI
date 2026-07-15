# Advanced Cosmo AI

A Claude-style AI chat app with a dark cosmic theme, built with Next.js, ready to deploy on Vercel — powered by **Groq's API, on its genuinely free, no-credit-card tier**.

- Sidebar with conversation history (saved in the browser)
- Streaming responses, markdown + code formatting
- Model picker (Cosmo Galaxy / Nebula / Nova — mapped to Groq's GPT-OSS 120B / Qwen3.6 27B / GPT-OSS 20B models)
- No API key prompt for visitors — the key lives securely on the server

## What's new in this latest update

**0. Fixed "Request too large" / TPM errors** — all of Groq's current free-tier models cap out around 8,000 tokens/minute (input + response combined), and the app was sending the *entire* growing conversation history plus a 4096-token response allowance every single message with no limit. In any real conversation — especially one involving code — that blows past 8,000 fast. Fixed by:
   - Capping the model's response length to 1,536 tokens.
   - Automatically trimming older messages from what gets sent to the API once the conversation grows past what fits in the remaining budget, keeping the most recent messages.
   - Tightening the system prompt's wording to reduce its fixed token cost.
   
   **Honest tradeoff:** in a long conversation, the AI will eventually "forget" the earliest messages, since they get dropped to stay under the free-tier limit. This is a real constraint of running on a free API, not a bug — if you need long-context memory, that requires a paid tier with a higher TPM allowance.

**0.5. Fixed a broken model** — Groq deprecated Kimi K2 back in March 2026 (it now returns a "model does not exist" error), and separately deprecated Llama 3.3 70B and Llama 3.1 8B in June 2026. All three model slots now point to Groq's current recommended replacements: `openai/gpt-oss-120b` (capable), `qwen/qwen3.6-27b` (balanced), `openai/gpt-oss-20b` (fast). If you ever see a "model does not exist" error again, it means Groq retired one of these too — check https://console.groq.com/docs/models and swap the ID in `MODEL_MAP`.

**1. Fixed typing lag** — every keystroke was re-rendering and re-parsing the entire chat history (markdown + syntax highlighting for every message), because the message list wasn't memoized. `MessageBubble` is now wrapped in `React.memo`, so typing in the input box no longer touches the message list at all.

**2. Coding, upgraded again:**
   - Default/"capable" model switched to `moonshotai/kimi-k2-instruct-0905` (Kimi K2), which benchmarks meaningfully higher on coding tasks than the previous `gpt-oss-120b`.
   - Added a mandatory pre-flight checklist to the system prompt targeting the exact bugs seen in testing: camera never explicitly positioned/aimed (renders from inside geometry), collision checks firing every single frame instead of once (infinite score drain), and keydown-based movement with no debounce. The AI is now instructed to verify each of these before presenting code, not just aim for them in general.

**3. Image generation improved** — switched to Pollinations' `flux` model explicitly (better prompt fidelity), added server-side content-safety filtering (`safe=nsfw`), and dropped a couple of parameters Pollinations quietly deprecated. Still completely free, still no API key.

**4. Renamed the three models** — Cosmo Opus → **Cosmo Galaxy**, Cosmo Sonnet → **Cosmo Nebula**, Cosmo Haiku → **Cosmo Nova**.



## Why Groq instead of Claude or Gemini?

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
- Switch the default model to `fast` (`openai/gpt-oss-20b`) in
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
