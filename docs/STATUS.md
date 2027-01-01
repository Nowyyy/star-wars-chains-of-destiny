# État actuel — 31 décembre 2026

Référence : nettoyage après la version documentaire 88 (commit de départ `b29809a`). Code web statique HTML/JS/Canvas 2D et CSS. Aucun projet Godot ni paquet npm dans ce dépôt.

## État des principaux domaines

| Système | État | Référence |
|---|---|---|
| Exploration des dix zones, commandes et transitions | ✅ | [Exploration](gameplay/EXPLORATION.md) |
| Journal des quêtes | 🧪 écran complet, contenu d’exemple non relié au jeu | [Exploration](gameplay/EXPLORATION.md) |
| Dialogues paginés + fichiers JSON | ✅ panneau fixe, portraits et choix défilants, sept dialogues existants | [Dialogues](story/DIALOGUES.md) |
| Simulateur ATB, actions, équipes, effets | ✅ moteur unique ; simulateur et API de rencontre, histoire à reconstruire | [Combat](gameplay/COMBAT.md) |
| Création et tâches du matin | 🟡 socle conservé, désactivé au démarrage ; réveil, repas et billet à jour | [Prologue](story/PROLOGUE.md) |
| Scénario du prologue après le matin | 📋 conception à jour ; seules les salles de la mine existent, sans quête ni combat | [Prologue](story/PROLOGUE.md) |
| Menu principal | ✅ logo du studio animé, écran titre, chargement | [Menu principal](technical/MENU_PRINCIPAL.md) |
| Effet rétro | ✅ Fort par défaut, Faible ou Désactivé dans les options | [Effet rétro](technical/EFFET_RETRO.md) |
| Menu et développement | ✅ options, variante, introduction et statistiques temporaires | [Commandes](technical/CONTROLS.md) |
| Sauvegarde locale de l'histoire | 🟡 nouveau format, mode narratif uniquement | [Sauvegardes](technical/SAVE_SYSTEM.md) |
| Inventaire d'exploration | 🟡 catégories, fiches d’objets, équipement et examen du billet | [Exploration](gameplay/EXPLORATION.md) |
| Personnages et décors | 🧪 héros garçon/fille et Aurek procéduraux, images provisoires | [Art](art/ART_DIRECTION.md) |
| Introduction générale jusqu'au réveil | 🟡 essai avec défilement plein écran, Venator 3D, pause sur Geboth et iris diffus | [Prologue](story/PROLOGUE.md) |
| Butin de fin de combat | 🟡 règles et affichage complets ; aucune rencontre de l’histoire ne l’utilise encore | [Butin](gameplay/BUTIN.md) |
| Gestion du groupe et équipement | 🟡 quatre places, équipement, attributs et compétences du simulateur | [Équipe](gameplay/EQUIPE.md) |
| Progression | 🟡 EXP et niveaux du simulateur seulement ; 📋 valeurs de départ du prologue à équilibrer | [Combat](gameplay/COMBAT.md), [Progression](gameplay/PROGRESSION.md) |
| Équipement narratif et audio | ❓ pas de module constaté | [Problèmes](KNOWN_ISSUES.md) |

Le démarrage est volontairement forcé par `FREE_EXPLORE=true` dans `dist/exploration/state.js`. L'ancienne quête et ses embranchements ne sont plus présents. Les futures rencontres narratives utilisent exclusivement le moteur ATB via `startEncounter` ; aucune rencontre d'histoire n'est encore déclenchée.

## Vérification

31 scripts automatisés réussis, avec scénario supplémentaire de rencontre ATB. Prévisualisation navigateur : démarrage, pause/aide, dialogue du billet, combat et tirs vérifiés ; mobile réel et parcours narratif complet non vérifiés. Voir [TESTING](technical/TESTING.md).

Aurek : présent par défaut dans le combat d’essai, et pendant les dialogues avec les PNJ du quai. Placement et trajectoire contrôlés contre les obstacles du quai, avec orientation vers le PNJ puis retour animé vers le protagoniste à la fin ; aucun placement si les positions sont bloquées. L’équipe et le modèle 3D texturé restent à développer.
