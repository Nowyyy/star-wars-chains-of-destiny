# Star Wars: Chains of Destiny — Prologue

> **Archive.** Le déroulement, les personnages, la progression et les zones du prologue sont désormais dans [PROLOGUE](../PROLOGUE.md), [PROGRESSION](../../gameplay/PROGRESSION.md) et [GEBOTH](../../world/GEBOTH.md) ; en cas d'écart, ces documents font foi. Les passages repris ou contredits ont été retirés d'ici.

> Consolidation des échanges disponibles au 31 décembre 2026. Ce document décrit la conception, non un audit du code. Les messages anciens ne sont pas tous accessibles intégralement. Les propositions et contradictions sont signalées ; aucune valeur manquante n'est inventée.

## 1. Vision et contexte

- Geboth : planète minière pauvre, exploitant un gaz utilisé dans la fabrication des blasters des clones. Ressource stratégique protégée par la République. Nom du gaz non validé (Tibanna proposé).
- Ton : guerre, pauvreté, monotonie, choix moraux et conséquences. Le titre ne doit pas révéler la future rupture des héros.
- Exploration en décors à perspective fixe ou défilement, personnages 3D ; combat au tour par tour. Prototype Godot/web, PC et mobile vertical.

## 2. Personnages

- Caractère du protagoniste à arbitrer : amer et révolté dans la conception récente, optimiste et rêveur dans une description plus ancienne.
- PNJ du village : dialogues ordinaires même hors quête. Tous doivent être interactifs.
- Portraits de dialogue adaptés au personnage et à l'émotion. Variantes proposées : neutre, sourire, inquiétude, tristesse, colère. Clone avec casque.
- Tenue des deux héros : vêtements de travail gris-brun/beige, usés, bottes, gants, sangles, protections anthracite, lunettes ambrées, dispositif dorsal à voyants orange. Matériaux mats. Pas de sabre ni de Force visible au départ.

## 3. Déroulement du prologue

Repris dans [PROLOGUE](../PROLOGUE.md). Propositions non reprises :

- Texte jaune déroulant façon Star Wars, d'environ une minute, avec possibilité de passer : logo, vue spatiale de Geboth, village, maison, réveil. Utiliser le titre du jeu, pas « Les oubliés de Geboth ». Ordre de la personnalisation à confirmer.
- Réutiliser les lieux et PNJ familiers lors de l'attaque.
- Apprentissage progressif du combat : bâton (attaque, couverture), puis tir et tir à couvert, soin si des consommables sont disponibles.

## 4. Combat et progression

- Tour par tour, initiative individuelle, ordre visible, une action par combattant et par tour. Alliés contrôlés par le joueur, ennemis par IA. Positions fixes, déplacements possibles dans les animations puis retour à la position.
- Caractéristiques : [PROGRESSION](../../gameplay/PROGRESSION.md). Rôles : PV, résistance ; Attaque, puissance en mêlée et à distance ; Défense, réduction des dégâts ; Précision, réussite de l'attaque ; Esquive, éviter une attaque ; Initiative, ordre de passage.
- Dégâts de l'arme intégrés à l'attaque ; protection de l'armure intégrée à la défense. Formules, valeurs initiales et plafonds à retrouver/valider.
- Attaque au bâton, couverture, tir normal, tir à couvert (précision réduite), rafale (blasters compatibles, notamment clones), soin par consommable.
- Tir à couvert = une seule action. Protection conservée jusqu'au prochain tour du personnage. Rafale : voir [COMBAT](../../gameplay/COMBAT.md).
- Victoire commune aux membres du groupe. Défaite/victoire explicites. Entrées verrouillées pendant animations et tours ennemis.
- Animations : repos, attaque, tir, couverture, tir à couvert, rafale, réaction aux impacts, ratés, défaite ; projectiles, impacts, nombres de dégâts, indicateur de raté, PV visibles.
- Premier essai de combat séparé : protagoniste seul contre un B1, architecture extensible. IA simple. Accès depuis menu Développement.
- Initiative calculée au début et cycle individuel : proposition de conception ; formule non validée. Pas de grille tactique.
- Exploration : compagnons regroupés dans le protagoniste, réapparaissent pour dialogues et combats. Transitions animées proposées.

