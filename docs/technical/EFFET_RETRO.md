# Effet rétro

✅ Rendu façon PS1 du décor, des personnages et des effets de combat. Dosage Fort et interface nette validés ; fluidité non mesurée sur un téléphone réel.

## Réglages

Options › Effet rétro : Désactivé, Faible, Fort (par défaut). Choix conservé avec les autres options. Toutes les valeurs sont dans `PRESETS`, au début de [retro.js](../../dist/retro.js) :

| | Faible | Fort |
|---|---|---|
| Largeur visée | 320 | 240 |
| Niveaux par couleur | 32 | 32 |
| Tramage 4 × 4 | 60 % | 150 % |
| Tremblement des sommets | 40 % | 100 % |
| Écran cathodique | coupé | coupé |

Essai : Système › Développement › Régler l'effet rétro. Un curseur par effet (0 le coupe) et « Inclure l'interface », par-dessus le jeu, combat compris. Les curseurs ne sont pas conservés ; les valeurs retenues se recopient dans `PRESETS`.

## Fonctionnement

- **Ordre** : scène dessinée deux fois plus grande que le résultat, réduite par moyenne (anti-aliasing), couleurs et tramage, puis agrandissement net. Rien n'est lissé après la pixelisation.
- **Basse résolution** : l'image finale est réellement petite, puis agrandie sans lissage. Un gros pixel couvre toujours un nombre entier de pixels réels ; la largeur obtenue s'écarte donc un peu de la cible (293 et 234 sur un écran 390 × 3). Sur certains écrans de densité 2, Faible et Fort ont la même taille de pixels. Téléphone couché : la cible s'applique au petit côté.
- **Couleurs et tramage** : calque WebGL posé sur le canvas. En exploration, le motif suit le décor : rien ne fourmille quand la caméra avance.
- **Tremblement** : sommets arrondis sur une grille dans [actors.js](../../dist/actors.js), seulement en mouvement ; la tête reste stable. Coupé avec les animations réduites.
- **Écran cathodique** : calque CSS, dans [retro.css](../../dist/retro.css).
- **Inclure l'interface** : filtre SVG sur la page entière, coûteux, réservé à l'essai.
- **Sans scintillement** : `gameView.align` cale la caméra et les personnages sur la grille.
- **Textes de la scène** : `gameView.ink` donne un calque net au-dessus des étiquettes ; les valeurs de combat l'utilisent et s'écartent des étiquettes (`clearOfTags`).
- **Panne** : sans WebGL ou si le contexte est perdu, la scène s'affiche sur son canvas d'origine.

## Images sans brisures

Dans [smooth.js](../../dist/smooth.js), avec ou sans effet rétro :

- **Modèles** (`Mesh`) : triangles tracés par WebGL avec anti-aliasing, à la taille d'affichage. `setModelDetail` choisit la précision par paliers, `drawModel` dessine. Sans WebGL, l'ancien tracé logiciel prend le relais.
- **Décors** (`Mips.draw`, à utiliser à la place de `drawImage`) : versions deux fois plus petites calculées une fois, choisies selon la taille réelle à l'écran.
- **Sol de l'intro encerclée** (`Floor`) : calculé point par point avec mipmaps ; les bandes restent en secours.
- **Densité** : sans effet, jusqu'à 3 pixels par point, la densité réelle des téléphones.
- **Qualité automatique** (`QUALITY` dans retro.js) : sous 43 images par seconde environ, baisse d'un palier, deux au plus. Si rien ne s'améliore, l'appareil est bridé ailleurs et la qualité revient. Contrôle : [smooth.test.js](../../tests/smooth.test.js).

## Nouvel écran

Un nouvel écran dessiné en canvas utilise `Retro.screen(canvas)` : `fit` avant le dessin, `present` après. La cinématique d'introduction n'est pas concernée. Les calques laissent passer les touches ; commandes et zones cliquables ne changent pas.

Contrôle : [retro.test.js](../../tests/retro.test.js).
