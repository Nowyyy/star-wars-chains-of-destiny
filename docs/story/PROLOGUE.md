# Scénario et prologue

Ce document décrit la conception validée et le socle conservé. L'ancien scénario prototype a été retiré du code sur demande ; l'historique Git permet de le consulter sans le réintroduire.

## Vision validée

Le protagoniste, pauvre, travaille à la mine pour survivre et ne voit pas d'avenir sur sa planète. Une bataille lui offre une chance de partir en se faisant passer pour un clone mort. Le protagoniste et son compagnon peuvent se retrouver dans la grotte, hors des regards, où ils trouvent les tenues et se changent. La guerre, la survie et le prix moral de l'imposture sont au centre du récit.

Choix du joueur : être découvert rapidement ou non ; manifestations possibles de la Force (claire, sombre ou aucune) selon ses actes. La période retenue est celle de l'Attaque des clones, et non le concept d'Ancienne République antérieur.

## 🟡 Introduction générale : essai

- Départ depuis le menu pause, clé → « Revoir l’intro » pour les essais.
- À vitesse normale, la phrase bleue sur noir apparaît en 1 s et s’efface de 4 à 5 s. Le logo STAR WARS centré recule de 6 à 16 s, puis CHAINS OF DESTINY ouvre le texte incliné.
- Pas de création de personnage, saisie du nom ni démarrage de quête pour ce test.
- Préserver l'état précédent et rendre possible le retour ; donner le contrôle au réveil.
- Le texte incliné à 35° défile sur toute la hauteur pendant 90 s à vitesse normale. Maintenir le doigt ou le clic hors boutons accélère toute la cinématique ×8 jusqu’au relâchement. Toucher la scène ou déplacer la souris rappelle les commandes. Sans musique.
- Geboth rejoint le centre en 10 s et reste fixe 4 s. Un Venator 3D à facettes, rendu dans un canevas adapté au format de l’écran depuis [le maillage](../../dist/venator.json) exporté par [Blender](../../art/export-venator.py), survole la caméra en gros plan dans l’axe de la proue, sans roulis ni inclinaison latérale, pendant environ 6 s puis s’éloigne vers Geboth, propulseurs visibles ([modèle Blender](../../art/venator.blend), [image de secours](../../dist/venator.webp)). Deux plans d’étoiles remontent plus lentement et s’arrêtent avec elle. Son nom apparaît en bas à gauche dès l’arrêt. Le cercle à bord diffus part au-delà des coins, se ferme puis se rouvre sur la chambre en 3,7 s par phase. Les commandes et le message de réveil apparaissent en fondu sur 1 s, à partir de 2 s après la réouverture complète, sauf en cas de saut manuel.
- « Passer au réveil » et « Retour à la partie » ; après le réveil, le menu permet de terminer l’essai. Aucun démarrage de quête. Le personnage est placé dans la chambre sans animation de réveil spécifique.
- Sources : [intro.js](../../dist/intro.js), [intro.css](../../dist/intro.css), intégration dans [exploration/intro-preview.js](../../dist/exploration/intro-preview.js).

## 📋 Journée et attaque — version de conception

- Le vrai prologue commence avec un personnage créé (prénom et garçon/fille). Frigo puis tenue de mineur à l'étage avant de sortir.
- Le contremaître impose le retour au travail dans les profondeurs de la mine ; pas de choix sur les conduites.
- Lors de l'attaque, les premières armes peuvent être récupérées sur les deux premiers droïdes abattus.
- Trouver des armures dans la grotte uniquement avec les deux personnages et se changer discrètement ; récupérer sur les clones des blasters plus puissants avec accès à la rafale.
- Préciser le déroulement exact des rencontres, le trajet et les conséquences de la fuite avant intégration. Le rôle exact du compagnon et ses embranchements futurs restent à valider.

## 🟡 Socle conservé

- Création minimale : prénom (24 caractères maximum), garçon/fille, placement au RDC.
- `morning=0,1,2` : manger au frigo, prendre tenue près du lit à l'étage, sortir. Sortie et montée sont bloquées avant les obligations.
- En `FREE_EXPLORE=true`, aucune de ces étapes n'est déclenchée au démarrage, qui se fait au spatioport.
- L'ancienne quête de paie, son filtre, la vanne, les anciennes branches historiques et les anciens combats sont supprimés. Les nouveaux déclencheurs de l'histoire devront appeler `startEncounter` (voir [Combat](../gameplay/COMBAT.md)).
- Aucun parcours après la matinée n'est encore implémenté dans cette nouvelle base.

## Personnages et lieux

- Protagoniste : travailleur, prénom et genre configurables ; ancien billet reçu de son père.
- Mara : compagne/alliée du prototype, mécanicienne selon ses dialogues.
- Venn : contremaître.
- CT-4092 (« Six ») : soldat rencontré sur le quai ; CT-7186 (« Fil ») : référence historique à confirmer dans le futur prologue.
- Droïde/B1 et Medic : unités de simulation, non compagnons persistants.
- Geboth et lieux : [GEBOTH](../world/GEBOTH.md).

## Sources/dépendances

[exploration/state.js](../../dist/exploration/state.js) : `fresh` ; [exploration/main.js](../../dist/exploration/main.js) : `characterSetup` ; [exploration/input.js](../../dist/exploration/input.js) : `use` ; [interface/pause-menu.js](../../dist/interface/pause-menu.js) : `menu`. [monde.json](../../dist/donnees/monde.json) : noms et objectifs. [DIALOGUES](DIALOGUES.md) : textes et séparation des règles. [SAVE_SYSTEM](../technical/SAVE_SYSTEM.md) : persistance.
