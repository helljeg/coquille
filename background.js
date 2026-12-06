// À l'installation, ouvre le tutoriel dans un onglet (un popup se fermerait pendant l'aller-retour vers AI Studio).
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.tabs.create({ url: "tuto.html" });
});
