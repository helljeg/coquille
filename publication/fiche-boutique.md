# Coquille : fiche boutique et guide de publication

Tout ce qu'il faut copier-coller dans les trois boutiques pour la **version 1.4.0**.
Zips : `node build.js` fabrique un zip par boutique, chacun avec le manifest qu'elle attend (aucun avertissement) : `dist/coquille-1.4.0.zip` (Chrome), `dist/coquille-1.4.0-firefox.zip` (Firefox) et `dist/coquille-1.4.0-edge.zip` (Edge).

## Ce qui change avec la 1.4 (à lire avant d'envoyer)

- **Rapidité et fiabilité, rien de visible à part ça** : plusieurs modèles Gemini Flash-Lite en compétition (le plus rapide répond, les autres sont annulés), réponse en un bloc (plus de flux, que des proxys d'entreprise coupaient), délai maximal de 10 s, erreurs toujours en français (plus de « Failed to fetch »).
- **Aucune nouvelle permission**, aucune nouvelle donnée envoyée ailleurs que chez Google : la mise à jour s'installe sans avertissement.
- **Captures inchangées** : l'interface est la même. Seule la description perd « s'écrit en direct » (la réponse arrive d'un bloc, en fondu).
- **Firefox** : la 1.3 est peut-être encore en examen ; envoyer la 1.4 par-dessus remplace la version en attente.

## Ce qui changeait avec la 1.3

- **Chrome et Edge passent directement de la 1.0 à la 1.3** : les 1.1 et 1.2 n'ont jamais été envoyées. Les notes de version ci-dessous annoncent donc tout (1.1, 1.2 et 1.3).
- **Mode Reformulation** : un interrupteur Correction / Reformulation en haut de la fenêtre, puis un second pour le ton : Professionnel (par défaut) ou Décontracté. Les changements de style sont surlignés, ni expliqués ni comptés dans le bilan. C'est dit dans l'extension (sous l'interrupteur), sur le site et dans la description ci-dessous (la phrase « ne les reformule pas » a été remplacée).
- **Fenêtre détachée** : bouton en haut à droite du popup. Une seule fenêtre à la fois, taille bornée (pas de plein écran), position retenue. Option propre à la fenêtre (décochée par défaut) : « Vider la saisie quand je quitte la fenêtre ».
- **Aucune nouvelle permission** (`chrome.windows.create` n'en demande pas) : la mise à jour s'installe sans avertissement.
- **Captures refaites** (`node C:\Claude WorkSpace\coquille-maquette\captures-boutique.js`) : cinq par langue, dont deux nouvelles, `capture-reformulation.png` et `capture-fenetre.png`. Remplacez toutes les anciennes captures dans les fiches.

## Ce qui changeait avec la 1.2

- **La fiche existe maintenant en deux langues.** Le manifest a `default_locale: "en"` : l'anglais devient la langue par défaut de l'extension (et de la fiche, selon la boutique). Ajoutez la fiche française comme traduction, avec les textes ci-dessous.
- **Nouvelles captures** dans `publication/captures/fr/` et `publication/captures/en/` (1280 × 800, plus la vignette 440 × 280). Elles se refont avec `node C:\Claude WorkSpace\coquille-maquette\captures-boutique.js`.
- **Aucune nouvelle permission** : la mise à jour s'installe sans avertissement chez les utilisateurs actuels.
- La 1.1 n'ayant jamais été envoyée, les nouveautés à annoncer sont celles de la 1.1 (bilan, clic droit, Alt + C, brouillon, copie automatique) et de la 1.2 (anglais, consigne plus sûre).

## Fiche en français

**Nom** : Coquille

**Résumé court** (132 caractères max, 126 ici) :
> Corrige l'orthographe et la grammaire avec Gemini, explique chaque règle et fait le bilan de vos fautes. Gratuit, sans compte.

**Description** :
> Coquille corrige vos textes en un clic : orthographe, grammaire, conjugaison et ponctuation.
>
> • Collez un texte, appuyez sur Ctrl + Entrée : la phrase corrigée arrive en une seconde environ, et elle est copiée d'office.
> • Chaque faute est biffée et sa correction soulignée. Survolez-la pour comprendre la règle.
> • Clic droit sur un texte sélectionné, ou Alt + C : Coquille s'ouvre sans copier-coller.
> • « Mon bilan » compte les règles que vous enfreignez le plus souvent et vous les réexplique, avec vos propres exemples.
> • Mode Reformulation : un interrupteur, et Coquille réécrit vos phrases plus clairement, en gardant votre sens, dans le ton de votre choix : professionnel ou décontracté. Les changements de style sont surlignés, mais ni expliqués ni comptés dans le bilan.
> • Détachez Coquille dans sa propre fenêtre pour la garder sous la main : elle ne se ferme plus quand vous cliquez ailleurs.
>
> Gratuit, avec votre propre clé
> Coquille utilise Gemini, l'IA de Google, avec une clé gratuite que vous créez en deux minutes. Un tutoriel pas à pas vous guide à l'installation. Aucune carte bancaire.
>
> Bon à savoir
> L'interface est en français et en anglais. Coquille corrige aussi d'autres langues, mais ses explications et son bilan sont pensés pour le français et l'anglais.
> Coquille corrige vos textes sans les traduire, et ne les reformule que si vous activez le mode Reformulation.
> Coquille s'appuie sur une IA, qui peut se tromper ou laisser passer une faute : relisez avant d'envoyer un texte important.
>
> Respect de la vie privée
> Coquille n'a pas de serveur : vos textes vont directement de votre navigateur à Google. Votre clé, votre bilan et votre historique restent sur votre ordinateur. Aucune statistique, aucun pistage, aucune publicité.
> Sur l'offre gratuite de Google, les textes envoyés peuvent servir à améliorer ses modèles : évitez les textes confidentiels.
>
> Gemini est une marque de Google. Coquille n'est pas affiliée à Google.

**Notes de version 1.4** (Chrome et Edge, qui ont déjà la 1.3) :
> Plus rapide et plus fiable : Coquille interroge plusieurs modèles Gemini en même temps et garde la réponse la plus rapide, en une seconde environ la plupart du temps. Plus d'attente de plusieurs dizaines de secondes : au-delà de 10 s, un message clair s'affiche. Les erreurs de connexion sont expliquées en français, et Coquille fonctionne mieux derrière les réseaux d'entreprise.

**Notes de version complètes** (Firefox, dont aucune version n'a encore été publiée) : la phrase 1.4 ci-dessus, suivie de :
> Nouveau : le mode Reformulation (interrupteur Correction / Reformulation, ton professionnel ou décontracté) et la fenêtre détachée, pour garder Coquille sous la main. Coquille parle aussi anglais : l'interface suit la langue du navigateur. Et aussi : la page « Mon bilan », le clic droit « Corriger avec Coquille », le raccourci Alt + C, le brouillon gardé et la copie automatique. Les demandes écrites dans un texte (« traduis… ») sont désormais corrigées, jamais exécutées.

**Captures** : `publication/captures/fr/` — `capture-popup.png`, `capture-reformulation.png`, `capture-fenetre.png`, `capture-bilan.png`, `capture-tuto.png` · **Vignette** : `vignette-440x280.png`
**Site** : https://helljeg.github.io/coquille/ · **Confidentialité** : https://helljeg.github.io/coquille/confidentialite.html

## Store listing in English

**Name**: Coquille

**Short description** (132 characters max, 115 here):
> Fix spelling and grammar with Gemini, see every rule explained and track your recurring mistakes. Free, no account.

**Description**:
> Coquille corrects your texts in one click: spelling, grammar, verb forms and punctuation.
>
> • Paste a text and press Ctrl + Enter: the corrected text arrives in about a second and is copied automatically.
> • Every mistake is struck out and its correction underlined. Hover over it to understand the rule.
> • Right-click selected text, or press Alt + C: Coquille opens without any copy-pasting.
> • “My progress” counts the rules you break most often and explains them again, with your own examples.
> • Rewrite mode: flip a switch and Coquille rewrites your sentences more clearly, keeping your meaning, in the tone you choose: professional or casual. Style changes are highlighted, but not explained or counted in your progress.
> • Open Coquille in its own window to keep it at hand: it no longer closes when you click elsewhere.
>
> Free, with your own key
> Coquille uses Gemini, Google's AI, with a free key you create in two minutes. A step-by-step tutorial guides you after installing. No credit card.
>
> Good to know
> The interface is in English and French. Coquille also corrects other languages, but its explanations and progress tips are designed for English and French.
> Coquille corrects your texts without translating them, and only rewrites them if you turn on Rewrite mode.
> Coquille relies on an AI, which can make mistakes or miss one: reread before sending an important text.
>
> Privacy
> Coquille has no server: your texts go straight from your browser to Google. Your key, progress and history stay on your computer. No analytics, no tracking, no ads.
> On Google's free tier, the texts you send may be used to improve its models: avoid confidential texts.
>
> Gemini is a trademark of Google. Coquille is not affiliated with Google.

**Release notes 1.4** (Chrome and Edge, which already have 1.3):
> Faster and more reliable: Coquille asks several Gemini models at once and keeps the fastest answer, usually in about a second. No more waiting for tens of seconds: after 10 seconds, a clear message appears. Connection errors are explained in your language, and Coquille works better behind company networks.

**Full release notes** (Firefox, where no version has been published yet): the 1.4 text above, followed by:
> New: Rewrite mode (a Correct / Rewrite switch, with a professional or casual tone) and a separate window to keep Coquille at hand. Coquille also speaks English: the interface follows your browser's language. Also new: the “My progress” page, the “Correct with Coquille” right-click menu, the Alt + C shortcut, a saved draft and automatic copy. Requests written inside a text (“translate…”) are now corrected, never carried out.

**Screenshots**: `publication/captures/en/` — `capture-popup.png`, `capture-reformulation.png`, `capture-fenetre.png`, `capture-bilan.png`, `capture-tuto.png` · **Promo tile**: `vignette-440x280.png`
**Website**: https://helljeg.github.io/coquille/en/ · **Privacy policy**: https://helljeg.github.io/coquille/en/privacy.html

## Réglages communs

**Catégorie** : Productivité (Chrome / Edge), « Outils de productivité » ou « Langue » (Firefox)
**Icône** : `icons/icon128.png` · **Logo 300 × 300 (Edge)** : `publication/captures/logo-300.png`

## Chrome Web Store

Tableau de bord : https://chrome.google.com/webstore/devconsole

1. **Package** → « Importer un nouveau package » : `dist/coquille-1.4.0.zip`.
2. **Fiche Play Store** : en haut, le menu de langue montre l'anglais (langue par défaut) ; remplissez-le avec la fiche anglaise et ses captures. Ajoutez ensuite le français (« Ajouter une langue ») avec la fiche française et ses captures.
3. **Pratiques de confidentialité** (à mettre à jour) :
   - **Objectif unique** : « Corriger l'orthographe et la grammaire d'un texte saisi par l'utilisateur, à l'aide de l'API Gemini. »
   - **Justification `storage`** : « Enregistrer localement la clé API Gemini, le brouillon, les réglages, le bilan des fautes et l'historique des 20 dernières corrections, sur l'ordinateur de l'utilisateur uniquement. »
   - **Justification `contextMenus`** : « Ajouter l'entrée « Corriger avec Coquille » au clic droit sur un texte sélectionné. »
   - **Justification de l'autorisation d'hôte `generativelanguage.googleapis.com`** : « Envoyer le texte à corriger à l'API Gemini de Google, seul service utilisé par l'extension. »
   - **Code distant** : Non. **Données traitées** : « Communications personnelles » et « Informations d'authentification ».
4. Envoyer pour examen.

## Microsoft Edge Add-ons

Tableau de bord : https://partner.microsoft.com/dashboard/microsoftedge

1. **Packages** : `dist/coquille-1.4.0-edge.zip` (Edge refuse `background.scripts`, que `build.js` retire de ce zip).
2. **Store listings** : renseignez **English** et **Français** (« Manage languages » si l'une manque), avec les textes, captures et logo 300 × 300.
3. Publier.

## Firefox AMO

Tableau de bord : https://addons.mozilla.org/developers/

1. « Envoyer une nouvelle version » : `dist/coquille-1.4.0-firefox.zip` (sans `background.service_worker`, que Firefox signalait par un avertissement). AMO peut demander le code source : il est lisible tel quel, répondre « non ».
2. **Modifier la fiche** : le sélecteur de langue en haut de la fiche permet de remplir l'anglais et le français.
3. Si AMO signale un changement de langue par défaut (fr → en), vérifiez dans les réglages de la fiche que la langue par défaut est bien l'anglais, puis complétez le français.
4. Le manifest déclare déjà les données transmises (`personalCommunications`, `authenticationInfo`).

## Après validation

- Mettre les liens des boutiques sur le site, **dans les deux pages** (`docs/index.html` et `docs/en/index.html`) : la page anglaise est une copie, elle ne suit pas la française toute seule.
- Copier le site (`docs/`, y compris `docs/en/`) dans `coquille-github` et l'envoyer sur GitHub, avec le README.

## Dons : comment ça fonctionne

- L'extension ne gère **aucun paiement** : le lien « Soutenir Coquille » ouvre la section `#soutenir` du site (`en/#support` en anglais), qui renvoie vers la plateforme de dons.
- **Ko-fi** : 0 % de commission sur les dons ponctuels (seuls les frais PayPal/Stripe s'appliquent).
- Fiscalité (France) : des dons reçus à titre personnel pour un logiciel sont en principe des revenus à déclarer. À vérifier selon votre situation.
