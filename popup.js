const $ = (id) => document.getElementById(id);

function setStatus(msg, isError = false) {
  $("status").textContent = msg;
  $("status").classList.toggle("error", isError);
}

let apiKey = "";
let corrected = "";

// popup.html?fenetre : Coquille ouverte dans sa propre fenêtre (bouton Détacher). Firefox Android n'a pas de fenêtres.
const DETACHED = location.search === "?fenetre";
document.body.classList.toggle("fenetre", DETACHED);
$("detach").hidden = DETACHED || !chrome.windows;

// Ouvre une page de l'extension dans un onglet. Depuis la fenêtre détachée, le navigateur peut être réduit :
// on le ramène devant (focused suffit dans Chrome ; Firefox laisse parfois la fenêtre réduite, d'où state normal).
async function openPage(url) {
  if (!DETACHED) return chrome.tabs.create({ url }).then(() => window.close());
  // Fenêtre détachée : l'onglet va dans la dernière fenêtre normale du navigateur (s'il n'y en a plus, il en ouvre une).
  // Firefox ignore windowTypes ici et peut renvoyer la fenêtre Coquille elle-même : on vérifie le type.
  const last = await chrome.windows.getLastFocused({ windowTypes: ["normal"] }).catch(() => null);
  const browser = last?.type === "normal" ? last : (await chrome.windows.getAll({ windowTypes: ["normal"] }))[0];
  const tab = await chrome.tabs.create(browser ? { url, windowId: browser.id } : { url });
  // Firefox ne sort pas une fenêtre réduite avec focused seul : on lit l'état d'abord.
  const win = await chrome.windows.get(tab.windowId);
  await chrome.windows.update(win.id, win.state === "minimized" ? { state: "normal", focused: true } : { focused: true });
}

const openTuto = (hash = "") => openPage("tuto.html" + hash);

const fixLabel = () => t($("rephrase").checked ? "popupRephrase" : "popupFix");
function applyMode() {
  const on = $("rephrase").checked;
  document.body.classList.toggle("rephrase", on);
  $("modeRow").classList.toggle("on", on);
  $("toneRow").classList.toggle("on", $("casual").checked);
  $("toneRow").hidden = !on; // le ton ne concerne que la reformulation
  $("modeNote").hidden = !on;
  if (!$("fix").disabled) $("fix").textContent = fixLabel(); // pendant le compte à rebours, le bouton garde son délai
}

// Le brouillon va dans storage.session : il survit à la fermeture du popup, pas à celle du navigateur (rien sur le disque).
// Il est gardé par défaut ; l'option « Garder le texte » le coupe.
const saveDraft = (data) => $("keepDraft").checked && chrome.storage.session.set(data);

Promise.all([
  chrome.storage.local.get(["apiKey", "quota", "autoCopy", "keepDraft", "trackStats", "keepHistory", "rephrase", "casual", "clearOnBlur"]),
  chrome.storage.session.get(["draftInput", "draftResult", "pending", "winId"]),
]).then(async ([{ apiKey: k, quota, autoCopy, keepDraft, trackStats, keepHistory, rephrase, casual, clearOnBlur }, { draftInput, draftResult, pending, winId }]) => {
  // Une seule Coquille à la fois : si la fenêtre détachée existe, Alt + C ou le clic droit la ramènent devant.
  // Le texte du clic droit (pending) reste en attente : la fenêtre le prend (voir storage.onChanged plus bas).
  if (!DETACHED && winId && await chrome.windows.update(winId, { focused: true }).then(() => true, () => false)) return window.close();
  apiKey = k || "";
  $("main").hidden = !apiKey;
  $("nokey").hidden = !!apiKey;
  $("autoCopy").checked = autoCopy !== false; // toutes les options sont cochées par défaut
  $("keepDraft").checked = keepDraft !== false;
  $("trackStats").checked = trackStats !== false;
  $("keepHistory").checked = keepHistory !== false;
  $("rephrase").checked = rephrase === true; // Correction par défaut
  $("casual").checked = casual === true; // ton professionnel par défaut
  $("clearOnBlur").checked = clearOnBlur === true; // décochée par défaut : elle efface le texte
  applyMode();
  // Brouillon passé à la fenêtre détachée même sans « Garder le texte » : il est lu, puis effacé.
  if (!$("keepDraft").checked) chrome.storage.session.remove(["draftInput", "draftResult"]);
  if (pending) {
    // Clic droit « Corriger avec Coquille » : le texte sélectionné remplace le brouillon.
    draftInput = pending;
    draftResult = null;
    chrome.storage.session.remove(["pending", "draftResult"]);
    saveDraft({ draftInput });
  }
  if (draftInput) $("input").value = draftInput;
  if (draftResult) {
    corrected = draftResult.corrected;
    $("output").textContent = corrected;
    $("review").hidden = false;
    showReview(draftResult.original, draftResult.items, draftResult.rephrase);
    setStatus(t("statusClickCopy"));
  }
  (apiKey ? $("input") : $("setup")).focus();
  if (quota?.until > Date.now()) showQuota(quota); // le compte à rebours survit à la fermeture du popup
  if (pending && apiKey) fix(); // pendant un quota, fix() ne fait rien : le texte attend le compte à rebours
});

