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

- **Basse résolution** : le canvas du jeu est réellement plus petit, puis agrandi sans lissage. Un gros pixel couvre toujours un nombre entier de pixels réels ; la largeur obtenue s'écarte donc un peu de la cible (293 et 234 sur un écran 390 × 3). Sur certains écrans de densité 2, Faible et Fort ont la même taille de pixels. Téléphone couché : la cible s'applique au petit côté.
- **Couleurs et tramage** : calque WebGL posé sur le canvas, à la même résolution. Le motif est fixe à l'écran.
- **Tremblement** : sommets arrondis sur une grille dans [actors.js](../../dist/actors.js), seulement en mouvement ; la tête reste stable. Coupé avec les animations réduites.
- **Écran cathodique** : calque CSS, dans [retro.css](../../dist/retro.css).
- **Inclure l'interface** : filtre SVG sur la page entière, coûteux, réservé à l'essai.
- **Sans scintillement** : `gameView.align` cale la caméra et les personnages sur la grille.
- **Textes de la scène** : `gameView.ink` donne un calque net au-dessus des étiquettes ; les valeurs de combat l'utilisent et s'écartent des étiquettes (`clearOfTags`).
- **Panne** : sans WebGL ou si le contexte est perdu, la scène s'affiche sur son canvas d'origine.

Un nouvel écran dessiné en canvas utilise `Retro.screen(canvas)` : `fit` avant le dessin, `present` après. La cinématique d'introduction n'est pas concernée. Les calques laissent passer les touches ; commandes et zones cliquables ne changent pas.

Contrôle : [retro.test.js](../../tests/retro.test.js).
