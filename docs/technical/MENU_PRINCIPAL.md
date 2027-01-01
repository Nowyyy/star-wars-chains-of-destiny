# Menu principal et logo du studio

✅ Écran titre au lancement, puis retour depuis Menu → Système → Quitter. 📋 Logo du studio à fournir. Essai sur un téléphone réel à faire.

## Déroulement

Lancement de la page → logo du studio (2,9 s, passé d'un toucher ou d'une touche) → menu principal. Le logo du studio ne revient pas quand on quitte une partie.

| Bouton | Effet |
|---|---|
| Continuer | Le jeu tel qu'il commence au spatioport. Hors exploration libre : dernière sauvegarde, et bouton grisé s'il n'y en a pas. |
| Nouvelle partie | Cinématique, puis réveil dans la chambre. « Retour au menu » pendant la cinématique. |
| Charger une partie | Désactivé, à venir |
| Options | Texte et commandes ; son à venir |
| Quitter | Tente de fermer l'onglet. Un navigateur le refuse en général : un message invite alors à le fermer. |

## Écran de chargement

Continuer, Nouvelle partie et Charger (quand il sera actif) passent par le même écran : barre de progression, conseil de jeu, puis fondu. Le menu ne télécharge que son décor, son logo et le vaisseau ; tout le reste attend cet écran.

- Quatre téléchargements à la fois, deux tentatives, 25 secondes de patience par fichier. Décors d'exploration et de combat obligatoires : s'il en manque un, « Réessayer » ou « Retour au menu ». Les autres images sont facultatives.
- Nouvelle partie ajoute les images de la cinématique.
- Durée minimale d'environ 1,7 seconde, 1,2 seconde aux passages suivants, où rien n'est téléchargé à nouveau.
- Liste des fichiers et conseils : [ressources.js](../../dist/accueil/ressources.js), à compléter quand le jeu utilise une nouvelle image. File d'attente : [chargement.js](../../dist/accueil/chargement.js). Test : [loading.test.js](../../tests/loading.test.js).

## Logo du studio

Déposer l'image (fond transparent ou noir) dans `dist/accueil/`, puis renseigner `STUDIO` au début de [accueil.js](../../dist/accueil/accueil.js) : `logo:'accueil/studio.webp'`, `name`, `note`. Sans image, le nom s'affiche ; il vaut provisoirement « Nom du studio ».

## Scène

- Le héros à gauche, Aurek à droite, de dos. Respiration désynchronisée, regard, épaules, posture et mèches au vent.
- Le vaisseau passe au loin, au-dessus de l'horizon, vu de côté et légèrement par-dessous ; il s'incline comme sa trajectoire. Les corps s'aplatissent sur le muret et y portent une ombre de contact.
- Un vaisseau tous les 45 à 90 secondes, le premier entre 9 et 16 secondes. Aurek le remarque, le héros suit, tous deux l'accompagnent, échangent un regard, puis reviennent à l'horizon. Une fois sur deux, Aurek le montre du doigt.
- Entre deux vaisseaux, un geste toutes les 13 à 26 secondes, jamais deux fois le même de suite : Aurek balance ses jambes, le héros se redresse sur ses mains, ou un regard complice. Le muret cache les mollets : on voit surtout les cuisses et le léger balancement du buste.
- Animations réduites demandées par le système : scène fixe, sans vaisseau.
- Le duo est toujours le héros garçon et Aurek ; il n'existe pas de version assise de l'héroïne.

## Fichiers

- [accueil.js](../../dist/accueil/accueil.js) : écran, boutons, cadrage et dessin. [accueil.css](../../dist/accueil/accueil.css) : mise en page, y compris téléphone couché.
- [scene.js](../../dist/accueil/scene.js) : rythme, regards et gestes, sans affichage ; durées dans `CUES`, `EVERY`, `ACTS`. Test : [title-scene.test.js](../../tests/title-scene.test.js).
- [amis.js](../../dist/accueil/amis.js) : les deux personnages assis, d'après [la réserve](../../reserve/menu-principal/README.md). Vaisseau : modèle de la cinématique.
