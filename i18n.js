// Remplit les pages depuis _locales : data-i18n="clé" pour le texte, data-i18n-<attribut>="clé" pour un attribut.
// La langue suit celle du navigateur (chrome.i18n ne permet pas d'en changer) ; repli sur l'anglais (default_locale).
// t("clé", ...valeurs) pour les scripts ; tn() choisit la forme _one ou _other selon n (0 est singulier en français, pluriel en anglais).
const t = (key, ...subs) => chrome.i18n.getMessage(key, subs.map(String));
const tn = (key, n, ...subs) => t(`${key}_${new Intl.PluralRules(t("lang")).select(n) === "one" ? "one" : "other"}`, ...subs);

document.documentElement.lang = t("lang");
for (const el of document.querySelectorAll("*")) {
  for (const { name, value } of [...el.attributes]) {
    if (name === "data-i18n") el.textContent = chrome.i18n.getMessage(value);
    else if (name.startsWith("data-i18n-")) el.setAttribute(name.slice(10), chrome.i18n.getMessage(value));
  }
}