$("input").addEventListener("input", () => saveDraft({ draftInput: $("input").value }));
$("autoCopy").addEventListener("change", () => chrome.storage.local.set({ autoCopy: $("autoCopy").checked }));
$("keepDraft").addEventListener("change", () => {
  const keep = $("keepDraft").checked;
  chrome.storage.local.set({ keepDraft: keep });
  if (!keep) return chrome.storage.session.remove(["draftInput", "draftResult"]);
  saveDraft({ draftInput: $("input").value });
  if (corrected && review) saveDraft({ draftResult: { original: review.original, corrected, items: review.items, rephrase: review.rephrase } });
});
// Changer de mode ne relance pas l'appel : la correction affichée reste, le prochain clic utilise le nouveau mode.
$("rephrase").addEventListener("change", () => {
  chrome.storage.local.set({ rephrase: $("rephrase").checked });
  applyMode();
});
$("casual").addEventListener("change", () => {
  chrome.storage.local.set({ casual: $("casual").checked });
  applyMode();
});

// Détacher : la fenêtre est créée par background.js, car ce popup se ferme dès qu'elle prend le focus.
$("detach").addEventListener("click", async () => {
  const draftResult = corrected && review && { original: review.original, corrected, items: review.items, rephrase: review.rephrase };
  await chrome.storage.session.set({ draftInput: $("input").value, draftResult: draftResult || null });
  await chrome.runtime.sendMessage("detach");
  window.close();
});

if (DETACHED) {
  // « Vider la saisie quand je quitte la fenêtre » : au retour, on colle directement le texte suivant.
  // Pas pendant une correction : le résultat (et sa copie automatique) serait perdu.
  // La fenêtre ne se ferme plus d'elle-même : « Garder le texte » n'y a pas de sens, cette option le remplace.
  $("clearOnBlurOpt").hidden = false;
  $("keepDraftOpt").hidden = true;
  $("clearOnBlur").addEventListener("change", () => chrome.storage.local.set({ clearOnBlur: $("clearOnBlur").checked }));
  addEventListener("blur", () => {
    if ($("clearOnBlur").checked && !document.body.classList.contains("busy")) clearAll();
  });
  addEventListener("focus", () => $("input").focus()); // Ctrl + V fonctionne dès le retour dans la fenêtre

  // Clic droit pendant que la fenêtre est ouverte : le texte arrive ici et la correction part.
  chrome.storage.onChanged.addListener((changes, area) => {
    const text = area === "session" && changes.pending?.newValue;
    if (!text || !apiKey) return;
    chrome.storage.session.remove(["pending", "draftResult"]);
    $("input").value = text;
    saveDraft({ draftInput: text });
    fix();
  });

  // Taille bornée, jamais agrandie en plein écran ; taille et position retrouvées à la prochaine ouverture.
  const LIMITS = { minWidth: 380, maxWidth: 760, minHeight: 480, maxHeight: 940 };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const saveBounds = () => chrome.storage.local.set({ winBounds: { left: screenX, top: screenY, width: outerWidth, height: outerHeight } });
  let resizeTimer = null;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(async () => {
      const win = await chrome.windows.getCurrent();
      if (win.state === "minimized") return;
      if (win.state !== "normal") return chrome.windows.update(win.id, { state: "normal" }); // agrandie ou plein écran : retour à la taille d'avant
      const width = clamp(win.width, LIMITS.minWidth, LIMITS.maxWidth), height = clamp(win.height, LIMITS.minHeight, LIMITS.maxHeight);
      if (width !== win.width || height !== win.height) await chrome.windows.update(win.id, { width, height });
      saveBounds();
    }, 200);
  });
  // shortcut: un simple déplacement n'a pas d'évènement, la position est donc enregistrée à la fermeture.
  addEventListener("pagehide", saveBounds);
}

