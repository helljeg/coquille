// Tests de bout en bout dans les vrais navigateurs, extension chargée depuis le dossier parent.
//   $env:GEMINI_API_KEY = "..." ; node run.js chrome edge firefox
// Chrome et Edge : Puppeteer. Firefox : geckodriver (Selenium), seul à pouvoir ouvrir une page moz-extension:// (--allow-system-access).
// Les pannes (réseau coupé, modèle muet, quota) sont simulées en remplaçant fetch dans la page : le reste est réel (vraie clé, vrais serveurs).
const path = require("path");
const fs = require("fs");
const EXT = path.resolve(__dirname, "..");
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error("GEMINI_API_KEY absente dans ce terminal."); process.exit(1); }
const FF_UUID = "6c0a1e2b-1f3d-4c5e-9a7b-c0de0001c0de";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Pilote commun : goto(page), js(fonction, ...args), close().
async function chromium(name, executablePath) {
  const puppeteer = require("puppeteer-core");
  const browser = await puppeteer.launch({ browser: "chrome", executablePath, headless: false, enableExtensions: true, pipe: true, args: ["--lang=fr"] });
  const ext = await browser.installExtension(EXT);
  const base = `chrome-extension://${ext.id}`;
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return {
    name, errors,
    goto: (p) => page.goto(`${base}/${p}`, { waitUntil: "load" }),
    js: (fn, ...args) => page.evaluate(fn, ...args),
    // Le vrai popup du bouton de la barre d'outils (Chrome et Edge seulement).
    async realPopup() {
      await ext.triggerAction(page);
      const target = await browser.waitForTarget((t) => t.url().endsWith("/popup.html") && t !== page.target(), { timeout: 5000 });
      return (await target.page()) || (await target.asPage());
    },
    close: () => browser.close(),
  };
}

async function firefox() {
  const { Builder } = require("selenium-webdriver");
  const ff = require("selenium-webdriver/firefox");
  const opts = new ff.Options().setBinary("C:/Program Files/Mozilla Firefox/firefox.exe")
    .setPreference("extensions.webextensions.uuids", JSON.stringify({ "coquille@coquille-extension": FF_UUID }))
    .setPreference("intl.locale.requested", "fr");
  const d = await new Builder().forBrowser("firefox").setFirefoxOptions(opts)
    .setFirefoxService(new ff.ServiceBuilder().addArguments("--allow-system-access")).build();
  await d.manage().setTimeouts({ script: 60000 });
  await d.installAddon(EXT, true);
  // Firefox refuse d'ouvrir moz-extension:// de l'extérieur : on part de l'onglet du tutoriel, ouvert par l'extension à l'installation.
  for (let i = 0; i < 50; i++) {
    for (const h of await d.getAllWindowHandles()) {
      await d.switchTo().window(h);
      if ((await d.getCurrentUrl()).startsWith("moz-extension://")) i = 99;
      if (i === 99) break;
    }
    if (i !== 99) await sleep(200);
  }
  const base = `moz-extension://${FF_UUID}`;
  return {
    name: "firefox", errors: [],
    async goto(p) {
      // Navigation lancée après la réponse du script : sinon geckodriver perd la réponse (« Failed to decode response »).
      await d.executeScript((u) => { setTimeout(() => { location.href = u; }, 0); }, `${base}/${p}`);
      await sleep(400);
      for (let i = 0; i < 50; i++) {
        const state = await d.executeScript(() => document.readyState).catch(() => "");
        if (state === "complete") break;
        await sleep(100);
      }
      // Erreurs de la page : Firefox ne les remonte pas à geckodriver, on les capte dans la page.
      await d.executeScript(() => { window.__errors = []; addEventListener("error", (e) => __errors.push(e.message)); addEventListener("unhandledrejection", (e) => __errors.push(String(e.reason))); });
    },
    js: (fn, ...args) => d.executeScript(fn, ...args),
    close: () => d.quit(),
  };
}

// --- Fonctions exécutées dans la page ---

