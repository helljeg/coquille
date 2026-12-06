const $ = (id) => document.getElementById(id);

function setStatus(msg, isError = false) {
  $("status").textContent = msg;
  $("status").classList.toggle("error", isError);
}

let apiKey = "";
let corrected = "";

function openTuto(hash = "") {
  chrome.tabs.create({ url: "tuto.html" + hash });
  window.close();
}

chrome.storage.local.get(["apiKey", "quota"]).then(({ apiKey: k, quota }) => {
  apiKey = k || "";
  $("main").hidden = !apiKey;
  $("nokey").hidden = !!apiKey;
  (apiKey ? $("input") : $("setup")).focus();
  if (quota?.until > Date.now()) showQuota(quota); // le compte à rebours survit à la fermeture du popup
});

// Quota atteint : bandeau, compte à rebours sur le bouton, puis retour à la normale.
let quotaTimer = null;

const formatDelay = (s) =>
  s < 60 ? `${s} s`
  : s < 3600 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`
  : `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")} min`;

function startQuota(err) {
  const quota = { start: Date.now(), until: Date.now() + err.retryAfter * 1000, daily: !!err.daily };
  chrome.storage.local.set({ quota });
  showQuota(quota);
  setStatus("");
}

function showQuota({ start, until, daily }) {
  clearInterval(quotaTimer);
  $("quota").hidden = false;
  $("quotaTitle").textContent = daily ? "Quota gratuit du jour atteint" : "Quota gratuit atteint";
  // La barre reprend là où elle en était, même après réouverture du popup.
  $("quotaBar").style.animationDuration = `${until - start}ms`;
  $("quotaBar").style.animationDelay = `${start - Date.now()}ms`;
  const tick = () => {
    const left = Math.ceil((until - Date.now()) / 1000);
    if (left <= 0) return endQuota();
    $("quotaText").textContent = daily
      ? `Google renouvelle le quota chaque jour vers 9 h. Nouvel essai dans ${formatDelay(left)}.`
      : `Google limite le nombre de corrections par minute. Nouvel essai dans ${formatDelay(left)}.`;
    $("fix").disabled = true;
    $("fix").textContent = `Réessayer dans ${formatDelay(left)}`;
  };
  tick();
  quotaTimer = setInterval(tick, 1000);
}

function endQuota() {
  clearInterval(quotaTimer);
  quotaTimer = null;
  chrome.storage.local.remove("quota");
  $("quota").hidden = true;
  $("fix").disabled = false;
  $("fix").textContent = "Réessayer";
  setStatus("Le quota est rétabli : vous pouvez relancer la correction.");
}

// Le lien Soutenir mène à la page du site : la plateforme de dons peut changer sans republier l'extension.
document.querySelectorAll("[data-soutien]").forEach((a) => { a.href = chrome.runtime.getManifest().homepage_url + "#soutenir"; });

$("setup").addEventListener("click", () => openTuto());
$("settings").addEventListener("click", () => openTuto("#coller"));

// Panneau des corrections. Les explications sont demandées en un seul appel, au premier survol.
let review = null; // { original, changes, explanations: Promise | null }

function showReview(original, items) {
  const changes = items.filter((it) => typeof it === "object");
  review = { original, changes, explanations: null };
  $("review").classList.remove("loading");
  if (!changes.length) {
    $("changes").textContent = "Aucune faute : le texte était déjà correct.";
    return;
  }
  $("why").hidden = false;
  $("why").textContent = "Survolez une correction pour voir la règle.";
  $("changes").replaceChildren(...items.map((it) => {
    if (typeof it === "string") return document.createTextNode(it);
    const btn = document.createElement("button");
    btn.className = "change";
    btn.dataset.index = changes.indexOf(it);
    btn.setAttribute("aria-label", `${it.from.trim() || "ajout"} corrigé en ${it.to.trim() || "suppression"}`);
    for (const [tag, text] of [["del", it.from], ["ins", it.to]]) {
      if (!text) continue;
      const el = document.createElement(tag);
      el.textContent = text;
      btn.append(el);
    }
    return btn;
  }));
}

async function explainChange(btn) {
  document.querySelectorAll(".change.active").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  const current = review;
  if (!current.explanations) {
    $("why").textContent = "Recherche de la règle…";
    current.explanations = explain(current.original, current.changes, apiKey);
  }
  try {
    const texts = await current.explanations;
    if (review === current && btn.classList.contains("active")) $("why").textContent = texts[btn.dataset.index];
  } catch (e) {
    current.explanations = null; // nouvel essai au prochain survol
    if (review === current) $("why").textContent = e.retryAfter ? "Quota atteint : les explications reviendront après le compte à rebours." : e.message;
    if (e.retryAfter && !quotaTimer) startQuota(e);
  }
}

for (const type of ["mouseover", "focusin"]) {
  $("changes").addEventListener(type, (e) => {
    const btn = e.target.closest(".change");
    if (btn && !btn.classList.contains("active")) explainChange(btn);
  });
}

async function fix() {
  const text = $("input").value.trim();
  if (quotaTimer) return; // Ctrl+Entrée pendant le compte à rebours
  if (!text) return $("input").focus();
  $("fix").disabled = true;
  document.body.classList.add("busy");
  corrected = "";
  review = null;
  $("output").textContent = "";
  $("review").hidden = false;
  $("review").classList.add("loading");
  $("changes").textContent = "Recherche des fautes…";
  $("why").hidden = true;
  setStatus("");
  try {
    corrected = await correct(text, apiKey, (partial) => { $("output").textContent = partial.trimStart(); });
    $("output").textContent = corrected;
    showReview(text, toChanges(diffWords(text, corrected)));
    $("fix").textContent = "Corriger";
    setStatus("Cliquez sur la phrase corrigée pour la copier.");
  } catch (e) {
    $("output").textContent = "";
    $("review").hidden = true;
    if (e.retryAfter) startQuota(e);
    else setStatus(e.message, true);
  } finally {
    if (!quotaTimer) $("fix").disabled = false;
    document.body.classList.remove("busy");
  }
}

$("fix").addEventListener("click", fix);
$("input").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.ctrlKey) fix();
});

async function copy() {
  if (!corrected) return;
  try {
    await navigator.clipboard.writeText(corrected);
  } catch {
    return setStatus("Copie impossible : sélectionnez le texte puis Ctrl + C.", true);
  }
  $("output").classList.remove("copied");
  void $("output").offsetWidth; // relance l'animation à chaque copie
  $("output").classList.add("copied");
  setStatus("Copié dans le presse-papiers.");
}

$("output").addEventListener("click", copy);
$("output").addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); copy(); }
});
