# Animations de combat

✅ Attente, tir, rafale, touché, à couvert, tir à couvert, K.-O., grenade, soutien et attaques au bâton, pour tous les combattants. Essai sur un téléphone réel à faire.

## Fonctionnement

Les personnages sont des volumes 3D recalculés à chaque image par [actors.js](../../dist/actors.js), sans image ni animation enregistrée. En combat, toutes les pièces suivent un squelette :

| Fichier | Rôle |
|---|---|
| [combat/rig.js](../../dist/combat/rig.js) | Os, articulations et prises des armes ; deux gabarits, humain et droïde |
| [combat/motion.js](../../dist/combat/motion.js) | Poses et courbes : attente, visée, recul, touché, abri, chute, pas |
| [combat/staff.js](../../dist/combat/staff.js) | Attaques au bâton |
| [combat/poses.js](../../dist/combat/poses.js) | Choix de la pose selon l'action en cours |

- Bras, avant-bras, cuisses et tibias ont une longueur fixe ; coudes et genoux se plient en conséquence.
- L'arme est attachée à la main principale, l'autre main tient un point fixe de l'arme. Si un bras manque de portée, toute l'arme se rapproche : aucune main ne glisse.
- Chaque pied reste à un point fixe du sol entre deux pas ; le bassin descend si l'appui est loin.
- Quand le corps pivote, les pieds restent en place puis se replacent l'un après l'autre.
- Le mouvement part des hanches, puis le buste, puis les bras.
- Vers la gauche, la garde est en miroir, pour que le buste reste visible. Ce sens est choisi une fois par combat.

## Gestes

- **Attente** : respiration lente, décalée d'un personnage à l'autre ; le droïde tourne seulement la tête. Supprimée si le système demande de réduire les animations, comme la secousse et la caméra.
- **Tir et rafale** : mise en joue, canon dirigé vers la cible à l'écran, recul de 35 ms puis retour plus lent ; en rafale, l'arme remonte à chaque tir.
- **Touché** : buste en arrière et un pas de recul, retour en garde en 0,62 s. Les tirs intermédiaires d'une rafale donnent un simple sursaut.
- **À couvert** : genoux pliés, buste baissé, arme contre le corps.
- **K.-O.** : les genoux cèdent, puis le corps bascule et reste au sol, arme à côté ; 0,72 s.
- **Droïde** : chaque geste avance en trois élans séparés par des arrêts nets.

## Attaque au bâton

Instants en secondes, dans `TIME` : départ 0,06 ; arrivée 0,62 ; préparation 0,25 ; frappe 0,12, impact à 0,99 ; fin du geste 0,20 ; retour à reculons de 1,24 à 2,08 ; fin à 2,20. Les dégâts, l'effet et l'arrivée du bâton partagent le même instant. La durée des attaques au bâton vient de ce fichier, plus de `animationMs`. Les jauges ATB sont arrêtées pendant une action : leur vitesse ne change pas.

Les poses (`GUARD`, `RUN`, `MOVES`) se règlent en unités du modèle, le bâton dans le repère du buste. Le coup puissant ajoute un saut.

## Page de test

[essai-animations.html](../../dist/essai-animations.html) fait tourner le vrai combat avec une horloge pilotée : vitesse, pause, image par image, curseur et planche de huit images. Son stockage est en mémoire, la sauvegarde du joueur n'est pas touchée.

Contrôles automatiques : [stance.test.js](../../tests/stance.test.js) et [staff.test.js](../../tests/staff.test.js).
