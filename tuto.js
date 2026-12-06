const $ = (id) => document.getElementById(id);
const steps = [...document.querySelectorAll("[data-step]")];
const dots = [...document.querySelectorAll(".progress button")];
let current = 0;

function go(i, moveFocus = true) {
  current = Math.max(0, Math.min(steps.length - 1, i));
  steps.forEach((s, k) => {
    s.hidden = k !== current;
    s.classList.toggle("enter", k === current && moveFocus);
  });
  dots.forEach((d, k) => {
    d.classList.toggle("done", k < current);
    if (k === current) d.setAttribute("aria-current", "step");
    else d.removeAttribute("aria-current");
  });
  $("count").textContent = `Étape ${current + 1} sur ${steps.length}`;
  $("prev").disabled = current === 0;
  $("next").hidden = current === steps.length - 1;
  if (moveFocus) steps[current].querySelector(current === steps.length - 1 ? "input" : "h2").focus();
}

dots.forEach((d, k) => d.addEventListener("click", () => go(k)));
$("prev").addEventListener("click", () => go(current - 1));
$("next").addEventListener("click", () => go(current + 1));
$("open").addEventListener("click", () => go(1)); // le lien ouvre AI Studio dans un nouvel onglet

function setStatus(msg, isError = false) {
  $("status").textContent = msg;
  $("status").classList.toggle("error", isError);
}

async function save() {
  const key = $("key").value.trim();
  if (!key) return setStatus("Collez d'abord votre clé.", true);
  $("save").disabled = true;
  setStatus("Vérification auprès de Google…");
  try {
    await checkKey(key);
    await chrome.storage.local.set({ apiKey: key });
    document.body.classList.add("ready");
    $("wizard").hidden = true;
    $("done").hidden = false;
    $("done").querySelector("h2").focus();
  } catch (e) {
    setStatus(e.message, true);
  } finally {
    $("save").disabled = false;
  }
}

$("keyform").addEventListener("submit", (e) => { e.preventDefault(); save(); });
$("key").addEventListener("paste", () => setTimeout(save)); // la valeur collée n'est lisible qu'après l'événement
$("close").addEventListener("click", () => chrome.tabs.getCurrent((tab) => chrome.tabs.remove(tab.id)));

// Le bouton Soutenir mène à la page du site : la plateforme de dons peut changer sans republier l'extension.
document.querySelectorAll("[data-soutien]").forEach((a) => { a.href = chrome.runtime.getManifest().homepage_url + "#soutenir"; });

go(location.hash === "#coller" ? steps.length - 1 : 0, location.hash === "#coller");
