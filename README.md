# Coquille

Extension de navigateur : on tape un texte, Gemini le corrige en direct. Un panneau montre les fautes biffées et, au survol, la règle appliquée ; un clic sur la phrase corrigée la copie.

## Installer (Chrome / Edge / Brave)

1. Ouvrir `chrome://extensions` (ou `edge://extensions`).
2. Activer le **Mode développeur** (en haut à droite).
3. Cliquer sur **Charger l'extension non empaquetée** et choisir ce dossier `correcteur`.
4. Épingler l'icône (pièce de puzzle, puis punaise).

Pour un ami : lui envoyer le dossier zippé, il le dézippe et suit les mêmes étapes.

## Premier lancement

À l'installation, un onglet de tutoriel s'ouvre et guide pas à pas pour créer une clé API Gemini gratuite sur Google AI Studio. La clé est vérifiée puis stockée localement. Pour changer de clé : icône de clé dans le popup.

## Utilisation

Taper le texte, cliquer sur **Corriger** (ou Ctrl+Entrée), puis cliquer sur le résultat pour le copier.

## Fichiers

- `manifest.json` : déclaration de l'extension (Manifest V3)
- `background.js` : ouvre le tutoriel à l'installation
- `popup.html` / `popup.js` : le correcteur
- `tuto.html` / `tuto.css` / `tuto.js` : le tutoriel de la clé API (aussi accessible via « Options » de l'extension)
- `style.css` : couleurs, police, champs et boutons communs
- `gemini.js` : seul fichier qui parle à l'IA (modèle, prompt, streaming, erreurs)
- `diff.js` : comparaison mot à mot pour afficher ce qui a été corrigé
- `fonts/`, `icons/` : police Bricolage Grotesque (licence OFL) et icônes du logo (spirale d'or)
- `test.js` : auto-test sans réseau, à lancer avec `node test.js`
- `bench.js` : mesure de la latence Gemini (`$env:GEMINI_API_KEY = "..."` puis `node bench.js`)
- `build.js` : fabrique le zip pour les boutiques (`node build.js` → `dist/`), après tests et contrôle Firefox
- `docs/` : site de présentation et politique de confidentialité (GitHub Pages)
- `publication/` : fiche boutique, guide de publication, captures 1280 × 800

## Navigateurs

Chrome 121+, Edge, Brave, Opera, Vivaldi et Firefox 140+ avec le même code. Tester dans Firefox :
`npx.cmd --yes web-ext@8 run --source-dir .`

## Publier

Voir `publication/fiche-boutique.md`.

Après une modification : bouton ⟳ de l'extension dans `chrome://extensions`.
