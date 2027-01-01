# Sauvegarde et isolation des essais

🟡 Nouveau format préparé pour le futur prologue ; sauvegarde désactivée dans l'exploration libre.

## Stockage

Dans [exploration/state.js](../../dist/exploration/state.js), le nouvel emplacement localStorage `chains-of-destiny-v1` contient `version:1`, `player`, `zone`, `corridorX` et `corridorY`. Le personnage contient x/y, crédits, chapitre, morning, prénom et genre, ainsi que `loot` : stock de bactas, chance actuelle, butins scriptés reçus et équipement obtenu (`null` = valeur de départ du chapitre). Une sauvegarde sans `loot` ou abîmée reprend les valeurs de départ. Le butin est sauvegardé dès la fin du combat, sauf en exploration libre, où la sauvegarde est désactivée. Le chargement contrôle la version, les champs de création, la zone et les coordonnées numériques.

La clé historique `nerys-port-4` n'est ni lue, ni supprimée, ni écrasée ; ses drapeaux ne sont plus interprétés. Il n'y a pas de migration automatique : les deux scénarios sont incompatibles. Ce choix préserve l'ancienne donnée et évite de réintroduire un état obsolète.

En mode narratif seulement, les étapes du matin, la création et le bouton Sauvegarder écrivent le nouveau format ; pas d'état durable de combat. Le mode temporaire `FREE_EXPLORE=true` lance une session au quai et n'utilise aucune sauvegarde. Le nouveau format n'a pas encore été testé en navigateur avec le scénario narratif actif.

## Progression du simulateur

La clé indépendante `chains-of-destiny-simulation-xp-v1` conserve les niveaux et EXP des personnages d’essai, séparément de `chains-of-destiny-v1`. Si le stockage est indisponible, la progression reste en mémoire pendant la session. Ces données ne modifient pas la sauvegarde ni la progression du récit ; gains prévus pour l'histoire : [progression](../gameplay/PROGRESSION.md). Règles du simulateur : [combat](../gameplay/COMBAT.md#résultat-et-expérience-de-simulation).

La clé `chains-of-destiny-simulation-team-v1` stocke séparément les équipements et la composition des essais. Détails : [équipe](../gameplay/EQUIPE.md).

## Simulation ATB

[combat/flow.js](../../dist/combat/flow.js) capture `combatView.returnState` (scene, zone, heading, tag, titre, nœuds DOM). La simulation possède des PV, jauges et stocks indépendants ; ne modifie pas `s` ni les coordonnées d'exploration. `leaveTestFight()` restitue scène, zone, barre, contrôles et titre, vide l'état de la simulation. Les relances du simulateur ne recréent pas la capture initiale. En rencontre narrative, la restauration précède le callback unique qui transmet le résultat au futur système de quête.

🟡 L’essai d’introduction conserve en mémoire le personnage, la zone, la position, l’orientation et les visites. La sauvegarde est bloquée pendant l’essai ; retour possible avant ou après le réveil depuis le menu. Essais de combat et inventaire sont désactivés pendant cet essai.

Risques et tests : [KNOWN_ISSUES](../KNOWN_ISSUES.md), [TESTING](TESTING.md).

Deux autres clés locales : `chains-of-destiny-simulation-attributes-v1` (points d’attributs des essais ; une répartition supérieure aux points gagnés est ignorée) et `chains-of-destiny-options-v1` (taille et vitesse du texte).