// Remplace fetch pour simuler une panne ; window.__calls garde les modèles appelés.
function installFaults() {
  if (window.__real) return;
  window.__real = window.fetch;
  window.__calls = [];
  window.__fault = null;
  window.fetch = (url, opts = {}) => {
    const model = String(url).split("/models/")[1]?.split(":")[0];
    if (String(url).includes(":generateContent")) window.__calls.push(model);
    const f = window.__fault, n = window.__calls.length;
    const hang = () => new Promise((_, rej) => opts.signal?.addEventListener("abort", () => rej(opts.signal.reason)));
    const quota = () => Promise.resolve(new Response(JSON.stringify({ error: { message: "Resource exhausted", details: [
      { "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "30s" }] } }), { status: 429 }));
    if (f === "network") return window.__real(String(url).replace("generativelanguage.googleapis.com", "127.0.0.1:9"), opts);
    if (f === "hang") return hang();
    if (f === "quota-all") return quota();
    if (f === "quota-first" && n === 1) return quota();
    if (f === "slow-first" && n === 1) return new Promise((r) => setTimeout(r, 5000)).then(() => window.__real(url, opts));
    return window.__real(url, opts);
  };
}

// Tape le texte, clique Corriger, attend la fin. Renvoie le temps vu par l'utilisateur et l'état de l'écran.
async function runFix(text) {
  const $ = (id) => document.getElementById(id);
  for (let i = 0; i < 100 && $("main").hidden; i++) await new Promise((r) => setTimeout(r, 50)); // popup pas encore prêt
  $("output").textContent = ""; // un brouillon réaffiché ne doit pas passer pour une réponse
  $("input").value = text;
  $("input").dispatchEvent(new Event("input"));
  const t0 = performance.now();
  $("fix").click();
  await new Promise((r) => setTimeout(r, 30));
  while (document.body.classList.contains("busy")) await new Promise((r) => setTimeout(r, 25));
  return {
    ms: Math.round(performance.now() - t0),
    output: $("output").textContent,
    status: $("status").textContent,
    statusError: $("status").classList.contains("error"),
    changes: document.querySelectorAll(".change").length,
    reviewText: $("changes").textContent,
    fondu: $("output").classList.contains("arrive"),
    quota: !$("quota").hidden,
    fixText: $("fix").textContent,
    fixDisabled: $("fix").disabled,
    calls: window.__calls ? [...window.__calls] : [],
  };
}

// --- Scénarios ---

const results = [];
function check(browser, scenario, ok, detail = "") {
  results.push({ browser, scenario, ok: !!ok, detail });
  console.log(`  ${ok ? "✔" : "✘"} ${scenario}${detail ? ` — ${detail}` : ""}`);
}

const TEXTS = [
  "je suis aller au marcher hier et j'ai acheter des pomme.",
  "Bonjour,\n\npouvez vous m'envoyer le rapport ?\n\nmerci d'avance",
  "salut, tu pourra me dire si t'es dispo demain ? on se voit a 14h",
  "Les dossier que vous m'avez envoyer sont incomplet.",
  "Hi Anna,\n\ni has sent you the files yesterday.\n\nthanks",
];

async function suite(b) {
  const n = b.name;
  // Quota gratuit : 15 requêtes par minute et par modèle (mesuré le 2026-12-09). Une pause entre deux scénarios
  // reproduit un usage réel ; sans elle, le banc épuise le quota et teste… le bandeau de quota.
  const reset = async (fault = null) => {
    await sleep(Number(process.env.PACE) || 4000);
    await b.goto("popup.html");
    await b.js(installFaults);
    await b.js((f) => { window.__fault = f; }, fault);
  };
  const pageErrors = async () => [...b.errors.splice(0), ...((await b.js(() => window.__errors || []).catch(() => [])) || [])];

  // 1. Sans clé
  await b.goto("popup.html");
  await b.js(() => chrome.storage.local.clear());
  await b.goto("popup.html");
  await sleep(800); // le popup lit ses réglages (storage) avant d'afficher l'un des deux écrans
  const nokey = await b.js(() => ({ nokey: !document.getElementById("nokey").hidden, main: !document.getElementById("main").hidden,
    btn: document.getElementById("setup").textContent, lang: document.documentElement.lang }));
  check(n, "Sans clé : écran d'accueil affiché", nokey.nokey && !nokey.main, `bouton « ${nokey.btn} »`);

  // 2. Pages annexes sans erreur
  for (const p of ["tuto.html", "bilan.html", "popup.html?fenetre"]) {
    await b.goto(p);
    await sleep(300);
    const errs = await pageErrors();
    check(n, `Page ${p} chargée sans erreur`, !errs.length, errs.join(" | "));
  }
  const win = await b.js(() => ({ fenetre: document.body.classList.contains("fenetre"), opt: !document.getElementById("clearOnBlurOpt").hidden }));
  check(n, "Fenêtre détachée : mise en page et option dédiées", win.fenetre && win.opt);

  // 3. Vérification de clé (tutoriel) : vraie clé acceptée, fausse refusée en français
  await b.goto("tuto.html");
  const keyOk = await b.js(async (k) => { try { await checkKey(k); return "ok"; } catch (e) { return e.message; } }, KEY);
  check(n, "Tutoriel : vraie clé acceptée", keyOk === "ok", keyOk === "ok" ? "" : keyOk);
  const keyBad = await b.js(async () => { try { await checkKey("cle-invalide-pour-les-tests"); return "acceptée"; } catch (e) { return e.message; } });
  check(n, "Tutoriel : fausse clé refusée avec un message français", /clé/i.test(keyBad), keyBad);

  // 4. Corrections réelles
  await b.js((k) => chrome.storage.local.set({ apiKey: k }), KEY);
  const times = [];
  for (const [i, text] of TEXTS.entries()) {
    await reset();
    const r = await b.js(runFix, text);
    times.push(r.ms);
    const ok = r.output && !r.statusError && /^[A-Z]/.test(r.output) && r.fondu && r.output.split("\n").length === text.split("\n").length;
    check(n, `Correction réelle ${i + 1}`, ok, `${r.ms} ms, ${r.changes} correction(s), modèle ${r.calls.join(" + ")} → « ${r.output.replace(/\n/g, "⏎").slice(0, 60)} »`);
  }

  // 5. Explication au survol
  await reset();
  await b.js(runFix, TEXTS[0]);
  const why = await b.js(async () => {
    const btn = document.querySelector(".change");
    if (!btn) return "aucune correction";
    // Textes d'attente lus dans la page (Firefox ne laisse pas le pilote appeler t(), une constante de la page).
    const hint = document.getElementById("why").textContent, searching = chrome.i18n.getMessage("searchingRule");
    btn.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    const t0 = Date.now();
    while (Date.now() - t0 < 12000) {
      const txt = document.getElementById("why").textContent;
      if (txt && txt !== searching && txt !== hint) return txt;
      await new Promise((r) => setTimeout(r, 100));
    }
    return "délai dépassé";
  });
  check(n, "Explication de la règle au survol", why && !/délai|aucune|Erreur/.test(why), why);
  await sleep(1500); // laisse le classement (bilan) s'enregistrer
  const stats = await b.js(async () => (await chrome.storage.local.get("stats")).stats);
  check(n, "Bilan : correction comptée", stats && Object.values(stats).some((d) => d.textes > 0));

  // 6. Reformulation pro et décontractée
  for (const casual of [false, true]) {
    await reset();
    await b.js((c) => { document.getElementById("rephrase").click(); if (c) document.getElementById("casual").click(); }, casual);
    const r = await b.js(runFix, "hey, juste pour te dire que la réu elle est décalé à demain, tu me dis si ça te va");
    check(n, `Reformulation ${casual ? "décontractée" : "pro"}`, r.output && !r.statusError, `${r.ms} ms → « ${r.output.slice(0, 70)} »${r.status ? ` / statut « ${r.status} »` : ""}`);
    await b.js(() => chrome.storage.local.set({ rephrase: false, casual: false }));
  }

  // 7. Course : le premier modèle tarde 5 s, un autre doit répondre bien avant
  await reset("slow-first");
  let r = await b.js(runFix, TEXTS[3]);
  check(n, "Course : premier modèle lent, réponse d'un autre", r.output && r.ms < 4500 && r.calls.length >= 2, `${r.ms} ms, appels ${r.calls.join(" → ")}${r.status ? ` / « ${r.status} »` : ""}`);

  // 8. Quota sur un modèle : bascule invisible
  await reset("quota-first");
  r = await b.js(runFix, TEXTS[3]);
  check(n, "Quota sur un modèle : bascule sans bandeau", r.output && !r.quota && !r.statusError, `${r.ms} ms, appels ${r.calls.join(" → ")}`);
  await b.js(() => chrome.storage.local.remove(["models", "quota"]));

  // 9. Réseau coupé (vraie erreur du navigateur)
  await reset("network");
  r = await b.js(runFix, TEXTS[0]);
  check(n, "Réseau coupé : message français, jamais « Failed to fetch »", r.statusError && /joindre Gemini|connexion/i.test(r.status) && !/fetch|NetworkError/i.test(r.status), `${r.ms} ms, « ${r.status} »`);
  await b.js(() => chrome.storage.local.remove(["models", "quota"]));

  // 10. Aucun modèle ne répond : message « trop lent » au plus tard vers 10 s
  await reset("hang");
  r = await b.js(runFix, TEXTS[0]);
  check(n, "Aucune réponse : message français avant 11 s", r.statusError && /trop de temps/.test(r.status) && r.ms < 11000, `${r.ms} ms, « ${r.status} »`);
  await b.js(() => chrome.storage.local.remove(["models", "quota"]));

  // 11. Quota partout : bandeau et compte à rebours
  await reset("quota-all");
  r = await b.js(runFix, TEXTS[0]);
  check(n, "Quota partout : bandeau et compte à rebours", r.quota && r.fixDisabled && /\d/.test(r.fixText), `bouton « ${r.fixText} »`);
  await b.js(() => chrome.storage.local.remove(["models", "quota"]));

  // 12. Clé invalide : message français, pas d'autres modèles essayés
  await b.js(() => chrome.storage.local.set({ apiKey: "cle-invalide-pour-les-tests" }));
  await reset();
  r = await b.js(runFix, TEXTS[0]);
  // Classement vide (effacé plus haut) : deux modèles partent ensemble pour être mesurés ; le 3e ne doit jamais partir.
  check(n, "Clé invalide : message français, arrêt immédiat", r.statusError && /clé/i.test(r.status) && r.calls.length <= 2 && r.ms < 3000, `« ${r.status} », appels ${r.calls.length}, ${r.ms} ms`);
  await b.js((k) => chrome.storage.local.set({ apiKey: k }), KEY);

  // 13. Clic droit « Corriger avec Coquille » : le texte en attente part tout seul à l'ouverture
  await b.js(() => chrome.storage.session.set({ pending: "il faut que tu vienne demain" }));
  await b.goto("popup.html");
  const auto = await b.js(async () => {
    const t0 = Date.now();
    while (Date.now() - t0 < 12000) {
      const out = document.getElementById("output").textContent;
      if (out && !document.body.classList.contains("busy")) return { input: document.getElementById("input").value, out };
      await new Promise((r) => setTimeout(r, 100));
    }
    return { input: document.getElementById("input").value, out: "" };
  });
  check(n, "Clic droit : texte repris et corrigé à l'ouverture", auto.input.includes("vienne") && /viennes/.test(auto.out), `« ${auto.out} »`);

  // 14. Brouillon conservé à la réouverture
  await b.goto("popup.html");
  const draft = await b.js(() => ({ input: document.getElementById("input").value, out: document.getElementById("output").textContent }));
  check(n, "Brouillon et résultat retrouvés à la réouverture", draft.input.includes("vienne") && draft.out.length > 0);

  // 15. Rafale : 10 corrections d'affilée (vitesse réelle)
  await reset();
  const burst = [];
  for (let i = 0; i < 10; i++) {
    await sleep(5000); // un utilisateur rapide : une correction toutes les 5 s
    const x = await b.js(runFix, TEXTS[i % TEXTS.length] + (i > 4 ? " " : ""));
    burst.push(x.statusError || x.quota || !x.output ? Infinity : x.ms);
    if (process.env.DEBUG) console.log("    ", x.ms, x.fixDisabled, x.fixText, x.status, x.quota, x.calls.length, x.output.slice(0, 40));
  }
  const sorted = [...burst].sort((a, b) => a - b);
  const med = sorted[5], max = sorted[9], failed = burst.filter((x) => x === Infinity).length;
  check(n, "Rafale de 10 corrections : médiane < 2 s, aucune > 10 s, aucun échec", med < 2000 && max < 10000 && !failed,
    `médiane ${med} ms, max ${max} ms, échecs ${failed}, toutes : ${burst.join(" / ")}`);
  times.push(...burst.filter(Number.isFinite));

  // 16. Classement des modèles mémorisé
  const models = await b.js(async () => (await chrome.storage.local.get("models")).models);
  check(n, "Classement des modèles enregistré", models && Object.values(models).some((m) => m.ms > 0),
    Object.entries(models || {}).map(([m, s]) => `${m.replace("gemini-", "")} ${s.ms ?? "-"} ms`).join(", "));

  // 17. Vrai popup de la barre d'outils (Chrome et Edge)
  if (b.realPopup) {
    try {
      const pop = await b.realPopup();
      await pop.evaluate(installFaults);
      const x = await pop.evaluate(runFix, TEXTS[1]);
      check(n, "Vrai popup (bouton de la barre) : correction", x.output && !x.statusError && x.ms > 150, `${x.ms} ms → « ${x.output.slice(0, 50)} » ${x.status}`);
    } catch (e) {
      check(n, "Vrai popup (bouton de la barre) : correction", false, e.message.slice(0, 120));
    }
  }

  const errs = await pageErrors();
  check(n, "Aucune erreur JavaScript pendant les tests", !errs.length, errs.slice(0, 3).join(" | "));
  return times;
}

(async () => {
  const wanted = process.argv.slice(2).length ? process.argv.slice(2) : ["chrome", "edge", "firefox"];
  const summary = {};
  for (const [i, name] of wanted.entries()) {
    if (i) await sleep(70000); // même clé pour tous : le quota par minute du navigateur précédent doit se reposer
    console.log(`\n=== ${name} ===`);
    let b;
    try {
      b = name === "firefox" ? await firefox()
        : await chromium(name, name === "edge" ? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" : "C:/Program Files/Google/Chrome/Application/chrome.exe");
      const times = await suite(b);
      const s = [...times].sort((x, y) => x - y);
      summary[name] = { n: s.length, med: s[Math.floor(s.length / 2)], max: s.at(-1) };
    } catch (e) {
      check(name, "Exécution de la suite", false, e.stack?.split("\n").slice(0, 3).join(" ") || e.message);
    }
    await b?.close().catch(() => {});
  }
  const ko = results.filter((r) => !r.ok);
  let md = `# Tests navigateurs Coquille 1.4 (${new Date().toLocaleString("fr-FR")})\n\n`;
  md += `${results.length - ko.length}/${results.length} réussis.\n\n| Navigateur | Corrections mesurées | Médiane | Pire cas |\n|---|---|---|---|\n`;
  for (const [nm, s] of Object.entries(summary)) md += `| ${nm} | ${s.n} | ${s.med} ms | ${s.max} ms |\n`;
  md += `\n| Navigateur | Scénario | Résultat | Détail |\n|---|---|---|---|\n`;
  for (const r of results) md += `| ${r.browser} | ${r.scenario} | ${r.ok ? "✔" : "✘"} | ${r.detail.replace(/\|/g, "/").replace(/\n/g, " ")} |\n`;
  fs.writeFileSync(path.join(__dirname, "rapport.md"), md);
  console.log(`\n${results.length - ko.length}/${results.length} réussis. Rapport : e2e/rapport.md`);
  console.log(summary);
  process.exit(ko.length ? 1 : 0);
})();

