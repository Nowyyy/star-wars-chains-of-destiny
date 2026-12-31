# Architecture et structure source

✅ Prototype web statique. Le dépôt analysé est la source Git du site (version 87, commit `f6399c6` avant réorganisation). Aucun système Godot/Rust, serveur applicatif, framework, gestionnaire de paquet ou pipeline de compilation détecté.

## Arborescence applicative

| Chemin | Responsabilité |
|---|---|
| [.openai/hosting.json](../../.openai/hosting.json) | Identité du site et racine statique dist |
| [dist/index.html](../../dist/index.html) | Entrée, DOM, styles généraux, ordre de chargement des scripts |
| [dist/game.js](../../dist/game.js) | État, boucle frame, exploration, interactions, portraits et socle du matin |
| [dist/transitions.js](../../dist/transitions.js) | Planification et progression de transitions ; API ZoneTransitions |
| [dist/dialogue-engine.js](../../dist/dialogue-engine.js) | Moteur/répertoire de dialogues ; API DialogueCore |
| [dist/combat-core.js](../../dist/combat-core.js) | Règles indépendantes ; API CombatCore |
| [dist/combat-test.js](../../dist/combat-test.js) | Présentation commune simulation et rencontres narratives, formations, animations, retour au jeu |
| [dist/combat-config.json](../../dist/combat-config.json) | Configuration du simulateur |
| [dist/battle-stage.js](../../dist/battle-stage.js) | Caméra, projection et rendu des scènes de combat ; BattleStage |
| [dist/actors.js](../../dist/actors.js) | Modèles procéduraux, accessoires et sprites |
| [dist/battle.css](../../dist/battle.css) | Styles et adaptation interface de combat |
| [dist/donnees/monde.json](../../dist/donnees/monde.json) | Noms et objectifs |
| [dist/dialogues/](../../dist/dialogues/) | Catalogues de dialogues |
| [tests/](../../tests/) | 14 scripts de vérification indépendants |
| dist/*.webp et clone-portrait.png | [Ressources visuelles](../art/ART_DIRECTION.md) |

## Flux de jeu

`index.html` charge les scripts classiques (non ESM) dans l'ordre : core combat → stage → simulation → transitions → dialogue → acteurs → game. Certains scripts dépendent de fonctions/globales initialisées ensuite par game ; ne pas changer cet ordre sans vérification.

`game.js` initialise les états et lance requestAnimationFrame. Le rendu redimensionne le canvas selon la zone utile et le DPR plafonné à 2 ; mouvement, transitions et animations prennent un delta temporel. Le DOM porte HUD, boutons, fenêtres et dialogues.

`frame()` sélectionne uniquement le combat ATB actif ou le décor d'exploration. `scene` vaut notamment walk/story/fight/setup. La présentation commune charge le JSON par HTTP, construit un état via CombatCore et applique les effets à l'impact. `startTestFight` lance les simulations et `startEncounter` les rencontres narratives ; elles partagent `startBattle`. L'ancien combat n'existe plus.

Les modules CombatCore, ZoneTransitions, DialogueCore sont exportés aussi en CommonJS pour Node. Les tests de présentation exécutent des portions des scripts dans des VM avec un DOM/Canvas simulé. Voir [TESTING](TESTING.md).

## Déploiement

Le dossier dist est la racine publique ET la source actuellement maintenue ; il n'est pas une sortie de build jetable. Le site se sert en HTTP statique, les JSON sont chargés avec fetch. Pour les modifications de comportement : tests puis synchronisation de la source et publication via Sites. La documentation racine n'est pas déployée dans dist ; les anciennes notices restent des liens de navigation du dépôt.

Aucun service réseau de gameplay, compte, synchronisation multijoueur ni base externe dans les sources auditées. Voir [sauvegardes](SAVE_SYSTEM.md).
