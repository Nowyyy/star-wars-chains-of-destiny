# Architecture et structure source

✅ Prototype web statique. Le dépôt analysé est la source Git du site (version 87, commit `f6399c6` avant réorganisation). Aucun système Godot/Rust, serveur applicatif, framework, gestionnaire de paquet ou pipeline de compilation détecté.

## Arborescence applicative

| Chemin | Responsabilité |
|---|---|
| .openai/hosting.json (absent de ce dépôt) | Identité du site et racine statique dist |
| [dist/index.html](../../dist/index.html) | Entrée, DOM, ordre de chargement des scripts |
| [dist/base.css](../../dist/base.css) | Styles généraux et dialogues |
| [dist/menu.css](../../dist/menu.css) | Menu plein écran, cadres communs et fenêtre Déséquiper |
| [dist/combat.css](../../dist/combat.css) | Combat, fins de combat et dialogues |
| [dist/hud.css](../../dist/hud.css) | Interface d’exploration et polices ([dist/fonts/](../../dist/fonts/), licence OFL) |
| [dist/exploration/](../../dist/exploration/) | `state` (état partagé, sauvegarde), `world-data`, `movement`, `zones`, `scenery`, `intro-preview`, `input`, `main` (boucle et démarrage) |
| [dist/interface/](../../dist/interface/) | `dom`, `icons`, `hud`, `dialogues`, `windows`, `menu` (cadre à onglets), `group`, `inventory`, `journal`, `system` |
| [dist/transitions.js](../../dist/transitions.js) | Planification et progression de transitions ; API ZoneTransitions |
| [dist/dialogue-engine.js](../../dist/dialogue-engine.js) | Moteur/répertoire de dialogues ; API DialogueCore |
| [dist/combat-core.js](../../dist/combat-core.js) | Règles indépendantes ; API CombatCore |
| [dist/combat/](../../dist/combat/) | Présentation commune aux simulations et rencontres narratives : `flow` (déroulement), `formation`, `panel`, `loot` et `rewards` (butin), `result` (fin de combat), `tags` (étiquettes), `rig` (squelette), `motion` (gestes communs), `staff` (bâton), `poses`, `effects`, `view`, `input` |
| [dist/combat-config.json](../../dist/combat-config.json) | Configuration du simulateur |
| [dist/battle-stage.js](../../dist/battle-stage.js) | Caméra, projection et rendu des scènes de combat ; BattleStage |
| [dist/actors.js](../../dist/actors.js) | Modèles procéduraux, accessoires et sprites |
| [dist/battle.css](../../dist/battle.css) | Portraits |
| [dist/accueil/](../../dist/accueil/) | Écran titre : menu principal et logo du studio ([détails](MENU_PRINCIPAL.md)) |
| [dist/donnees/monde.json](../../dist/donnees/monde.json) | Noms et objectifs |
| [dist/dialogues/](../../dist/dialogues/) | Catalogues de dialogues |
| [tests/](../../tests/) | 27 scripts de vérification indépendants ; `helpers.js` charge le combat dans l’ordre d’`index.html` |
| dist/*.webp et clone-portrait.png | [Ressources visuelles](../art/ART_DIRECTION.md) |

## Flux de jeu

`index.html` charge des scripts classiques (non ESM) : modules sans DOM → rendu → combat → état → exploration et interface → `exploration/main.js`. Ils partagent la même portée globale : une fonction peut en utiliser une autre d’un fichier chargé plus tard, mais le code exécuté au chargement ne dépend que des fichiers précédents. `state.js` reste le premier du jeu et `main.js` le dernier. Ajouter un fichier impose de l’inscrire dans `index.html`.

`exploration/state.js` porte les états et `exploration/main.js` lance requestAnimationFrame. Le rendu redimensionne le canvas selon la zone utile et le DPR plafonné à 2 ; mouvement, transitions et animations prennent un delta temporel. Le DOM porte HUD, boutons, fenêtres et dialogues.

`frame()` sélectionne uniquement le combat ATB actif ou le décor d'exploration. `scene` vaut notamment walk/story/fight/setup. La présentation commune charge le JSON par HTTP, construit un état via CombatCore et applique les effets à l'impact. `startTestFight` lance les simulations et `startEncounter` les rencontres narratives ; elles partagent `startBattle`. L'ancien combat n'existe plus.

Les modules CombatCore, ZoneTransitions, DialogueCore sont exportés aussi en CommonJS pour Node. Les tests de présentation exécutent des portions des scripts dans des VM avec un DOM/Canvas simulé. Voir [TESTING](TESTING.md).

## Déploiement

Le dossier dist contient le jeu publié ET la source actuellement maintenue ; il n'est pas une sortie de build jetable. Le site se sert en HTTP statique, les JSON sont chargés avec fetch. GitHub Pages publie la racine de `main` (« Deploy from a branch ») ; [index.html](../../index.html) renvoie vers `dist/`. Le reste du dépôt, documentation comprise, est donc accessible aussi ; les anciennes notices restent des liens de navigation du dépôt.

Aucun service réseau de gameplay, compte, synchronisation multijoueur ni base externe dans les sources auditées. Voir [sauvegardes](SAVE_SYSTEM.md).
