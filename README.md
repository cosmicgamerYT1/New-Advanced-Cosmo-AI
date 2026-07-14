# Advanced Cosmo AI

A Claude-style AI chat app, built with Next.js, ready to deploy on Vercel.

- Sidebar with conversation history (saved in the browser)
- Streaming responses, markdown + code formatting
- Model picker (Cosmo Opus / Sonnet / Haiku)
- No API key prompt for visitors — the key lives securely on the server

## How it works

Your site's frontend never talks to Anthropic directly and never asks anyone
for a key. Instead, the browser calls your own `/api/chat` route, and that
server-side route calls the Anthropic API using a key stored as an
**environment variable**. This is the standard, secure way to do this —
the key never reaches the browser or gets bundled into your site's code.

You still need an Anthropic API key once, to power the AI. Get one at
https://console.anthropic.com/ (Account Settings → API Keys). Anthropic API
usage is billed separately from a claude.ai subscription.

## 1. Run locally (optional)

```bash
npm install
cp .env.example .env.local
# edit .env.local and paste your real key after ANTHROPIC_API_KEY=
npm run dev
```

Visit http://localhost:3000.

## 2. Deploy to Vercel

1. Push this folder to a GitHub repo (or drag-and-drop deploy via the Vercel dashboard).
2. Go to https://vercel.com/new and import the repo.
3. Before your first deploy finishes (or any time after), go to your
   **Project → Settings → Environment Variables** and add:
   - Name: `ANTHROPIC_API_KEY`
   - Value: your real Anthropic API key
   - Environment: Production (and Preview/Development if you want)
4. Click **Deploy** (or **Redeploy** if you added the variable after deploying).

That's it — your live URL will work immediately for anyone who visits it,
with no key prompt in the UI.

## Changing the models

Model IDs are set in `app/api/chat/route.ts` in the `MODEL_MAP` object.
Anthropic periodically releases new model versions — update the strings
there if you want to point to a newer model.

## Customizing

- Colors/theme: `tailwind.config.js` (`cosmo` color palette)
- System prompt / personality: `SYSTEM_PROMPT` in `app/api/chat/route.ts`
- Sidebar, bubbles, input box: `app/components/`
