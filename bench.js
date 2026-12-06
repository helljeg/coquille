// Mesure de latence Gemini : $env:GEMINI_API_KEY = "..." ; node bench.js
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error("GEMINI_API_KEY absente dans ce terminal."); process.exit(1); }
const MODEL = process.argv[2] || "gemini-flash-lite-latest";
const API = "https://generativelanguage.googleapis.com/v1beta/models";
const TEXT = process.env.BENCH_TEXT || "je suis aller au marcher hier et j'ai acheter des pomme pour mes enfant qui adore sa.";
const headers = { "x-goog-api-key": KEY, "Content-Type": "application/json" };

const body = (extra = {}) => JSON.stringify({
  systemInstruction: { parts: [{ text: "Corrige l'orthographe et la grammaire. Réponds uniquement avec le texte corrigé." }] },
  contents: [{ role: "user", parts: [{ text: TEXT }] }],
  generationConfig: { temperature: 0, ...extra },
});

async function run(label, extra, stream) {
  const t0 = performance.now();
  const url = `${API}/${MODEL}:${stream ? "streamGenerateContent?alt=sse" : "generateContent"}`;
  const res = await fetch(url, { method: "POST", headers, body: body(extra) });
  if (!res.ok) return console.log(`${label.padEnd(28)} ERREUR ${res.status} ${(await res.text()).slice(0, 160)}`);
  let first = 0, raw = "";
  for await (const chunk of res.body) {
    if (!first) first = performance.now() - t0;
    raw += Buffer.from(chunk).toString();
  }
  const total = performance.now() - t0;
  const usage = [...raw.matchAll(/"thoughtsTokenCount":\s*(\d+)/g)].pop();
  console.log(`${label.padEnd(28)} 1er octet ${first.toFixed(0).padStart(5)} ms | total ${total.toFixed(0).padStart(5)} ms | pensée ${usage ? usage[1] : 0} jetons`);
}

(async () => {
  const info = await (await fetch(`${API}/${MODEL}`, { headers })).json();
  if (info.error) return console.log("Clé ou modèle refusé :", info.error.status, info.error.message);
  console.log(`Clé OK. Modèle : ${info.name} (version ${info.version}, thinking=${info.thinking})\n`);
  await run("échauffement", {}, false);
  for (let i = 0; i < 2; i++) {
    await run("actuel (sans stream)", {}, false);
    await run("stream", {}, true);
    await run("stream + niveau minimal", { thinkingConfig: { thinkingLevel: "minimal" } }, true);
  }
})();
