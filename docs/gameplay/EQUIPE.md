# Groupe et équipement du simulateur

🟡 Gestion d’essai indépendante du futur groupe narratif.

Depuis « Groupe », choisir un personnage puis un emplacement. Le groupe et le sélecteur partagent les mêmes dimensions. Dans le sélecteur, seule la liste des objets compatibles défile. La recherche ignore les accents. Chaque objet est une fiche dépliable, une seule ouverte à la fois, d’abord celle de l’objet équipé. Elle montre le propriétaire et un tableau des actions (dégâts, précision, coût en pastilles) lu dans la configuration de combat ; les descriptions sont dans `ACTION_NOTES`. « Équiper » applique le choix si l’objet est disponible. S’il est porté par un autre personnage, une fenêtre prévient qu’il va lui être déséquipé, puis l’équipe sur le personnage choisi. Il n’y a pas d’échange : l’ancien porteur se retrouve sans, et l’objet remplacé retourne dans l’inventaire. Un personnage sans arme garde couverture, objets, fuite et capacités propres. Retour rétablit la fiche du personnage sélectionné.

Dans le bandeau, attaque et précision comparent la première action offensive des armes avant couverture ou protection. Les différences positives sont vertes, les négatives rouges et les autres valeurs blanches. Aucun bonus de personnage n’est créé.

La fiche réunit quatre places à gauche, le buste et les statistiques à droite et les emplacements du catalogue en dessous. Les deux places libres sont inactives. PV max et initiative de base viennent du simulateur, avec le bonus de niveau pour les PV. Le tiret indique une valeur absente (attaque, défense, précision, esquive). Les statistiques des armes restent propres aux actions. Aurek participe toujours aux essais ; l’effectif se règle dans le combat avec « Effectifs ». Retour rétablit l’exploration.

## État des objets

- Le stock d’essai comprend un Blaster E-5 (identifiant interne `fusil_test`, conservé pour les sauvegardes) et un bâton métallique. Les emplacements Tenue et Équipement n’ont pas encore d’objets utilisables ; la tenue visible est une apparence.
- Les armes choisies et leurs actions s’appliquent aux combats simulés, sans toucher aux rencontres narratives. Les capacités propres d’Aurek restent disponibles.
- Le catalogue d’essai [equipment-catalog.js](../../dist/equipment-catalog.js) définit les emplacements et objets uniques ; un nouvel objet reçoit un identifiant unique, un emplacement et, pour une arme, une définition d’actions compatible avec le moteur de combat. Il représente actuellement tout le stock d’essai : acquisition, quantités et inventaire narratif restent à développer.

## Données et sources

`chains-of-destiny-simulation-team-v1` conserve les armes, les autres emplacements et la présence d’Aurek. Les anciennes données à deux armes restent compatibles. Si le stockage est indisponible, les choix restent en mémoire pendant la session. Cette clé ne modifie pas la sauvegarde de l’histoire ni la progression de simulation. Voir [SAVE_SYSTEM](../technical/SAVE_SYSTEM.md).

[icons/](../../dist/icons/) contient les icônes de l’essai. [team-management.js](../../dist/team-management.js) gère les attributions et échanges ; [interface/team-screen.js](../../dist/interface/team-screen.js) affiche les écrans et la confirmation ; [combat/](../../dist/combat/) applique les armes aux seules simulations.

## Réglages de développement

Pause → clé → Modifier les stats. Les champs vides gardent les règles habituelles. Pour le héros des essais, les PV max et l’initiative remplacent les valeurs de départ. Attaque et précision remplacent les valeurs des attaques d’arme. La défense soustrait des points de dégâts avant bouclier et l’esquive retire des points de pourcentage de précision aux tirs et coups reçus. Les grenades gardent leur précision. Ces valeurs sont temporaires et disparaissent à la réinitialisation, en quittant la partie ou au rechargement. Aucun effet sur les rencontres narratives.
