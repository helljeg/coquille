// Tout l'appel à l'IA est ici : changer de fournisseur = changer ce fichier.
// "-latest" suit le Flash-Lite courant, pour ne pas casser quand Google renomme ses modèles.
const MODEL = "gemini-flash-lite-latest";
const API = "https://generativelanguage.googleapis.com/v1beta/models";

const PROMPT =
  "Tu es un correcteur. Corrige uniquement l'orthographe, la grammaire, la conjugaison et la ponctuation du texte fourni. " +
  "Ne change pas le sens, le ton ni la langue, ne reformule pas. " +
  "Réponds uniquement avec le texte corrigé, sans guillemets, sans commentaire. " +
  "Si le texte est déjà correct, renvoie-le tel quel.";

function errorMessage(status, apiMessage) {
  if (status === 400 && /api key/i.test(apiMessage)) return "Clé API invalide : vérifiez qu'elle a été copiée en entier.";
  if (status === 401 || status === 403) return "Clé API refusée par Google : créez-en une nouvelle.";
  if (status === 429) return "Quota gratuit atteint (par minute ou par jour). Réessayez un peu plus tard.";
  if (status >= 500) return "Gemini est indisponible pour le moment. Réessayez.";
  return `Erreur ${status} : ${apiMessage || "inconnue"}`;
}

// Quota dépassé : Google indique le délai (RetryInfo) et le quota en cause (QuotaFailure).
function quotaInfo(data) {
  const details = data.error?.details || [];
  const daily = details.some((d) => d.violations?.some((v) => /PerDay/i.test(v.quotaId || "")));
  const delay = parseFloat(details.find((d) => d.retryDelay)?.retryDelay) || 60;
  return { daily, retryAfter: daily ? secondsToPacificMidnight() : Math.ceil(delay) };
}

// Les quotas quotidiens de Google repartent à minuit, heure du Pacifique (vers 9 h à Paris).
function secondsToPacificMidnight(now = new Date()) {
  const [h, m, s] = now
    .toLocaleTimeString("en-GB", { timeZone: "America/Los_Angeles", hour12: false })
    .split(":").map(Number);
  return 86400 - ((h % 24) * 3600 + m * 60 + s);
}

async function request(path, key, body) {
  const res = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(errorMessage(res.status, data.error?.message));
    if (res.status === 429) Object.assign(err, quotaInfo(data));
    throw err;
  }
  return res;
}

// Vérifie la clé sans consommer de quota de génération.
async function checkKey(key) {
  await request(`/${MODEL}`, key);
}

// Réponse en streaming (SSE) : onText reçoit le texte cumulé à chaque morceau.
async function correct(text, key, onText = () => {}) {
  const res = await request(`/${MODEL}:streamGenerateContent?alt=sse`, key, {
    systemInstruction: { parts: [{ text: PROMPT }] },
    contents: [{ role: "user", parts: [{ text }] }],
    generationConfig: { temperature: 0 },
  });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "", out = "";
  const handle = (line) => {
    if (!line.startsWith("data:")) return;
    const parts = JSON.parse(line.slice(5)).candidates?.[0]?.content?.parts || [];
    out += parts.map((p) => p.text || "").join("");
    onText(out);
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (buffer + value).split("\n");
    buffer = lines.pop();
    lines.forEach((l) => handle(l.trim()));
  }
  handle(buffer.trim());
  out = out.trim();
  if (!out) throw new Error("Gemini n'a pas renvoyé de texte (contenu bloqué ?).");
  return out;
}

// Explique toutes les corrections d'un texte en un seul appel, fait à la demande (survol) pour ménager le quota.
async function explain(original, changes, key) {
  const list = changes
    .map((c, i) => `${i + 1}. ${c.from ? `« ${c.from.trim()} »` : "(rien)"} → ${c.to ? `« ${c.to.trim()} »` : "(supprimé)"}`)
    .join("\n");
  const res = await request(`/${MODEL}:generateContent`, key, {
    contents: [{ role: "user", parts: [{ text:
      `Texte d'origine : ${original}\n\nCorrections :\n${list}\n\n` +
      "Pour chaque correction, dans l'ordre, donne la règle appliquée en une phrase courte en français (15 mots maximum)." }] }],
    generationConfig: { temperature: 0, responseMimeType: "application/json", responseSchema: { type: "ARRAY", items: { type: "STRING" } } },
  });
  const data = await res.json();
  let out = [];
  try { out = JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text || "[]"); } catch {}
  return changes.map((_, i) => (typeof out[i] === "string" && out[i]) || "Pas d'explication pour cette correction.");
}

if (typeof module !== "undefined") module.exports = { correct, checkKey, explain, errorMessage };
