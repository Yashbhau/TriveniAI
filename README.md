# TriveniAI — Deploy Guide

Talk with Dr. B.R. Ambedkar, Gautam Buddha, and Osho.
Users just open the app and chat. **No API key for them. No Puter login.** It's your AI.

---

## How it works

```
User → index.html (frontend) → /api/chat (your backend) → Gemini/Claude → answer
```

Your secret key lives ONLY on the server (Vercel environment variable).
Users never see it. The browser never holds it.

```
triveni-ai/
├── index.html        ← the app (frontend)
├── api/
│   └── chat.js        ← the backend proxy (holds keys)
└── package.json
```

---

## STEP 1 — Get a free Gemini key (powers the free tier)

1. Go to https://aistudio.google.com/apikey
2. Sign in with Google
3. Click "Create API key"
4. Copy it (looks like `AIza...`)

Gemini has a free allowance — you pay nothing until heavy volume.

(Optional, for the PAID tier later) Get a Claude key at https://console.anthropic.com → API Keys.

---

## STEP 2 — Deploy to Vercel

**Easiest (drag & drop):**
1. Go to https://vercel.com and sign up (free)
2. Install the Vercel CLI, OR use the dashboard "Add New → Project"
3. Upload this whole `triveni-ai` folder
4. Click Deploy

**Or via CLI:**
```bash
npm i -g vercel
cd triveni-ai
vercel
```

Vercel auto-detects the `api/` folder as serverless functions. No build config needed.

---

## STEP 3 — Add your key (the important part)

In the Vercel Dashboard:
```
Your Project → Settings → Environment Variables
```
Add:
```
Name:  GEMINI_KEY      Value: (paste your AIza... key)
```
(Optional for paid tier later:)
```
Name:  CLAUDE_KEY      Value: (paste your sk-ant-... key)
```
Then click **Redeploy** so the keys load.

---

## STEP 4 — Test

Open your live URL (e.g. `https://triveni-ai.vercel.app`):
- Pick a persona → ask a question → you get an answer
- Try voice (🎤), language toggle (EN/हिं/मराठी), and share (⤴)

The file:// Puter error is gone forever, because the app now runs on a real server and talks to YOUR backend.

---

## Switching free ↔ paid

In `index.html`, near the top of the script:
```js
const TIER = "free";   // "free" → Gemini  |  "paid" → Claude Haiku
```
Later, your login + subscription system will set this per-user automatically.

---

## If a model name changes

Providers occasionally rename models. In `api/chat.js`, edit:
```js
const GEMINI_MODEL = "gemini-2.0-flash";
const CLAUDE_MODEL = "claude-haiku-4-5-20251001";
```

---

## What's next (future steps)

- Fast Google login (Firebase) for personalization
- Daily message counter + limits (needs a small database)
- Razorpay subscription to unlock the paid tier
- Convert to Android app (PWA / Bubblewrap → Play Store)
