# Groupe et équipement du simulateur

🟡 Gestion d’essai indépendante du futur groupe narratif.

Menu → Groupe montre quatre places, dont deux libres, avec niveau et expérience. L’onglet Équipement affiche les caractéristiques et les trois emplacements ; toucher un emplacement ouvre l’inventaire sur la bonne catégorie, pour le personnage choisi.

Dans l’inventaire, la fiche d’un objet compare attaque et précision (première action offensive de l’arme) avec l’arme portée. « Équiper » applique le choix. Si l’objet est porté par un autre personnage, une fenêtre prévient qu’il va lui être déséquipé. Il n’y a pas d’échange : l’ancien porteur se retrouve sans, et l’objet remplacé retourne dans l’inventaire. Un personnage sans arme garde couverture, objets, fuite et capacités propres.

## Attributs et compétences

🧪 Réservés aux combats d’essai. Chaque niveau gagné donne deux points ; une fois validés, ils ne se reprennent pas. Valeurs de départ : Vigueur 3, Tir 3, Agilité 2, Technique 2. Par point : Vigueur +10 PV max, Tir +2 % de précision, Agilité +1 % d’esquive, Technique +2 de défense et +1 % de critique. Les gains par point viennent de la maquette ; les deux points par niveau et l’absence de remboursement sont des choix techniques à valider. Le bonus historique de 5 PV par niveau est conservé. Règles dans [attributes.js](../../dist/attributes.js).

La Force est totalement invisible pour le joueur : aucune ligne, aucun indice, y compris dans le menu Développement. L’écran prévu s’affichera quand l’histoire renseignera `s.force` (`level`, `progress`) ; aucun déclencheur n’existe.

Les compétences listées sont les vraies actions du personnage selon son arme ; les toucher montre dégâts, précision et coût.

## État des objets

- Le stock d’essai comprend un Blaster E-5 (identifiant interne `fusil_test`, conservé pour les sauvegardes) et un bâton métallique. La tenue de mine et les lunettes de mineur sont portées au départ par le héros et par Aurek (deux exemplaires), sans effet sur les statistiques ni sur l’apparence.
- Les armes choisies et leurs actions s’appliquent aux combats simulés, sans toucher aux rencontres narratives. Les capacités propres d’Aurek restent disponibles.
- Le catalogue d’essai [equipment-catalog.js](../../dist/equipment-catalog.js) définit les emplacements et les objets, uniques sauf `quantity` ; s'il reste un exemplaire libre, équiper ne retire rien à l'autre personnage ; un nouvel objet reçoit un identifiant unique, un emplacement et, pour une arme, une définition d’actions compatible avec le moteur de combat. Il représente actuellement tout le stock d’essai : acquisition, quantités et inventaire narratif restent à développer.

## Données et sources

`chains-of-destiny-simulation-team-v1` conserve les armes, les autres emplacements et la présence d’Aurek. Les anciennes données à deux armes restent compatibles. Si le stockage est indisponible, les choix restent en mémoire pendant la session. Cette clé ne modifie pas la sauvegarde de l’histoire ni la progression de simulation. Voir [SAVE_SYSTEM](../technical/SAVE_SYSTEM.md).

[icons/](../../dist/icons/) contient les icônes de l’essai. [team-management.js](../../dist/team-management.js) gère les attributions et échanges ; [interface/group.js](../../dist/interface/group.js) affiche le groupe, [interface/inventory.js](../../dist/interface/inventory.js) les objets et la confirmation ; [combat/](../../dist/combat/) applique les armes aux seules simulations.

## Réglages de développement

Menu → Système → Développement → Modifier les stats. Les champs vides gardent les règles habituelles. Pour le héros des essais, les PV max et l’initiative remplacent les valeurs de départ. Attaque et précision remplacent les valeurs des attaques d’arme. La défense soustrait des points de dégâts avant bouclier et l’esquive retire des points de pourcentage de précision aux tirs et coups reçus. Les grenades gardent leur précision. Ces valeurs sont temporaires et disparaissent à la réinitialisation, en quittant la partie ou au rechargement. Aucun effet sur les rencontres narratives.
