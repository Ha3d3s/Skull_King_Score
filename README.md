# Skull King · Carnet de bord

Compteur de points pour **Skull King** (thème pirate), installable comme application (PWA), qui fonctionne hors-ligne.
Aucun outil de build : ce sont de simples fichiers statiques.

## Mettre en ligne sur GitHub Pages
1. Crée un dépôt GitHub et envoie-y tout le contenu de ce dossier (à la racine).
2. *Settings → Pages → Build and deployment* : Source = « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. L'appli est disponible sur `https://<ton-user>.github.io/<ton-depot>/`.
4. Sur mobile, ouvre l'adresse puis « Ajouter à l'écran d'accueil » (ou « Installer l'application » dans le menu de l'appli).

Quand tu modifies des fichiers, incrémente `VERSION` dans `sw.js` pour forcer la mise à jour du cache.

Test local : `python3 -m http.server 8000` puis http://localhost:8000.
Tests du moteur de score : `node --test tests/engine.test.mjs`.

## Synchronisation Firebase (facultative)
Sans configuration, les données restent sur l'appareil (localStorage). Pour synchroniser entre appareils :
1. Console Firebase → crée un projet, puis ajoute une **application Web** et copie sa configuration.
2. *Authentication → Sign-in method* : active **Google**.
   *Authentication → Settings → Authorized domains* : ajoute `<ton-user>.github.io`.
3. *Firestore Database* : crée la base, puis dans l'onglet **Règles** colle le contenu de `firestore.rules` et publie.
4. Dans l'appli : menu → **Synchronisation** → colle la configuration → « Se connecter avec Google ».
   (Ou renseigne `js/firebase-config.js` pour que tous les appareils l'aient d'office.)

Les données sont stockées dans `users/{uid}/…` : chaque utilisateur ne peut lire et écrire que les siennes.
Les clés de configuration Web Firebase ne sont pas secrètes ; la sécurité repose sur les règles Firestore.
Fusion : la dernière modification gagne, par partie / équipage / pirate.

## Sauvegarde
Menu → « Exporter une sauvegarde » (JSON) / « Importer une sauvegarde ».