// Bilan : tout reste dans storage.local, sur cet ordinateur. Compteurs par jour et par règle, 5 exemples par règle.
async function recordStats(changes, explanations) {
  const { stats = {}, examples = {} } = await chrome.storage.local.get(["stats", "examples"]);
  const day = (stats[new Date().toLocaleDateString("sv")] ||= { textes: 0, fautes: {} }); // "sv" donne AAAA-MM-JJ, heure locale
  day.textes++;
  explanations.forEach(({ rule }, i) => {
    if (!rule) return;
    day.fautes[rule] = (day.fautes[rule] || 0) + 1;
    examples[rule] = [{ from: changes[i].from.trim(), to: changes[i].to.trim(), date: Date.now() }, ...(examples[rule] || [])].slice(0, 5);
  });
  await chrome.storage.local.set({ stats, examples });
}

async function recordHistory(original, corrected) {
  const { history = [] } = await chrome.storage.local.get("history");
  await chrome.storage.local.set({ history: [{ date: Date.now(), original, corrected }, ...history].slice(0, 20) });
}

$("trackStats").addEventListener("change", () => chrome.storage.local.set({ trackStats: $("trackStats").checked }));
$("keepHistory").addEventListener("change", () => {
  const keep = $("keepHistory").checked;
  chrome.storage.local.set({ keepHistory: keep });
  if (!keep) chrome.storage.local.remove("history"); // l'historique contient les textes entiers : décocher les efface
});
$("bilan").addEventListener("click", () => openPage("bilan.html"));

$("optionsToggle").addEventListener("click", () => {
  const open = $("options").hidden;
  $("options").hidden = !open;
  $("optionsToggle").setAttribute("aria-expanded", open);
});

$("clear").addEventListener("click", clearAll);
function clearAll() {
  chrome.storage.session.remove(["draftInput", "draftResult"]);
  $("input").value = "";
  corrected = "";
  review = null;
  $("output").textContent = "";
  $("review").hidden = true;
  setStatus("");
  $("input").focus();
}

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
  $("quotaTitle").textContent = t(daily ? "quotaTitleDaily" : "quotaTitle");
  // La barre reprend là où elle en était, même après réouverture du popup.
  $("quotaBar").style.animationDuration = `${until - start}ms`;
  $("quotaBar").style.animationDelay = `${start - Date.now()}ms`;
  const tick = () => {
    const left = Math.ceil((until - Date.now()) / 1000);
    if (left <= 0) return endQuota();
    $("quotaText").textContent = t(daily ? "quotaTextDaily" : "quotaText", formatDelay(left));
    $("fix").disabled = true;
    $("fix").textContent = t("retryIn", formatDelay(left));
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
  $("fix").textContent = t("retry");
  setStatus(t("quotaBack"));
}

// Le lien Soutenir mène à la page du site : la plateforme de dons peut changer sans republier l'extension.
document.querySelectorAll("[data-soutien]").forEach((a) => { a.href = chrome.runtime.getManifest().homepage_url + t("supportPage"); });

$("setup").addEventListener("click", () => openTuto());
$("settings").addEventListener("click", () => openTuto("#coller"));

// Panneau des corrections. Les explications sont demandées en un seul appel, au premier survol.
let review = null; // { original, items, changes, rephrase, explanations: Promise | null }

