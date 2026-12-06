# Mettre Coquille en ligne : GitHub puis Chrome Web Store

## Étape 1 : envoyer les fichiers sur GitHub (5 min)

1. Ouvrir https://github.com/helljeg/coquille (connecté à son compte).
2. Vérifier que le dépôt est **public** (Settings → en bas « Danger Zone » → Change visibility). GitHub Pages gratuit l'exige.
3. Sur la page du dépôt vide, cliquer sur le lien **« uploading an existing file »** (ou « Add file » → « Upload files »).
4. Ouvrir le dossier `C:\Claude WorkSpace\coquille-github` dans l'Explorateur, tout sélectionner (Ctrl + A) et **glisser** dans la page GitHub. Les dossiers gardent leur structure.
5. Attendre la fin de l'envoi (32 fichiers), écrire « Première version » dans la case du message, puis cliquer **« Commit changes »**.

## Étape 2 : activer le site (2 min)

1. Dans le dépôt : **Settings** → menu de gauche **Pages**.
2. « Build and deployment » → Source : **Deploy from a branch**.
3. Branch : **main**, dossier : **/docs**, puis **Save**.
4. Attendre 1 à 2 minutes, puis ouvrir https://helljeg.github.io/coquille/ et https://helljeg.github.io/coquille/confidentialite.html

## Étape 3 : Chrome Web Store (15 min, 5 $)

1. https://chrome.google.com/webstore/devconsole → payer les **5 $** de frais d'inscription (une seule fois) et confirmer l'adresse e-mail de contact (Compte).
2. **« Nouvel élément »** → envoyer `C:\Claude WorkSpace\correcteur\dist\coquille-1.0.0.zip`.
3. Onglet **Fiche Play Store / Fiche** : copier les textes de `publication/fiche-boutique.md` (résumé, description, catégorie Productivité, langue français), ajouter l'icône `icons/icon128.png` et les 3 captures de `publication/captures/`.
   Site web : `https://helljeg.github.io/coquille/`
4. Onglet **Pratiques de confidentialité** : copier les réponses de `fiche-boutique.md` ; URL de la politique : `https://helljeg.github.io/coquille/confidentialite.html`
5. Onglet **Distribution** : public, tous les pays (ou seulement les pays francophones).
6. **« Envoyer pour examen »**. Google répond en général en quelques jours, par e-mail.

## Étape 4 : après validation

Copier l'adresse de la fiche Chrome (chromewebstore.google.com/detail/…) et la donner à Claude : il remplace le bouton « Bientôt sur le Chrome Web Store » du site par « Ajouter à Chrome », puis il suffit de renvoyer `docs/index.html` sur GitHub (glisser le fichier dans le dossier `docs` du dépôt).