## 5. Monde et circulation

Zones : Spatioport, Allée des marchands, Quartier résidentiel, Entrée de la mine, Maison – RDC, Maison – Étage. HUD : « Geboth — [zone] » et objectif courant.

- Transitions fluides, sans téléportation visible, apparition et orientation cohérentes avec la provenance. Escaliers parcourus dans le bon sens. Collisions sur murs, mobilier et PNJ ; aucun déplacement hors sol praticable.
- Maison RDC : petite cuisine/salon pauvre, escalier et porte extérieure. Étage : chambre et salle de bain, lit, lavabo, douche, accès escalier. Caméra et échelle cohérentes avec le personnage.
- Quartier résidentiel : façade de face, bâtiments continus sur les côtés, escalier et porte de la maison accessibles. Pas de rues latérales fictives ; bloquer naturellement les extrémités par quelques caisses à gauche et un véhicule Star Wars en travers à droite, sans gêner la sortie de la maison. Obstacles atteignant le bas de la zone marchable.
- Allée des marchands : allongée, maison à gauche, emplacement vide pour une future échoppe 3D au milieu, grande arche à droite, escalier droit raccourci et décalé à gauche ; barrière droite identique à celle du bas.
- Entrée de la mine : arche de retour à gauche, équipements d'extraction au centre, tunnel sombre à droite. Montagne naturelle et non en escalier, recouvrant toute la partie droite et coupant le trottoir. Route horizontale en bas sans barrière, trottoir praticable. Arrière d'un transporteur de gaz visible à l'extrême gauche, cabine hors champ, uniquement sur le trottoir, bloque la sortie latérale sans masquer l'arche ni encombrer la route.
- Les positions précises des collisions doivent être adaptées aux nouvelles images ; un éditeur de collisions dans le menu Développement a été proposé dans un autre échange, non confirmé ici.

## 6. Direction artistique

- Direction initiale : pixel art HD détaillé, 2,5D isométrique. Évolution validée dans cette conversation : esthétique rétro inspirée de Final Fantasy VII sur PS1, décors donnant un véritable volume 3D prérendu, géométrie simple, textures sobres, détails réduits, matériaux mats, sans rendu moderne trop riche ni aspect plat.
- Référence principale : image du RDC approuvée, murs bruns, éclairage chaud, formes polygonales simples, ombres de volume. Éviter le flou excessif par rapport aux personnages, le voxel trop cubique et la surabondance de détails.
- Intérieurs : angles obliques possibles ; extérieur : vue de face avec profondeur lisible du sol et des objets. Ambiance de jour pour les rues, palette poussiéreuse grisâtre/brun rosé, pauvreté industrielle, tuyaux, réservoirs et lampes ambre discrètes. Conserver une cohérence entre zones.
- Geboth vue de l'espace : rendu rétro PS1, sphère lisible, texture planétaire plutôt que montagnes disproportionnées donnant une impression de surface plate.
- Dernière image de la mine : éclairage diurne rapproché du quartier des marchands, tunnel toujours sombre. Les images elles-mêmes ne sont pas incorporées dans ce Markdown.

## 7. Interfaces et données

### HUD et menus

- Direction graphique commune : bleu nuit, cyan, angles biseautés, accent ambre pour action principale ; lisibilité mobile et PC.
- HUD supérieur : zone et objectif ; menu. Partie basse : déplacement, Interagir, Inventaire, Groupe, Journal. Retirer Essai de combat du HUD public.
- Journal : quêtes en cours/terminées, briefing, objectifs ; autres états à préciser.
- Pause : Reprendre, Options, Sauvegarder / charger (à développer pendant le prologue), Quitter.
- Menu Développement séparé par petite icône : changer garçon/fille, revoir l'introduction, modifier les statistiques à la volée, essai de combat. Retirer l'ancien bouton de visualisation du clone 3D.

