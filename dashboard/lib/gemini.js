// Calls the Gemini API directly (no SDK). Tries several models in order, so a
// daily-limit error on one model does not stop the whole agency.
export async function askGemini({ system, prompt, history = [], json = false }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is missing");

  const models = (process.env.GEMINI_MODELS || "gemini-2.5-flash-lite,gemini-2.5-flash,gemini-3.5-flash")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const contents = [
    ...history.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    { role: "user", parts: [{ text: prompt }] },
  ];
  const body = { contents, generationConfig: { temperature: 0.4, maxOutputTokens: 4096 } };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  if (json) body.generationConfig.responseMimeType = "application/json";

  let lastError = "no model tried";
  for (const model of models) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const detail = (await res.text()).replace(/\s+/g, " ").slice(0, 220);
        lastError = `${model}: HTTP ${res.status} ${detail}`;
        continue;
      }
      const data = await res.json();
      const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
      if (!text) {
        lastError = `${model}: empty answer`;
        continue;
      }
      return { text, model };
    } catch (e) {
      lastError = `${model}: ${e.message}`;
    }
  }
  throw new Error("Gemini failed. " + lastError);
}
