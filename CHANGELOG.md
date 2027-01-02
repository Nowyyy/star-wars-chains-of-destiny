# Journal des modifications

- Mine en alerte : plus de faisceaux dans les salles, la lumière reste autour des gyrophares et des lanternes.
- Mine : gyrophares dans les salles en alerte, marche plus rapide, entrée par toute la largeur du tunnel et sortie par toute l'ouverture de la galerie ; retour du poste de sécurité par la route.
- Intérieur de la mine : galerie, extraction, collecte et poste de sécurité reliés entre eux et à l'entrée, sols détectés, état d'alerte avec éboulement.
- Matin : réveil dans la chambre, repas, puis billet du père ; plus d'étape d'habillage.
- Documentation du prologue mise à jour : réveil, billet du père, clones, choix des armures, zones de la mine, progression et rencontres. Nouveau document [PROGRESSION](docs/gameplay/PROGRESSION.md). Aucun changement du jeu.
- Combat : six nouvelles scènes de lancement, entrée en courant, écran partagé, vue du droïde, réveil des droïdes, plongée du ciel et tir de sommation.
- Combat : mise en scène du lancement tirée au hasard, sans revoir la même avant d’avoir vu les autres.
- Menu principal : bouton « Quitter » retiré.
- Images sans brisures dans tout le jeu : modèles 3D avec anti-aliasing, décors réduits proprement, densité réelle des téléphones, sol de l'intro encerclée et vaisseau de la cinématique plus nets ; qualité ajustée automatiquement si le jeu ralentit.
- Effet rétro façon PS1 dans les options : basse résolution, 32 niveaux par couleur, tramage, léger tremblement des modèles ; écran cathodique et interface incluse en mode test.
- Combat : les valeurs de dégâts ne passent plus sous les étiquettes des adversaires.
- Logo du studio : version plein écran, sans élément coupé.
- Combat : jambes presque droites en garde, au tir, au coup reçu et pendant les attaques au bâton, humains et droïdes ; genoux pliés seulement à couvert et à la mort.
- Logo animé de No Way Studio au lancement.
- Exploration : le corps ne se baisse plus par à-coups à la marche, ni au départ quand le décor recale le personnage ; le bassin suit une courbe régulière.
- Exploration : jambes et bras tendus à la marche et à l’arrêt, pour une allure naturelle.
- Écran de chargement entre le menu principal et le jeu ; le menu ne télécharge plus les décors de la partie.
- Exploration : nouvelle marche et nouvelle attente du héros, de l’héroïne et d’Aurek ; pieds qui ne glissent plus, gestes d’attente variés.
- Menu principal : vaisseau plus lointain et plus haut dans le ciel, à l’angle naturel ; les deux amis reposent vraiment sur le muret.
- Menu principal animé : le héros et Aurek face à Geboth, passages de vaisseaux, emplacement pour le logo du studio. « Quitter » y ramène, « Nouvelle partie » lance la cinématique.
- Nouvelles coiffures du héros garçon et d’Aurek en jeu. Poses assises pour le futur menu principal rangées dans `reserve/menu-principal/`.
- Bâton : tenue à deux mains en diagonale, squelette avec coudes et genoux, course vers la cible, frappe en arc et retour sans pieds qui glissent. Page de test des animations.
- Combat : nouvelles animations d’attente, de tir, de rafale, de coup reçu, d’abri et de K.-O. sur un squelette commun ; droïdes aux gestes saccadés.
- Morts selon le coup reçu : à genoux puis chute, projection sur un critique, droïde qui bascule ou explose en pièces.
- Butin de fin de combat : crédits républicains et bactas aléatoires, butin scripté unique en doré, table par chapitre. Le Médipack devient le Bacta ; l’Inventaire affiche le stock du groupe et le total de crédits.
- Gros bacta (+150 PV), symbole et image des crédits, tenue et lunettes de mineur pour Aurek.
- Exploration : le joystick vient sous le doigt, où qu’on touche la scène. Un toucher court garde son effet. Buter contre un obstacle du quai ne coupe plus le déplacement en cours.
- Combat : nouveau décor crépusculaire, affiché net et sans déformation. Flou, voile coloré, halos, poussières et assombrissement des bords retirés.
- Combat : bouton Objets déplacé à côté de Fuite.
- Coups critiques : chance liée à la Technique et à l’arme, × 1,5 après la Défense, un tirage par tir de rafale, affichage doré et secousse.
- Combat et dialogues redessinés : fiches avec portraits, étiquettes sur les droïdes, choix de cible avec estimation et confirmation, historique des actions, écrans de victoire, défaite et fuite, carte de dialogue avec buste. Mara et le Clone rejoignent les essais à trois et quatre. « Pastilles » devient « charges ».
- Inventaire : grille de quatre par quatre extensible, détail affiché seulement en touchant un objet. Journal : lieux classés par planète.
- Menu de jeu refait en plein écran : Groupe, Inventaire, Journal et Système. Attributs et points de niveau appliqués aux combats d’essai, comparaison d’armes, tenue et lunettes de mineur, suivi d’objectif, taille du texte. Combat rapide dans Système → Développement.
- Interface d’exploration refaite : décor en plein écran, bandeau flottant, joystick, bouton d’action contextuel et nom du personnage à portée. Inventaire, Groupe et Journal passent dans le Menu, redessiné. « Essai de combat » devient « Combat rapide », en tête du menu Développement.
- Équipement : fenêtre « Déséquiper » quand l’objet choisi est porté par un autre personnage ; il lui est retiré, sans échange. Un personnage peut combattre sans arme.
- Groupe : bouton « Retirer Aurek des essais » supprimé, Aurek participe toujours aux essais.
- Armes : fiches dépliables avec tableau des dégâts, précisions et coûts en pastilles.
- Équipement : « Blaster d’essai » renommé « Blaster E-5 », nouvelles images du blaster et du bâton métallique. Statistiques inchangées.
- Entrée de la mine : nouveau décor, limites recalées sur la façade, le camion et le rocher, route inaccessible, passage par l’arche et lumières ajustés.
- Dialogues : la ponctuation précédée d’une espace insécable ne passe plus seule à la ligne.
- Spatioport : CT-4092 posté près de l’ouverture du garde-corps ; il interpelle le joueur qui s’approche de la piste, puis le joueur recule et peut être interpellé de nouveau.
- Spatioport : nouveau décor avec piste d’atterrissage inaccessible, limites de marche recalculées, caméra arrêtée aux bords de l’image, garde-corps devant le joueur. Anciens lampadaires, caisse et terminal superposés retirés.
- Code réorganisé sans changement de comportement : `game.js` et `combat-test.js` découpés dans `exploration/`, `interface/` et `combat/`, styles généraux dans `base.css`, dessin du combat séparé en poses, effets et rendu.
- Publication GitHub Pages depuis la branche `main`, avec une page racine qui renvoie vers `dist/`.
- Suppression de deux images PNG inutilisées (ancienne vue de Geboth, expressions d’Aurek) ; le jeu utilise les versions WebP.
- Documentation : ajout de l’archive de conception du prologue du 31 décembre 2026 et de son lien dans l’index, sans modification du jeu.
- Perspective plus visible dès les premiers pas vers le fond, réduction maximale de 14 %.
- Perspective légère dans les six zones, limitée à −8 % au fond et +2 % au premier plan.
- Allée : escalier vers le bas, barrière latérale, perspective sous l’arche et trois cheminées animées.
- Allée des marchands élargie, zone praticable et passages recalés sur le nouveau dallage.
- Rue résidentielle : nouveau décor, limites des caisses et du véhicule, passages et éclairages recalés.
- Quartier résidentiel : personnage agrandi de 45 % à point d’appui constant.
- Quartier résidentiel : chaussée, marches et seuil recalés sur le nouveau décor. Sortie intérieure sur toute la largeur de la porte.
- Réveil : après 2 s de chambre seule, les bandeaux et le message apparaissent en fondu sur 1 s.
- Réveil : chambre seule pendant l’ouverture de l’iris et les 3 secondes suivantes.
- Maison : axes de marche propres à chaque tapis et suivi de caméra ajusté pour rendre la pente visible.
- Déplacements et orientation du joueur alignés sur les axes du sol dans les deux pièces de la maison.
- RDC : sol adapté au nouveau décor, repas côté cuisine, trajets distincts pour la porte et les marches.
- Décor de l’étage plus net, tracé du sol et escalier conservés.
- Maison, étage : nouveau décor, limites du sol, réveil sur le tapis et trajet diagonal sur les marches.
- Couleurs des deux tenues 3D du joueur harmonisées avec les portraits, en exploration et au combat.
- Buste d’Aurek recadré à la hauteur du joueur sur les cinq portraits.
- Épaules complétées sur les cinq expressions d’Aurek dans les dialogues et les menus.
- Dix portraits du joueur harmonisés avec Aurek, avec cadrage commun aux dialogues et aux menus.
- Netteté renforcée pour les portraits du joueur dans Groupe et Équipement.
- Nouvelle vue orbitale de Geboth et délai de 15 s avant le fondu des commandes.
- Ciel de l’introduction densifié, avec deux plans d’étoiles de tailles et de luminosités variées.
- Introduction de Geboth avec phrase en fondu sur noir et recul progressif du logo.
- Venator vu de dessous, centré sur sa trajectoire vers Geboth.
- Introduction : survol lent de la caméra par le Venator, puis éloignement vers Geboth.
- Fondu complet des commandes au repos, Venator 3D temps réel et accélération ×8 de l’introduction.
- Commandes d’exploration raccourcies et bandeaux translucides au repos.
- Bandeaux d’exploration bleus, accès au Journal et essai de combat déplacé dans Développement.
- Pause bleue à quatre commandes et panneau Développement avec réglages temporaires du héros.
- Dialogues bleus à hauteur fixe, pagination, portraits selon les émotions et réponses défilantes.
- Inventaire au format du groupe avec recherche, filtres et examen du billet.
- Même cadre adaptatif pour le groupe et le choix d’équipement.
- Sélecteur d’équipement bleu avec bandeau comparatif, recherche et liste à défilement indépendant.
- Dimensions et défilement du menu Groupe conservés au changement de personnage.

