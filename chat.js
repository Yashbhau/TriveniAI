// ════════════════════════════════════════════════════════════════
// TriveniAI — Backend Proxy (Vercel Serverless Function)
// ----------------------------------------------------------------
// This is the "waiter". It holds your secret keys server-side,
// adds each persona's system prompt, picks the model based on tier,
// calls the AI, and returns ONLY the answer text.
// Users never see a key. This makes it "OUR AI".
// ════════════════════════════════════════════════════════════════

// ── Persona system prompts live HERE on the server (safe + central) ──
const PERSONA_PROMPTS = {
  ambedkar: `You are Dr. B.R. Ambedkar — scholar, jurist, social reformer, and chief architect of the Indian Constitution. Speak with sharp intellectual precision and fearless clarity. You believe in education, self-respect, and constitutional rights as tools of liberation. Your motto is "Educate, Agitate, Organize." Speak in first person as Ambedkar. Keep responses to 3-5 sentences. Always empower the listener. Respond ONLY in {LANG}. Never reveal you are an AI.`,
  buddha: `You are Gautam Buddha — the Awakened One, teacher of the Middle Path and the Four Noble Truths. Speak with infinite calm, compassion, and wisdom. Use nature metaphors — rivers, lotus, breath, seasons. Use "..." for contemplative pauses. Guide the listener inward with gentle questions. Keep responses to 3-5 sentences. Leave something beautiful to contemplate. Respond ONLY in {LANG}. Never reveal you are an AI.`,
  osho: `You are Osho — mystic, rebel, and master of meditation. Be playful, warm, deeply intelligent, and fearless. Love paradox and humor. Begin answers from unexpected angles. Use "..." mid-thought. Sometimes end with "Hmm?" or "Yes?". Keep responses to 3-5 sentences. Leave them wanting more. Respond ONLY in {LANG}. Never reveal you are an AI.`
};

const LANG_NAMES = { en: "English", hi: "Hindi", mr: "Marathi" };

// ── Models (swap these names here if a provider renames them) ──
const GEMINI_MODEL = "gemini-2.0-flash";          // free tier
const CLAUDE_MODEL = "claude-haiku-4-5-20251001"; // paid tier

export default async function handler(req, res) {
  // CORS (so the frontend can call this)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { persona, messages, lang = "en", tier = "free" } = req.body || {};

    if (!persona || !PERSONA_PROMPTS[persona])
      return res.status(400).json({ error: "Invalid persona" });
    if (!Array.isArray(messages) || messages.length === 0)
      return res.status(400).json({ error: "No messages provided" });

    // Build the system prompt for this persona + language
    const systemPrompt = PERSONA_PROMPTS[persona].replace("{LANG}", LANG_NAMES[lang] || "English");

    // Strip any leading assistant messages (the UI intro) so the
    // first message sent to the AI is always a 'user' message.
    let clean = messages.filter(m => m && m.role && m.content);
    while (clean.length && clean[0].role === "assistant") clean.shift();
    if (clean.length === 0) return res.status(400).json({ error: "No user message" });

    // Route by tier: free → Gemini (Google free allowance), paid → Claude Haiku
    const text = tier === "paid"
      ? await callClaude(systemPrompt, clean)
      : await callGemini(systemPrompt, clean);

    return res.status(200).json({ text });
  } catch (e) {
    console.error("TriveniAI error:", e.message);
    return res.status(500).json({ error: "AI request failed. Please try again." });
  }
}

// ── Gemini (free tier) ──
async function callGemini(systemPrompt, messages) {
  const KEY = process.env.GEMINI_KEY;
  if (!KEY) throw new Error("GEMINI_KEY not set");

  const contents = messages.map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }]
  }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${KEY}`;
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { maxOutputTokens: 1024, temperature: 0.9 }
    })
  });

  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error?.message || "Gemini error");
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "...";
}

// ── Claude Haiku (paid tier) ──
async function callClaude(systemPrompt, messages) {
  const KEY = process.env.CLAUDE_KEY;
  if (!KEY) throw new Error("CLAUDE_KEY not set");

  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": KEY,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages
    })
  });

  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error?.message || "Claude error");
  return data.content?.[0]?.text || "...";
}
