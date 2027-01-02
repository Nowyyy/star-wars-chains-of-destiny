# Geboth — carte et données du monde

✅ Dix zones présentes dans le prototype, dont les quatre salles de la mine ; aucun autre monde jouable détecté. 📋 Les variantes « attaque » des lieux extérieurs restent à faire.

**Validé** : des clones sont présents un peu partout sur Geboth avant l'attaque. Dans le prototype, seul CT-4092 est placé, au quai.

## Zones présentes

| ID | Lieu | Liaison(s) | Image |
|---|---|---|---|
| port | Spatioport | Sortie nord-centre → corridor | town.webp (exploration), port.webp (combat) |
| corridor | Allée des marchands | Gauche → port ; arche nord → mine ; marches en bas → residential | corridor.webp |
| residential | Quartier résidentiel | Gauche / haut → corridor ; porte à droite → home | residential.webp |
| mine | Entrée de la mine | Arche à gauche → corridor ; tunnel → galerie ; route inaccessible | mine.webp |
| galerie | Galerie principale | Gauche → mine, fermée en alerte ; tunnel → extraction ; arche de droite → collecte | normale et alerte |
| extraction | Salle d'extraction | Rails à gauche → galerie | normale |
| collecte | Point de collecte | Tunnel → galerie ; porte → securite | alerte |
| securite | Poste de sécurité | Porte double → collecte ; porte ouverte → mine, sans retour | alerte |
| home | Maison - RDC | Monter devant les marches → upstairs ; porte à marches en bas → residential | home.webp |
| upstairs | Maison - Étage | Palier gauche → home par les marches diagonales | upstairs.webp |

Salles de la mine : images dans [dist/mine/](../../dist/mine/), sols, obstacles, passages et taille du personnage dans [mine-rooms.js](../../dist/mine-rooms.js). L'état d'alerte (`s.mineAlert`) change l'image et ferme la sortie de la galerie ; Menu → Système → Développement → Mine pour le tester. Le poste de sécurité est peint de plus haut que les autres salles : le personnage y est incliné comme la caméra (`pitch`) et penche avec les verticales (`plumb`). Une salle sans image pour l'état demandé garde celle qui existe. Les salles affichées en rouge ont des gyrophares et des lanternes qui luisent (`beacons`, `lamps`) : la lumière reste autour des lampes, sans faisceau dans la salle, et tourne en trois secondes sans clignoter ; chaque gyrophare suit la pente de son arche ; immobile avec les animations réduites. Par la porte de service, le héros revient seul par la route, depuis la droite de l'image, et remonte sur le trottoir ; le joueur reprend alors la main. La route reste interdite en jeu.

Les seuils, coordonnées et chemins de transition sont dans [exploration/zones.js](../../dist/exploration/zones.js) et [transitions.js](../../dist/transitions.js). Voir [Exploration](../gameplay/EXPLORATION.md).

Le quai abrite Mara, Venn, CT-4092. Lanternes et balises font partie du décor peint. La piste d’atterrissage, au premier plan, est inaccessible : la place s’arrête au garde-corps. CT-4092 garde l’ouverture et interpelle le joueur à chaque approche ; le joueur recule ensuite de quelques pas. Les autres cartes sont des décors navigables.

## Rôle de la mine dans le prologue

📋 Conception validée. Les salles existent ; travail, combats, soins et explosion restent à faire.

| Lieu | Liaisons | Rôle |
|---|---|---|
| Galerie principale | Carrefour : entrée de la mine, salle d'extraction, point de collecte | Premier combat |
| Salle d'extraction | Galerie principale | Travail sur la foreuse, puis explosion |
| Point de collecte | Galerie principale, poste de sécurité | Livraison du gaz, combat |
| Poste de sécurité | Point de collecte ; porte de service vers les abords de l'entrée de la mine | Soins, blasters, puis combat |

- Après l'explosion, un éboulement bloque la sortie normale de la galerie.
- Parcours d'attaque : salle d'extraction, galerie principale, point de collecte, poste de sécurité, entrée de la mine ; puis allée des marchands, quartier résidentiel et spatioport.
- Variantes « attaque » à prévoir : entrée de la mine, allée des marchands, quartier résidentiel, spatioport. Dans la mine : éclairage de secours.
- Images manquantes : extraction en alerte (explosion), collecte en éclairage normal (livraison du gaz avant l'attaque). Poste de sécurité en éclairage normal seulement si le joueur doit le voir avant.

Ennemis de chaque lieu : [PROGRESSION](../gameplay/PROGRESSION.md). Déroulement : [PROLOGUE](../story/PROLOGUE.md).

## Modifier les données

[monde.json](../../dist/donnees/monde.json) est la référence des noms et objectifs affichés :
- `planete_active` pointe sur l'identifiant de la planète (`geboth`), `planetes[...].nom` et `zones` donnent les libellés.
- `objectifs` donne les intitulés existants ; `indications` contient les aides propres aux zones.
- Ne pas renommer un identifiant logique sans adapter ses références ; modifier les valeurs textuelles pour changer un nom affiché.
- Ajouter un nouvel objectif dans les données ne suffit pas à le déclencher : relier son identifiant au futur système de quête. Les entrées de l'ancienne quête de paie ont été supprimées.
- Le jeu recharge le JSON à l'ouverture et au retour au premier plan (pas de cache navigateur), met à jour les libellés lorsque possible. En cas d'erreur, valeurs de secours et avertissement console.
- JSON UTF-8 valide, pas de virgule finale ou commentaire. Les joueurs voient les modifications après republication du site.

Ressources et direction graphique : [Art](../art/ART_DIRECTION.md).
