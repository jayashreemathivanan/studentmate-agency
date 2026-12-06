// Calls the Gemini API directly (no SDK). Tries several models in order, so a
// limit or overload on one model does not stop the whole agency.
// If every model fails, the error lists what each model said.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function shortMessage(raw) {
  try {
    const j = JSON.parse(raw);
    return `${j.error?.status || ""} ${j.error?.message || ""}`.replace(/\s+/g, " ").trim();
  } catch {
    return String(raw).replace(/\s+/g, " ").trim();
  }
}

export async function askGemini({ system, prompt, history = [], json = false }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is missing");

  const models = (
    process.env.GEMINI_MODELS ||
    "gemini-2.5-flash-lite,gemini-2.5-flash,gemini-3.1-flash-lite-preview,gemini-3-flash-preview,gemini-3.5-flash"
  )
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

  const errors = [];
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          const data = await res.json();
          const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
          if (text) return { text, model };
          errors.push(`${model}: empty answer`);
          break;
        }
        const message = shortMessage(await res.text());
        if (res.status === 503 && attempt === 0) {
          await sleep(2500); // the model is busy: wait a moment and try the same model once more
          continue;
        }
        errors.push(`${model}: ${res.status} ${message.slice(0, 55)}`);
        break;
      } catch (e) {
        errors.push(`${model}: ${String(e.message).slice(0, 60)}`);
        break;
      }
    }
  }
  throw new Error("Gemini failed. " + errors.join(" | "));
}
