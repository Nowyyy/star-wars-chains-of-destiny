# Exploration, déplacement, inventaire et objectifs

✅ Déplacement et transitions présents ; 🟡 inventaire préparatoire ; ancienne quête retirée.

## Déplacement

- Deux conventions de coordonnées : quai en pourcentages de la carte (position `s.x/y`), autres zones `corridorX` (0–850) et `corridorY` normalisé. `move(dt)` vérifie le mode, la pause et les transitions.
- Quai : accélération et décélération, diagonales normalisées, collisions avec les PNJ et les bords de la place. `ZoneTransitions.portClamp()` définit ces bords en pixels du décor et fait glisser le joueur le long des côtés obliques. Le garde-corps est redessiné devant les personnages. Clic au sol déplace vers une destination ; `route()` calcule un chemin discret à 8 directions pour rejoindre des objectifs/PNJ.
- Autres zones : déplacement clavier/pad, seuils et obstacles propres à la zone ; pas de détection de clic sur le décor pour marcher.
- Salles de la mine : sol en contour libre, en pixels de l'image ; le personnage glisse le long des bords obliques et prend un passage en poussant contre lui (`MineRooms.step`).
- `ZoneTransitions.plan()` décrit sortie, apparition, entrée, sens ; `advance()` progresse sans saut. `updateTransition()` verrouille les commandes et enchaîne marche, fondu noir, changement de zone, réapparition et marche d'entrée.
- La carte et ses liaisons sont dans [GEBOTH](../world/GEBOTH.md), les commandes dans [CONTROLS](../technical/CONTROLS.md).

## Interactions et objets

Au quai, cliquer un personnage ou utiliser Interagir à proximité. Les dialogues neutres des personnages alternent selon les visites, sans embranchement d'ancienne quête. L'interaction avec les PNJ est limitée au quai.

L’inventaire filtre par catégorie dans une grille de quatre par quatre, prolongée par rangées si nécessaire. Toucher un objet ouvre sa fiche dans un volet ; le toucher de nouveau ou Échap la referme. Les lieux du journal sont regroupés par planète d’après `monde.json`. Il contient les bactas du groupe ([butin](BUTIN.md), utilisables en combat seulement), les objets d’équipement et le billet périmé, dont Examiner ouvre le dialogue maison.billet. Le billet apparaît une fois pris dans la chambre ; en exploration libre, il est déjà là. Les grenades du simulateur n’y figurent pas.

Le journal affiche [journal.json](../../dist/donnees/journal.json). Son contenu est un exemple tiré de la maquette : aucune étape n’est reliée au jeu. « Suivre » place l’étape en cours dans le bandeau jusqu’au rechargement.

Le stock d'objets de combat ATB est indépendant (voir [Combat](COMBAT.md)). Aucun commerce, transfert, équipement actif ni gestion générale de quantité constatés.

## Objectifs et progression

La création minimale et les obligations du matin (`morning`) restent dans le socle narratif, désactivé ; elles suivent le [réveil validé](../story/PROLOGUE.md#réveil--validé). L'exploration libre démarre au quai sans objectif ni quête active. Pas d'XP/niveau/arbre de compétences constaté.

Les libellés sont externalisés dans [monde.json](../../dist/donnees/monde.json) ; les futurs déclencheurs de quête devront être implémentés dans le code. Voir [Prologue](../story/PROLOGUE.md) pour les choix et [futur travail](../TODO.md).

## Sources

[exploration/movement.js](../../dist/exploration/movement.js) : `move`, `free`, `route`, `talk`. [exploration/input.js](../../dist/exploration/input.js) : `use`. [exploration/zones.js](../../dist/exploration/zones.js) : `changeZone`. [exploration/scenery.js](../../dist/exploration/scenery.js) : décors. [interface/hud.js](../../dist/interface/hud.js) : `explore`. [interface/inventory.js](../../dist/interface/inventory.js) : `inventory`. [transitions.js](../../dist/transitions.js) : chemins entre zones. [index.html](../../dist/index.html) : layout et commandes.

Le bandeau affiche « Geboth — zone » et l’objectif ou « Exploration libre ». Le bouton Journal ouvre un avis de disponibilité future. Aucune quête, aucun briefing ni état de progression ne sont simulés.
