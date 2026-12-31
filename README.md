# Star Wars: Chains of Destiny

Prototype indépendant de RPG narratif de science-fiction à ambiance sombre, situé sur Geboth. Le jeu web privilégie l'exploration, les dialogues à choix et le combat à temps actif hybride.

## Démarrer

- Version de test : [Nerys — Les Échos de la Force](https://nerys-echoes.satinmoss32.chatgpt.site).
- GitHub Pages : https://nowyyy.github.io/star-wars-chains-of-destiny/ — publication classique depuis une branche. Dans GitHub, Settings → Pages → Source « Deploy from a branch », branche `main`, dossier `/ (root)`. La page [index.html](index.html) de la racine renvoie vers `dist/` ; `.nojekyll` publie les fichiers tels quels.
- En local : depuis la racine du dépôt, lancer `python3 -m http.server 8000 --directory dist`, puis ouvrir http://localhost:8000. Aucun téléchargement de dépendances ni compilation nécessaire ; éviter `file://` (les JSON sont chargés par HTTP).
- Le prototype démarre en exploration libre au spatioport ; le bouton « Essai de combat » lance le simulateur. Voir [commandes](docs/technical/CONTROLS.md).
- Tests : `node --test tests/*.test.js` (Node.js ; version 24.24.0 utilisée pour l'audit).

## Se repérer

- [Index documentaire](docs/INDEX.md) : point d'entrée de chaque domaine.
- [État actuel](docs/STATUS.md) et [prochaines tâches](docs/TODO.md).
- [Vision](docs/PROJECT.md), [feuille de route](docs/ROADMAP.md), [décisions](docs/DECISIONS.md).
- [Instructions de développement et agents IA](AGENTS.md).
- [Historique](CHANGELOG.md).

Les sources jouables sont dans `dist/` ; ce dossier est ici la source du site statique, pas un artefact régénérable. Ne pas le supprimer lors d'un nettoyage.