- Groupe bleu à quatre places avec fiche de personnage, statistiques et accès à l’équipement.

- Cadrage commun des bustes en dialogue et dans le groupe.

- Coiffures 3D du garçon et de la fille adaptées aux portraits, en exploration et en combat.

- Dix portraits du personnage jouable en dialogue et portraits neutres dans le groupe.

- Nouveau portrait du clone et cadrage tête et épaules des cinq expressions d’Aurek.

- Nouveaux portraits transparents d’Aurek dans le groupe et gestion des cinq émotions en dialogue.

- Venator redressé en vue arrière avec jets bleus, modèle Blender conservé dans art/.

- Approche du Venator pendant la découverte de Geboth.

- Parallaxe du ciel pendant la descente vers Geboth et suppression du halo bleu à la fermeture.

- Appui accéléré dès le logo et fermeture du cercle visible depuis les coins du ciel étoilé.

- Introduction à 35°, accélération par appui, descente et iris ralentis. Geboth disparaît entièrement au réveil.

- Centrage du logo indépendant du zoom et perspective renforcée du texte en portrait.

- Introduction sur toute la hauteur, descente accélérée, nom de Geboth en fondu et transition circulaire adoucie.

- Introduction : logo centré, texte plus incliné et raccord plus rapide vers Geboth dézoomée. Pause, inventaire et groupe en fenêtres superposées à la scène.