// En mode Reformulation, les changements sont montrés mais pas expliqués : ce ne sont pas des fautes.
function showReview(original, items, rephrase = false) {
  const changes = items.filter((it) => typeof it === "object");
  review = { original, items, changes, rephrase, explanations: null };
  $("review").classList.remove("loading");
  $("why").hidden = false;
  if (!changes.length) {
    $("why").hidden = true;
    $("changes").textContent = t(rephrase ? "noRephrase" : "noMistakes");
    return;
  }
  $("why").textContent = t(rephrase ? "rephraseHint" : "hoverHint");
  $("changes").replaceChildren(...items.map((it) => {
    if (typeof it === "string") return document.createTextNode(it);
    const btn = document.createElement("button");
    btn.className = "change";
    btn.dataset.index = changes.indexOf(it);
    btn.setAttribute("aria-label", t(rephrase ? "changeLabelRephrase" : "changeLabel", it.from.trim() || t("changeAdded"), it.to.trim() || t("changeRemoved")));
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
  // Règles déjà là : affichage direct. Sans message intermédiaire, la hauteur du popup ne change pas d'un survol
  // à l'autre (Firefox redessinait le popup en blanc à chaque changement de hauteur).
  if (current.texts) return ($("why").textContent = current.texts[btn.dataset.index].text);
  $("why").textContent = t("searchingRule"); // reste affiché tant que la demande lancée après la correction n'a pas répondu
  current.explanations ||= explain(current.original, current.changes, apiKey);
  try {
    const texts = (current.texts = await current.explanations);
    if (review === current && btn.classList.contains("active")) $("why").textContent = texts[btn.dataset.index].text;
  } catch (e) {
    current.explanations = null; // nouvel essai au prochain survol
    if (review === current) $("why").textContent = e.retryAfter ? t("quotaExplain") : e.message;
    if (e.retryAfter && !quotaTimer) startQuota(e);
  }
}

for (const type of ["mouseover", "focusin"]) {
  $("changes").addEventListener(type, (e) => {
    const btn = e.target.closest(".change");
    if (btn && !btn.classList.contains("active") && !review.rephrase) explainChange(btn);
  });
}

async function fix() {
  const text = $("input").value.trim();
  if (quotaTimer) return; // Ctrl+Entrée pendant le compte à rebours
  if (!text) return $("input").focus();
  const rephrase = $("rephrase").checked;
  $("fix").disabled = true;
  document.body.classList.add("busy");
  corrected = "";
  review = null;
  $("output").textContent = "";
  $("review").hidden = false;
  $("review").classList.add("loading");
  $("changes").textContent = t(rephrase ? "rephrasing" : "searchingMistakes");
  $("why").hidden = true;
  setStatus("");
  $("allowCopy").hidden = true;
  chrome.storage.session.remove("draftResult"); // si cette correction échoue, l'ancienne ne doit pas revenir
  try {
    const tone = rephrase ? ($("casual").checked ? "casual" : "pro") : null;
    // Réponse complète d'un coup, affichée en fondu ; corrections et copie tout de suite. Les règles sont demandées dans la foulée,
    // sans attendre le survol (en général prêtes avant qu'on y arrive). Un échec (quota, réseau) est traité au survol.
    corrected = await correct(text, apiKey, tone);
    $("output").textContent = corrected;
    $("output").classList.remove("arrive");
    void $("output").offsetWidth; // relance le fondu à chaque correction
    $("output").classList.add("arrive");
    const items = rephrase ? mergeClose(toChanges(diffWords(text, corrected))) : toChanges(diffWords(text, corrected));
    showReview(text, items, rephrase);
    // Long texte : la correction arrive sous le pli. On y descend, même quand elle est déjà copiée.
    $("review").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    const current = review;
    const { changes } = current;
    const explanations = changes.length && !rephrase ? explain(text, changes, apiKey) : null;
    current.explanations = explanations;
    explanations?.then((texts) => { current.texts = texts; }, () => {});
    saveDraft({ draftResult: { original: text, corrected, items, rephrase } });
    if ($("keepHistory").checked) recordHistory(text, corrected);
    if ($("autoCopy").checked) copy(true);
    else setStatus(t("statusClickCopy"));
    // Sans classement (quota, réseau), le texte n'est pas compté : la moyenne de fautes par texte reste juste.
    // Une reformulation n'est jamais comptée : ce ne sont pas des fautes.
    if ($("trackStats").checked && !rephrase) (explanations || Promise.resolve([])).then((ex) => recordStats(changes, ex)).catch(() => {});
    $("fix").textContent = fixLabel();
  } catch (e) {
    $("output").textContent = "";
    $("review").hidden = true;
    if (e.retryAfter) startQuota(e);
    else setStatus(e.message, true);
  } finally {
    if (!quotaTimer) $("fix").disabled = false;
    document.body.classList.remove("busy");
    // Fenêtre quittée pendant la correction : on vide maintenant, ce qui n'a pas pu se faire au départ du focus.
    if (DETACHED && $("clearOnBlur").checked && !document.hasFocus()) clearAll();
  }
}

$("fix").addEventListener("click", fix);
$("input").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.ctrlKey) fix();
});

async function copy(auto = false) {
  if (!corrected) return;
  try {
    await navigator.clipboard.writeText(corrected);
  } catch {
    if (!auto) return setStatus(t("copyFailed"), true);
    // Firefox refuse une copie qui n'arrive pas juste après un clic, sauf avec clipboardWrite.
    // Permission optionnelle : obligatoire, Chrome afficherait un avertissement et désactiverait l'extension à la mise à jour.
    const granted = await chrome.permissions.contains({ permissions: ["clipboardWrite"] });
    $("allowCopy").hidden = granted;
    return setStatus(granted
      ? t("autoCopyRefused")
      : t("autoCopyAsk"));
  }
  $("output").classList.remove("copied");
  void $("output").offsetWidth; // relance l'animation à chaque copie
  $("output").classList.add("copied");
  setStatus(t("copied"));
}

$("output").addEventListener("click", () => copy());

// Demandée pendant un clic, comme l'exige le navigateur. Firefox peut fermer le popup pendant sa question : l'accord reste acquis.
$("allowCopy").addEventListener("click", async () => {
  if (!(await chrome.permissions.request({ permissions: ["clipboardWrite"] }))) return setStatus(t("autoCopyDenied"));
  $("allowCopy").hidden = true;
  await copy();
  setStatus(t("autoCopyGranted"));
});
$("output").addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); copy(); }
});
