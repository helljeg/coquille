// Catalogue fermé des règles : Gemini classe chaque correction dans l'une d'elles (gemini.js), le bilan les compte (bilan.js).
// Liste fermée : les compteurs restent propres. Changer un id efface son historique dans le bilan.
// Textes dans _locales : rule_<id> (libellé), rule_<id>_rappel, rule_<id>_astuce. Chargé après i18n.js, qui fournit t().
const RULES = [
  "pp_etre", "pp_avoir", "er_e", "sujet_verbe", "adjectif", "pluriel", "homophones",
  "conjugaison", "accents", "orthographe", "ponctuation", "majuscules", "frappe", "autre",
].map((id) => ({ id, label: t(`rule_${id}`), rappel: t(`rule_${id}_rappel`), astuce: t(`rule_${id}_astuce`) }));

if (typeof module !== "undefined") module.exports = RULES;
