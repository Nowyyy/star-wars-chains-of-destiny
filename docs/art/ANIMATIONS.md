# Animations de combat

🟡 Étape 1 faite : bâton (garde, coup, coup puissant). 📋 Étape 2 à valider : attente, tir, rafale, touché, à couvert, K.-O. et droïde.

## Fonctionnement

Les personnages sont des volumes 3D recalculés à chaque image par [actors.js](../../dist/actors.js), sans image ni squelette enregistré. Le porteur de bâton utilise un squelette calculé dans [combat/staff.js](../../dist/combat/staff.js) ; les autres gardent pour l'instant l'ancienne déformation du modèle.

- Bras, avant-bras, cuisses et tibias ont une longueur fixe ; coudes et genoux se plient en conséquence.
- Le bâton est attaché à la main principale, l'autre main tient un point fixe du bâton. Si un bras manque de portée, tout le bâton se rapproche : aucune main ne glisse.
- Chaque pied reste à un point fixe du sol entre deux pas ; le bassin descend si l'appui est loin.
- Le mouvement part des hanches, puis le buste, puis les bras.
- Vers la gauche, la garde est en miroir, pour que le buste reste visible. Ce sens est choisi une fois par combat.

## Attaque au bâton

Instants en secondes, dans `TIME` : départ 0,06 ; arrivée 0,62 ; préparation 0,25 ; frappe 0,12, impact à 0,99 ; fin du geste 0,20 ; retour à reculons de 1,24 à 2,08 ; fin à 2,20. Les dégâts, l'effet et l'arrivée du bâton partagent le même instant. La durée des attaques au bâton vient de ce fichier, plus de `animationMs`. Les jauges ATB sont arrêtées pendant une action : leur vitesse ne change pas.

Les poses (`GUARD`, `RUN`, `MOVES`) se règlent en unités du modèle, le bâton dans le repère du buste. Le coup puissant ajoute un saut.

## Page de test

[essai-animations.html](../../dist/essai-animations.html) fait tourner le vrai combat avec une horloge pilotée : vitesse, pause, image par image, curseur et planche de huit images. Son stockage est en mémoire, la sauvegarde du joueur n'est pas touchée.

Contrôle automatique : [staff.test.js](../../tests/staff.test.js).
