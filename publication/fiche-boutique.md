# Coquille : fiche boutique et guide de publication

Tout ce qu'il faut copier-coller dans les trois boutiques. Le même zip sert partout : `node build.js` puis `dist/coquille-1.0.0.zip`.

## Avant de publier (à faire une fois)

1. Créer le dépôt GitHub `coquille`, y pousser ce dossier, activer **GitHub Pages** (Settings → Pages → branche `main`, dossier `/docs`).
2. Créer la page de dons (Ko-fi recommandé, voir plus bas).
3. Remplacer tous les `REMPLACER` :
   - `manifest.json` → `homepage_url` = adresse GitHub Pages (ex. `https://pseudo.github.io/coquille/`)
   - `docs/index.html` → liens des boutiques (après publication), lien Ko-fi, lien GitHub
   - `docs/confidentialite.html` → lien GitHub (contact)
4. `node build.js` : refuse de fabriquer le zip tant qu'un `REMPLACER` reste dans le manifest.

## Textes de la fiche (identiques sur les trois boutiques)

**Nom** : Coquille

**Résumé court** (132 caractères max) :
> Corrige l'orthographe et la grammaire de vos textes avec Gemini, montre chaque faute et explique la règle. Gratuit, sans compte.

**Description** :
> Coquille corrige vos textes en un clic : orthographe, grammaire, conjugaison et ponctuation.
>
> • Collez un texte, appuyez sur Ctrl + Entrée : la phrase corrigée s'écrit en direct.
> • Chaque faute est biffée et sa correction soulignée. Survolez-la pour comprendre la règle.
> • Cliquez sur le résultat pour le copier.
> • Le sens, le ton et la langue de votre texte sont respectés : Coquille corrige, elle ne reformule pas.
>
> Gratuit, avec votre propre clé
> Coquille utilise Gemini, l'IA de Google, avec une clé gratuite que vous créez en deux minutes. Un tutoriel pas à pas vous guide à l'installation. Aucune carte bancaire.
>
> Respect de la vie privée
> Coquille n'a pas de serveur : vos textes vont directement de votre navigateur à Google. Votre clé reste sur votre ordinateur. Aucune statistique, aucun pistage, aucune publicité.
> Sur l'offre gratuite de Google, les textes envoyés peuvent servir à améliorer ses modèles : évitez les textes confidentiels.
>
> Gemini est une marque de Google. Coquille n'est pas affiliée à Google.

**Catégorie** : Productivité (Chrome / Edge), « Outils de productivité » ou « Langue » (Firefox)
**Langue** : français
**Captures** : `publication/captures/` (1280 × 800) — popup, tutoriel, quota
**Icône** : `icons/icon128.png`
**Site** : adresse GitHub Pages · **Politique de confidentialité** : `…/confidentialite.html`

## Chrome Web Store (5 $ une fois)

Inscription : https://chrome.google.com/webstore/devconsole

Onglet **Pratiques de confidentialité** :
- **Objectif unique** : « Corriger l'orthographe et la grammaire d'un texte saisi par l'utilisateur, à l'aide de l'API Gemini. »
- **Justification `storage`** : « Enregistrer localement la clé API Gemini de l'utilisateur et l'heure de fin d'attente quand le quota gratuit est atteint. »
- **Justification de l'autorisation d'hôte `generativelanguage.googleapis.com`** : « Envoyer le texte à corriger à l'API Gemini de Google, seul service utilisé par l'extension. »
- **Code distant** : Non, aucun code distant.
- **Données traitées** : cocher « Communications personnelles » (le texte saisi) et « Informations d'authentification » (la clé API, transmise uniquement à Google).
- Cocher les trois certifications (pas de vente, pas d'usage sans rapport avec la fonction, pas d'évaluation de solvabilité).
- URL de la politique de confidentialité : `…/confidentialite.html`

## Microsoft Edge Add-ons (gratuit)

Inscription : https://partner.microsoft.com/dashboard/microsoftedge
Zip **`dist/coquille-<version>-edge.zip`** (Edge refuse `background.scripts`, que `build.js` retire de ce zip), mêmes textes. Logo 300×300 : `publication/captures/logo-300.png`. Demande aussi l'URL de la politique de confidentialité.

## Firefox AMO (gratuit)

Inscription : https://addons.mozilla.org/developers/
- Envoyer le zip, choisir « Sur ce site » (listed).
- Le manifest déclare déjà les données transmises (`personalCommunications`, `authenticationInfo`) : Firefox affiche un consentement à l'installation.
- AMO peut demander le code source : il est lisible tel quel (pas de minification), répondre « non ».
- Champ **URL de contribution** (dons) : AMO n'accepte qu'une liste fermée de plateformes. Vérifier dans le formulaire si Ko-fi y figure, sinon utiliser PayPal ou laisser vide (le lien du site suffit).

## Dons : comment ça fonctionne

- L'extension ne gère **aucun paiement** : le lien « Soutenir Coquille » (popup et fin du tutoriel) ouvre la section `#soutenir` du site, qui renvoie vers la plateforme de dons. Changer de plateforme = modifier le site, sans republier l'extension.
- **Ko-fi** (recommandé) : 0 % de commission sur les dons ponctuels (seuls les frais PayPal/Stripe s'appliquent), le donateur paie par carte ou PayPal sans compte.
- Alternatives : **Liberapay** (association, dons récurrents), **GitHub Sponsors** (0 % de commission), **Buy Me a Coffee** (5 %).
- Fiscalité (France) : des dons reçus à titre personnel pour un logiciel sont en principe des revenus à déclarer, et ne donnent pas de réduction d'impôt au donateur. À vérifier selon votre situation.
