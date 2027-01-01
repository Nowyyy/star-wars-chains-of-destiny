# Direction artistique, ressources, animations et audio

## Direction

Pixel art HD et impression de profondeur isométrique/2,5D, ancrage industriel sombre, éclairages chauds et froids, couleurs cyan/doré pour l'interface. Conserver les décors actuels lors des évolutions ciblées. Les créations de visuels finaux restent expérimentales.

## Inventaire graphique de la source

| Ressource dans dist | Dimensions | Utilisation |
|---|---:|---|
| [town.webp](../../dist/town.webp) | 1254 × 1254 | Spatioport d'exploration : place et piste d'atterrissage |
| [port.webp](../../dist/port.webp) | 1086 × 1448 | Arrière-plan spatioport, combat et fond UI ; affiché net, sans filtre ni déformation (rogné pour remplir la scène) |
| [corridor.webp](../../dist/corridor.webp) | 1536 × 614 | Allée marchande |
| [residential.webp](../../dist/residential.webp) | 1536 × 723 | Quartier |
| [mine.webp](../../dist/mine.webp) | 1712 × 919 | Entrée mine : arche, tunnel et route |
| [mine/](../../dist/mine/) | 1536 × 1024 | Salles de la mine : galerie normale et en alerte, extraction normale, collecte et sécurité en alerte |
| [home.webp](../../dist/home.webp) | 1536 × 1024 | Maison RDC |
| [upstairs.webp](../../dist/upstairs.webp) | 1536 × 1024 | Étage |
| [faces.webp](../../dist/faces.webp) | 1254 × 1254 | Planche 4 × 4 de portraits |
| [clone-portrait.png](../../dist/clone-portrait.png) | 1200 × 1200 | Buste du clone casqué, fond transparent |
| [aurek-expressions.webp](../../dist/portraits/aurek-expressions.webp) | 2560 × 512 | Cinq bustes cadrés dans [battle.css](../../dist/battle.css) pour le groupe et les dialogues |
| [Joueur](../../dist/portraits/joueur/) | 512 × 512 | Cinq expressions par version, bustes WebP transparents |

Les neuf fichiers ci-dessus sont les images suivies du dépôt. L'origine/licence n'est pas renseignée dans les sources. Aucune ressource audio suivie.

## Personnages/props

[actors.js](../../dist/actors.js) rend des volumes procéduraux par rasterisation logicielle (projection orthographique, triangles et profondeur), dans des canvases 208 × 196 réutilisés comme sprites. `actor3d(id,angle,step,armed,pose)`, `sprite()`, `prop3d()` rendent les personnages, caisse, barricade et terminal. Cache séparé des boucles d'attente et poses d'action.

Identifiants constatés : 0 héros, 1 Mara/Medic réutilisé en simulation, 2/3 droïdes historiques, 4 soldat, 5 Venn, 6 droïde articulé du simulateur, 8 Aurek procédural (veste sombre, pantalon beige, accents ocre, équipement de gaz et mèches brun-roux relevées). Le garçon porte une frange courte ondulée et la fille un carré asymétrique sans attache ; les visages restent simplifiés. Le héros procédural a deux variantes : garçon (0, par défaut) et fille (7), partageant une tenue de mineur beige et brune et des lunettes ambrées. La clé du menu Pause permet de changer de variante ; exploration et combat reprennent ce choix. Ce sont des volumes et couleurs procéduraux inspirés des portraits, sans maillage UV ni textures finales.

Les modèles/animations provisoires peuvent être remplacés indépendamment des règles de combat, avec validation visuelle.

## Animations

- Exploration : cycle de marche, orientation, éclairage, particules, brume, vol au loin, fondu et marche entrée/sortie.
- Combat : poses et gestes décrits dans [ANIMATIONS](ANIMATIONS.md) ; éclair de tir, trajectoires, impacts, abris et valeurs affichées dans [combat/effects.js](../../dist/combat/effects.js).
- Durées : [combat-config.json](../../dist/combat-config.json) définit notamment 2650 ms tir, 3050 couvert, 3450 rafale, bâton 2200 ms ([animations](ANIMATIONS.md)), 4200 intro et 6800 orbite. Certaines variantes d'introduction durent 5200 ms dans le code.
- Les appuis et les ancres suivent le sol/rendu ; tests de posture et cadrage disponibles.

[battle-stage.js](../../dist/battle-stage.js) : zoom, caméra, projection, rotations, plan individuel/rangs, plan d'ensemble et panorama. Les trois anciennes introductions coexistent avec de nouvelles variantes ; lancement tiré au hasard, chaque variante passant une fois avant de revenir ; cycles par couple acteur/cible pendant les actions. L'encerclement inclut deux rotations basses en sens opposés avec sol projeté et décor panoramique ; ce n'est pas une ville entièrement modélisée en 3D. Réduction de mouvement utilisée pour les zooms/secousses et le passage des introductions.

## Interface et audio

HUD et panneau tactiles gérés dans [base.css](../../dist/base.css) et [battle.css](../../dist/battle.css), portraits, jauges, textes de statut, fenêtres d'inventaire/réglages. Détails et dimensions dans [CONTROLS](../technical/CONTROLS.md).

❓ Aucun fichier audio ni moteur sonore observé. Musique, ambiance, sons d'interface, pas, tirs et voix éventuelles sont à définir ; ne pas annoncer un audio déjà intégré. Toute ressource à intégrer doit être autorisée et sa provenance documentée.

Pour tout nouveau buste, laisser environ 5 % au-dessus de la tête et prolonger les épaules jusqu’au bord inférieur. Le groupe et les dialogues utilisent le même cadrage. Les variantes du joueur sont cadrées directement dans les fichiers WebP.