### Groupe, équipement et inventaire

- Afficher les six caractéristiques du personnage. Écran de sélection d'objet : portrait et rappel compact du personnage en haut, statistiques et différences en vert/rouge selon amélioration/dégradation, liste d'armes/objets scrollable occupant le reste, petit bouton Équiper pour l'objet sélectionné. Ne pas modifier réellement les stats avant validation de l'équipement.
- Inventaire : afficher les objets possédés (dont ceux obtenus dans les caisses), crédits, informations et actions pertinentes. Organisation précise de la maquette et catégories non intégralement récupérées.

### Dialogues

- Moteur réutilisable partout, textes éditables dans fichiers externes sans modification du code. Séparer dialogues de lieux et de quêtes ; un PNJ peut avoir les deux. Structure JSON proposée : `dialogues/lieux/maison.json`, `village.json`, `mine.json`, `dialogues/quetes/un_matin_ordinaire.json`. Répliques ordonnées, champs `personnage` et `texte` ; prévoir émotion et choix selon structure réelle.
- Zone de dialogue normale de même hauteur que la zone des commandes. Pour choix, agrandir vers le haut si nécessaire en recouvrant le bas du jeu. Boutons et police compacts mais lisibles, 2 à 4 réponses.
- Zone de texte de taille fixe ; pagination si dépassement, pas de changement de hauteur entre pages. Continuer/Entrée pour suite, pas de page vide ; bouton de fin d'une autre couleur pour signaler la fermeture. Portrait change selon locuteur et émotion. Pas de saut de mise en page.
- Objectif jaune au-dessus de la tête du PNJ concerné. Noms de zones/planètes et objectifs modifiables via données externes.

## 8. Continuité après le prologue

- Les deux amis doivent découvrir la Force au cours d'une mission avec un Jedi ; apprentissage des bases au retour.
- Conseil Jedi refuse de les former (âge, impulsivité, instincts). Un mentor les entraîne clandestinement ; voie Jedi gris ou côté obscur selon les choix de dialogue.
- Aurek choisit une formation complémentaire à celle du joueur et évolue vers le côté opposé. Spécialisations envisagées : mêlée, distance, Force. Sabre laser accessible après apprentissage de la Force.
- Si le joueur choisit le côté obscur, il tue le mentor ; sinon Aurek le tue. Premier duel puis séparation : fin de la première moitié du jeu. Ne pas révéler ce retournement dans le titre ou l'introduction.

## 9. État technique et vérifications à faire

- Les captures montrent un prototype d'exploration, HUD, dialogues, groupe/équipement et inventaire ; elles ne prouvent pas que toutes les nouvelles maquettes sont intégrées.
- Mode de test précédemment demandé : apparition au spatioport sans saisie du nom ni activation des quêtes. Ne pas confondre avec le vrai démarrage narratif.
- Sauvegarde/chargement, intégration complète du prologue, nouvelles collisions, journal et maquettes : vérifier dans le code actuel avant de les déclarer terminés.
- Nettoyage demandé ailleurs : ancienne petite quête et ancien système de combat obsolète, rattacher les fonctionnalités au nouveau système sans supprimer les éléments utiles.
- Documentation projet : utiliser AGENTS.md, docs/INDEX.md, STATUS.md et documents spécialisés ; ce fichier de consolidation pourra être réparti entre les sources de référence existantes sans duplication.
- Points non récupérés : verbatim intégral du texte d'introduction, dialogues et choix détaillés, valeurs/formules de statistiques, éventuels détails de progression, maquettes exactes et paramètres d'intégration. Aucune modification du jeu ni test réalisé pour cette consolidation.
