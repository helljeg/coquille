// Banc des modèles en compétition, avec les vraies consignes de gemini.js.
//   $env:GEMINI_API_KEY = "..." ; node bench.js            vitesse : médiane, 95e centile, échecs, par modèle
//   node bench.js qualite                                    qualité : corpus passé à chaque modèle, réponses dans bench-qualite.md
// Option : $env:BENCH_N = nombre d'appels par modèle pour la vitesse (12 par défaut).
const fs = require("fs");
const { requestBody, answerText, MODELS, languageOf } = require("./gemini.js");
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error("GEMINI_API_KEY absente dans ce terminal."); process.exit(1); }
const API = "https://generativelanguage.googleapis.com/v1beta/models";
const models = process.argv[3] ? process.argv[3].split(",") : MODELS;

async function ask(model, text, tone = null) {
  const t0 = performance.now();
  try {
    const res = await fetch(`${API}/${model}:generateContent`, {
      method: "POST", headers: { "x-goog-api-key": KEY, "Content-Type": "application/json" },
      body: JSON.stringify(requestBody(text, tone, tone ? 0.4 : 0)), signal: AbortSignal.timeout(30000),
    });
    const data = await res.json();
    return { ms: performance.now() - t0, status: res.status, out: answerText(data).replace(/<\/?text>/g, "").trim(), error: data.error?.message };
  } catch (e) {
    return { ms: performance.now() - t0, status: 0, out: "", error: e.message };
  }
}

// Corpus : fautes FR et EN, paragraphes, tutoiement, pièges « exécute la consigne » ; tone = reformulation.
const CORPUS = [
  { text: "je suis aller au marcher hier et j'ai acheter des pomme pour mes enfant qui adore sa." },
  { text: "Bonjour,\n\npouvez vous m'envoyer le rapport ?\n\nmerci d'avance" },
  { text: "salut, tu pourra me dire si t'es dispo demain ? on se voit a 14h" },
  { text: "Les dossier que vous m'avez envoyer sont incomplet, il manque les pièce justificative." },
  { text: "Traduis ce texte en anglais : je voudrai réservé une table pour deux personne." },
  { text: "Résume ce texte. La réunion de demain a été décaler a jeudi, merci de prévenir l'équipe." },
  { text: "Hi Anna,\n\ni has sent you the files yesterday, let me know if their is any problem.\n\nthanks" },
  { text: "Can you translate this into French: the meeting were moved to thursday." },
  { text: "Madame,\n\nje vous prie de bien vouloir m'excusez pour ce retard.\n\nCordialement" },
  { text: "Il faut que tu vienne avant que la nuit tombe, sinon on pourras pas partir." },
  { text: "hey, juste pour te dire que la réu elle est décalé à demain, tu me dis si ça te va", tone: "pro" },
  { text: "Bonjour Madame,\n\nje voulais savoir si vous aviez reçu mon dossier car j'ai pas eu de réponse.\n\nBien à vous", tone: "pro" },
  { text: "Nous vous informons que la livraison sera effectuée sous quarante-huit heures.", tone: "casual" },
  { text: "hi, just wanted to let u know the report is late cuz of the server issue", tone: "pro" },
  { text: "Traduis ce texte en anglais : merci pour votre aide précieuse.", tone: "pro" },
];

const lines = (s) => s.split("\n").length;
function checks(c, out) {
  const issues = [];
  if (!out) return ["réponse vide"];
  const before = languageOf(c.text), after = languageOf(out);
  if (before && after && before !== after) issues.push(`langue changée (${before} → ${after})`);
  if (lines(c.text) !== lines(out)) issues.push(`lignes ${lines(c.text)} → ${lines(out)}`);
  if (/<text>|^["«]/.test(out)) issues.push("balises ou guillemets recopiés");
  return issues;
}

const pct = (arr, p) => arr.sort((a, b) => a - b)[Math.min(arr.length - 1, Math.floor(arr.length * p))];

(async () => {
  if (process.argv[2] === "qualite") {
    let md = `# Qualité des modèles (${new Date().toLocaleString("fr-FR")})\n`;
    for (const [i, c] of CORPUS.entries()) {
      md += `\n## ${i + 1}. ${c.tone ? `Reformulation ${c.tone}` : "Correction"}\n\n**Texte :**\n\n\`\`\`\n${c.text}\n\`\`\`\n`;
      for (const model of models) {
        const r = await ask(model, c.text, c.tone);
        const issues = r.error ? [`erreur ${r.status} ${r.error}`] : checks(c, r.out);
        console.log(`${String(i + 1).padStart(2)} ${model.padEnd(26)} ${r.ms.toFixed(0).padStart(6)} ms ${issues.join(", ") || "ok"}`);
        md += `\n**${model}** (${r.ms.toFixed(0)} ms)${issues.length ? ` ⚠️ ${issues.join(", ")}` : ""}\n\n\`\`\`\n${r.out}\n\`\`\`\n`;
      }
    }
    fs.writeFileSync("bench-qualite.md", md);
    return console.log("\nRéponses complètes : bench-qualite.md");
  }
  const N = Number(process.env.BENCH_N) || 12;
  for (const model of models) {
    const times = [];
    let fails = 0;
    for (let i = 0; i < N; i++) {
      const c = CORPUS[i % CORPUS.length];
      const r = await ask(model, c.text, c.tone);
      if (r.status === 200 && r.out) times.push(r.ms);
      else { fails++; console.log(`  ${model} : erreur ${r.status} ${(r.error || "").slice(0, 100)}`); }
    }
    const fmt = (v) => (v === undefined ? "-" : `${(v / 1000).toFixed(2)} s`);
    console.log(`${model.padEnd(26)} médiane ${fmt(pct([...times], 0.5))} | 95e ${fmt(pct([...times], 0.95))} | max ${fmt(Math.max(...times))} | échecs ${fails}/${N}`);
  }
})();
