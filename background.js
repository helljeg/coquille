chrome.runtime.onInstalled.addListener(({ reason }) => {
  // À l'installation, ouvre le tutoriel dans un onglet (un popup se fermerait pendant l'aller-retour vers AI Studio).
  if (reason === "install") chrome.tabs.create({ url: "tuto.html" });
  // Recréé à chaque installation ou mise à jour : le navigateur le garde ensuite.
  chrome.contextMenus.create({ id: "corriger", title: chrome.i18n.getMessage("menuCorrect"), contexts: ["selection"] });
});

// Le popup lit le texte en attente à son ouverture et lance la correction.
// shortcut: Chrome remplace les retours à la ligne de la sélection par des espaces, lire la page demanderait une permission avec avertissement.
function correctSelection({ selectionText }) {
  chrome.storage.session.set({ pending: selectionText });
  // Pas d'await avant openPopup : Firefox exige l'appel pendant le clic. L'écriture part avant et le popup lit après.
  chrome.action.openPopup().catch(() =>
    chrome.windows.create({ url: "popup.html", type: "popup", width: 400, height: 620 }));
}

chrome.contextMenus.onClicked.addListener(correctSelection);

// Bouton Détacher du popup : ouvre Coquille dans sa propre fenêtre, à la taille et à la place de la dernière fois.
// winId (storage.session) permet au popup de ramener cette fenêtre devant au lieu de s'ouvrir une seconde fois.
async function openWindow() {
  const { winBounds } = await chrome.storage.local.get("winBounds");
  const win = await chrome.windows.create({ url: "popup.html?fenetre", type: "popup", width: 420, height: 680, ...winBounds });
  await chrome.storage.session.set({ winId: win.id });
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg !== "detach") return;
  openWindow().then(() => reply(), () => reply());
  return true; // réponse asynchrone
});
