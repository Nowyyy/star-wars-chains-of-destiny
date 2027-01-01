# Animations

✅ Attente, tir, rafale, touché, à couvert, tir à couvert, mort, grenade, soutien et attaques au bâton, pour tous les combattants. Essai sur un téléphone réel à faire.

## Fonctionnement

Les personnages sont des volumes 3D recalculés à chaque image par [actors.js](../../dist/actors.js), sans image ni animation enregistrée. En combat, toutes les pièces suivent un squelette :

| Fichier | Rôle |
|---|---|
| [combat/rig.js](../../dist/combat/rig.js) | Os, articulations et prises des armes ; deux gabarits, humain et droïde |
| [combat/motion.js](../../dist/combat/motion.js) | Poses et courbes : attente, visée, recul, touché, abri, mort, pas |
| [combat/staff.js](../../dist/combat/staff.js) | Attaques au bâton |
| [combat/poses.js](../../dist/combat/poses.js) | Choix de la pose selon l'action en cours |

- Bras, avant-bras, cuisses et tibias ont une longueur fixe ; coudes et genoux se plient en conséquence.
- L'arme est attachée à la main principale, l'autre main tient un point fixe de l'arme. Si un bras manque de portée, toute l'arme se rapproche : aucune main ne glisse.
- Chaque pied reste à un point fixe du sol entre deux pas ; un pied trop loin du corps se décolle, talon levé.
- Debout, les jambes sont presque droites : la hauteur du bassin est calculée depuis les pieds (`tall` dans rig.js), pas réglée dans les poses. Pendant une attaque au bâton elle est lissée d'avance (`ride` dans staff.js), pour un corps sans à-coup. Seuls l'abri et la mort plient les genoux.
- Quand le corps pivote, les pieds restent en place puis se replacent l'un après l'autre.
- Le mouvement part des hanches, puis le buste, puis les bras.
- Vers la gauche, la garde est en miroir, pour que le buste reste visible. Ce sens est choisi une fois par combat.

## Hors combat

Le héros, l'héroïne et Aurek utilisent le même squelette en exploration, avec [exploration/gait.js](../../dist/exploration/gait.js). Mara, Venn et le clone de garde gardent leur pose fixe.

- **Marche** : chaque pied posé reste à un point fixe du décor. La longueur du pas suit la vitesse réelle, donc l'allure est plus calme dans la maison qu'au quai. Le bassin suit une oscillation régulière, à portée des jambes : un pied trop loin se décolle, il ne tire jamais le corps vers le bas. Jambe d'appui tendue, genou plié seulement au passage, bras presque droits qui balancent depuis l'épaule à l'opposé des jambes, demi-tour vif mais progressif.
- **Arrêt** : le pied en l'air se pose, puis chacun reprend sa place d'un petit pas.
- **Attente** : respiration, poids d'une jambe sur l'autre, clignement, et un geste toutes les 5 à 10 secondes, jamais deux fois le même de suite : regarder autour de soi, réajuster les bretelles du sac, se gratter la nuque, se reposer sur une jambe. Immobile si le système demande de réduire les animations ; la marche reste.

La vitesse de déplacement et les collisions ne changent pas. Contrôle : [gait.test.js](../../tests/gait.test.js).

## Lancement des combats

Tirage au hasard dans [combat/flow.js](../../dist/combat/flow.js) (`INTROS`) : toutes les variantes passent avant qu'une seule revienne, jamais deux fois de suite la même. Coupé avec les animations réduites ; un bouton permet de passer.

- **Plans de caméra** (numéros 0 à 7), dans [battle-stage.js](../../dist/battle-stage.js).
- **Scènes jouées**, dans [combat/openings.js](../../dist/combat/openings.js), durées dans `LENGTH` :

| N° | Scène | Face à face | Encerclement |
|---|---|---|---|
| 10 | Entrée en courant : jambes de la marche d'exploration, arme levée au freinage | oui | non |
| 11 | Écran partagé : une caméra par moitié, réunies sur le plan d'ensemble | oui | non |
| 12 | Vue du droïde : viseur rouge, cibles verrouillées l'une après l'autre | oui | oui |
| 13 | Réveil des droïdes : scène sombre, yeux allumés un par un | oui | oui |
| 14 | Plongée du ciel : des vaisseaux jusqu'au quai | oui | oui |
| 15 | Tir de sommation : un tir au ralenti passe au-dessus du héros | oui | oui |

Chaque scène finit exactement sur le plan et les poses du combat. Contrôle : [opening.test.js](../../tests/opening.test.js).

## Gestes de combat

- **Attente** : respiration lente, décalée d'un personnage à l'autre ; le droïde tourne seulement la tête. Supprimée si le système demande de réduire les animations, comme la secousse et la caméra.
- **Tir et rafale** : mise en joue, canon dirigé vers la cible à l'écran, recul de 35 ms puis retour plus lent ; en rafale, l'arme remonte à chaque tir.
- **Touché** : buste en arrière et un pas de recul, retour en garde en 0,62 s. Les tirs intermédiaires d'une rafale donnent un simple sursaut.
- **À couvert** : genoux pliés, buste baissé, arme contre le corps.
- **Mort** : voir ci-dessous.
- **Droïde** : chaque geste avance en trois élans séparés par des arrêts nets.

## Mort

Le coup fatal choisit l'animation ; le corps, l'arme ou les pièces restent au sol jusqu'à la fin du combat. L'action en cours attend la fin de la chute, jauges à l'arrêt.

| | Coup normal | Coup critique |
|---|---|---|
| Humain | 1,5 s : à genoux, arme lâchée, main sur la plaie, puis chute en avant ou sur le côté | 0,8 s : projeté en arrière, l'arme vole et retombe |
| Droïde | 0,9 s : bascule d'un bloc, en avant ou en arrière | 1,5 s : explose en une cinquantaine de pièces |

L'arme et les pièces suivent leur propre chute, avec un rebond. Un corps projeté ne sort pas de l'écran. Les variantes (avant, côté, arrière) sont tirées au hasard.

## Attaque au bâton

Instants en secondes, dans `TIME` : départ 0,06 ; arrivée 0,62 ; préparation 0,25 ; frappe 0,12, impact à 0,99 ; fin du geste 0,20 ; retour à reculons de 1,24 à 2,08 ; fin à 2,20. Les dégâts, l'effet et l'arrivée du bâton partagent le même instant. La durée des attaques au bâton vient de ce fichier, plus de `animationMs`. Les jauges ATB sont arrêtées pendant une action : leur vitesse ne change pas.

Les poses (`GUARD`, `RUN`, `MOVES`) se règlent en unités du modèle, le bâton dans le repère du buste. Le coup puissant ajoute un saut.

## Page de test

[essai-animations.html](../../dist/essai-animations.html) fait tourner le vrai combat avec une horloge pilotée : vitesse, pause, image par image, curseur et planche de huit images. Son stockage est en mémoire, la sauvegarde du joueur n'est pas touchée.

Contrôles automatiques : [stance.test.js](../../tests/stance.test.js) et [staff.test.js](../../tests/staff.test.js).