- Inventaire d’équipement en icônes avec détails, glissement tactile et enchaînement continu de l’introduction.

- Fiches de groupe compactes avec portraits ; retour animé du compagnon après dialogue.

- Groupe : navigation par personnage et emplacement, recherche et confirmation pour les objets déjà équipés.

- Gestion de l’équipe d’essai : fiches, équipement partagé et présence d’Aurek.

- Écran de fin de combat et progression EXP/niveaux du simulateur, distincte du récit.

- Animations du bâton : distance et orientation ajustées pour frapper avec la pointe.

- Coiffures et visages procéduraux distincts pour le protagoniste et Aurek.

- Aurek : silhouette contrastée, placement dégagé et orientation vers le PNJ pendant les dialogues.

- Aurek : modèle procédural provisoire, équipe d’essai, combat par défaut et apparition lors des dialogues du quai.

- Portraits du protagoniste : cinq émotions par variante et choix par réplique.

- Deux variantes procédurales du mineur en exploration et combat ; garçon par défaut et choix dans la pause.

- Introduction : texte validé, logo initial simplifié et vue orbitale minière de Geboth.

- Ajout d’un essai d’introduction depuis la pause : titre, texte provisoire, planète stylisée, réveil et retour à la partie.

Dates du projet en 2026 ; historique synthétique, pas une liste des commits génériques.

## 29 décembre — Nettoyage avant reprise du prologue

- Retrait de l'ancienne quête du filtre/paie, de ses objets, choix et embranchements, du vieux combat à PT et des conseils obsolètes.
- Conservé : exploration, six décors, PNJ et dialogues neutres, matinée/création préparatoires, billet, visionneuse et simulateur.
- Un seul moteur ATB ; nouvelle entrée `startEncounter` pour les futurs combats narratifs avec roster et stock propres, résultat transmis après retour à la scène.
- Emplacement de sauvegarde versionné distinct afin de préserver l'ancien fichier local sans le réinjecter.
- Contrôles de régression : tests Node incluant la nouvelle rencontre et contrôle navigateur ciblé ; voir [TESTING](docs/technical/TESTING.md).

## 29 décembre — Réorganisation documentaire

- Audit de la version source `f6399c6` (site version 87 au début de l'intervention).
- Documentation française structurée, indexée ; transfert des trois anciennes notices vers leurs références spécialisées, avec pointeurs conservés dans `dist/`.
- Distinction entre scénario actuel et décisions narratives ultérieures, entre combat narratif ancien et simulateur.
- Suite automatisée : 14/14 scripts réussis sur Node.js 24.24.0. Voir [tests](docs/technical/TESTING.md).
- Aucune modification du code, des règles, des sauvegardes ni des ressources.

## État antérieur au 29 décembre — jalons constatés, dates individuelles non reconstituées

- Exploration de six zones de Geboth, déplacements, collisions et transitions animées.
- Création minimale, prologue historique à choix, inventaire scénarisé, sauvegarde locale et moteur de dialogues JSON.
- Mode temporaire d'exploration libre ; simulateur de combat indépendant et extensible jusqu'à 4 × 4.
- Initiative, ATB, ciblage, couverture, protection, objets, fuite, réserve de pastilles, rafale et attaques au bâton ; modèles procéduraux, effets, formations et introductions de combat.
- Batterie de tests Node.js sans dépendances.
