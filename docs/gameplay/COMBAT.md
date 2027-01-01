# Combat — simulateur ATB

✅ Moteur unique, utilisé par le simulateur et prêt pour les rencontres narratives ; aucune rencontre du nouveau prologue n'est encore raccordée.

## Accès et cycle

Depuis l’exploration, ouvrir Menu → clé → Développement → « Essai de combat ». L'état et les commandes de départ sont conservés en mémoire. L'introduction de combat peut être passée. « Nouveau combat » restaure les PV, les réserves et les objets ; « Retour au jeu » restitue la scène initiale. Voir [sauvegarde](../technical/SAVE_SYSTEM.md).

- `CombatCore.makeBattle(config,{random,units})` gère les règles indépendamment du DOM ; `snapshot()` expose les unités, l'ordre, les objets, le tour, la phase et le résultat.
- `queue()` valide acteur/action/cible et calcule une réussite unique ; `impact()` modifie l'état une seule fois à l'impact ; `complete()` termine l'action, vérifie le résultat et reprend l'ATB.
- 1 à 4 combattants vivants par camp au départ, identifiants uniques. Par défaut : héros et Aurek contre un droïde ; effectifs modifiables dans le simulateur. Les renforts sont réservés au test.
- Initiative : d20 + bonus ; égalité départagée par ordre d'insertion. Jauges initiales `1-i/effectif`. Durée de recharge : `cycleMs × 100 / speed` (3600 ms à V100).
- Attente (défaut) fige les jauges pendant la décision ; Actif permet l'interruption par un ennemi prêt. Dans les deux modes, ciblage, objets, animations, réglage des effectifs et introduction suspendent la charge.
- L'IA choisit une rafale si disponible (arme et réserve suffisantes), sinon un tir ; cible vivante parmi les adversaires.

## Actions et équilibre actuel

Valeurs de référence : [combat-config.json](../../dist/combat-config.json), modifiables sans toucher aux règles.

| Action | Précision | Dégâts | Condition |
|---|---:|---:|---|
| Tir | 85 % | 24 | Arme compatible, à découvert |
| Tir à couvert | 65 % | 24 | Arme compatible, à couvert |
| Rafale | 55 % | 40 | Arme compatible, 2 charges, à découvert |
| Tir ennemi | 75 % | 18 | Arme compatible |
| Rafale ennemie | 55 % | 28 | Arme compatible, 2 charges |
| Coup de bâton | 90 % | 22 | Arme compatible |
| Coup puissant | 70 % | 34 | Bâton, 2 charges |

Les coups de bâton conservent leurs règles et dégâts ; leur animation vise avec l’extrémité du bâton, dont la pointe claire est distincte de la prise.

Rafale, un ou trois impacts : **à décider**. Dans le code actuel, elle représente trois projectiles animés mais un seul jet et une seule application des dégâts. La réserve de charges est individuelle : départ 0, plafond 2 (surcharge `momentumMax` possible), +1 après action non payante et +1 après dégâts réellement subis si vivant ; les capacités coûteuses dépensent 2 lors de la mise en file, sans regagner une charge à leur fin.

### Coups critiques

Prévus en combat : **validé**. Leur taux et leur multiplicateur pour l'histoire restent **à décider** ; les valeurs ci-dessous sont celles du simulateur, constatées dans le code. Pas de caractéristique dédiée ([PROGRESSION](PROGRESSION.md)).

- Tirés seulement si l'attaque touche, jamais contre une cible à couvert, jamais avec un objet ou un soin.
- Alliés : 5 % + 1 % par point de Technique (valeur affichée, 2 au départ, donc 7 %) + `critBonus` de l'arme (absent = 0), plafond 40 %. Ennemis : 5 % fixe.
- Dégâts × 1,5 après la Défense, arrondis une fois ; la Protection s'applique ensuite. L'estimation du choix de cible reste celle d'un coup normal.
- Rafale : un seul jet de précision, puis un tirage de critique par tir. Chaque tir porte un tiers des dégâts : 40 devient 47, 53 ou 60 pour un, deux ou trois critiques.
- Réglages réunis dans `critical` de [combat-config.json](../../dist/combat-config.json) ; une seule fonction, `criticalChance()`, pour les deux camps. Sans ce bloc, aucun critique.
- Affichage doré agrandi et légère secousse, supprimée si le système demande de réduire les animations.

### Protection

- Couverture : action du joueur autorisée hors abri et sans bâton métallique. Abri de 30 points de résistance, couvre les 3 actions suivantes du propriétaire. La pose ne compte pas ; la troisième action suivante met fin à l'abri. Quitter la couverture consomme une action. Tir normal/rafale imposent la sortie ; soins/objets/protection restent possibles.
- Pénalité de précision de 30 points (75 % → 45 % pour tir ennemi). Un tir réussi frappe seulement les PV ; un raté contre abri frappe seulement la caisse, même si les dégâts excèdent sa résistance. Deux ratés à 18 retirent 18 puis 12 ; aucun surplus aux PV.
- Protection : capacité du Medic, réduit de 50 % les dégâts directs ; expire au début du prochain tour de la cible. Peut techniquement coexister avec l'abri dans le code actuel (la règle historique disait le contraire ; vérifier le comportement souhaité avant changement).
- Soin : Medic, +28 PV plafonnés aux PV manquants d'un allié vivant, dont soi-même.

### Objets et fuite

- Stock commun du test : 3 bactas (+50 PV, allié vivant blessé), 1 gros bacta (+150 PV), 2 grenades (32 dégâts, réussite automatique, monocible, ignore abri mais pas protection).
- Consomme l'objet et l'action à l'impact ; annuler le ciblage ne consomme rien.
- Fuite : 50 % de réussite ; échec consomme l'action, succès résultat distinct `escaped`, sans gain de victoire.

## Résultat et expérience de simulation

- Un écran de victoire, défaite ou fuite remplace le combat ; relance et retour sont disponibles. La victoire d’un combat narratif propose Continuer, sans progression d’histoire encore configurée.
- Règles provisoires de simulation : chaque ennemi vaincu rapporte 50 EXP à chaque membre participant, même K.O. Défaite et fuite ne donnent rien. Niveau 2 à 100 EXP, puis seuil suivant augmenté de 50 par niveau ; plafond 100.
- Chaque niveau donne 5 PV maximum supplémentaires au prochain combat simulé. Les autres caractéristiques ne changent pas. Une victoire n’est créditée qu’une fois même si l’écran est actualisé.
- Progression propre au simulateur, conservée localement si le stockage est disponible, indépendante de la sauvegarde et de la progression narrative. [Sauvegardes](../technical/SAVE_SYSTEM.md).

## Équipes, interface et présentation

Le bouton de réglages configure 1–4 alliés et 1–4 ennemis. Aurek remplace le Medic dans le simulateur (80 PV, V102) et conserve provisoirement son bâton, son soin et sa protection. Mara et le Clone occupent les places trois et quatre. Aurek apparaît à côté du joueur pendant les dialogues avec les PNJ du quai ; il ne suit pas encore le joueur librement.

Disposition automatique encerclante avec 3 adversaires ou plus, option Face à face désactive l'anneau ; l'option encerclement ne contourne pas cette limite. Positions légèrement variables, rangées pour grandes équipes.

Les fiches du groupe (portrait, PV, ATB, abri, charges) sont dans le panneau ; chaque droïde porte une étiquette au-dessus de la tête, aux pieds pour celui de devant en encerclement. Toute action dirigée ouvre « Choisir une cible », même s'il n'y en a qu'une : une cible est présélectionnée, avec chance de toucher et dégâts calculés par `preview()`, la même formule que le tir. Toucher l'étiquette, le personnage ou une fiche alliée change la cible ; le bouton doré ou Entrée confirme, Annuler ou Échap revient. Le temps est suspendu pendant ce choix. Hors du tour du joueur, le panneau liste les trois dernières actions ; un tir ennemi est rattaché à l'allié visé.

À trois ou quatre, les combattants se placent en deux colonnes en quinconce. Mara (75 PV) et le Clone (110 PV) complètent le groupe des essais ; leurs valeurs sont provisoires. Le bouton de réglages en haut à droite change effectifs, disposition et mode ATB ; il est absent des rencontres narratives.

Fin de combat : victoire avec expérience par personnage, défaite (Réessayer) ou fuite. Butin : [BUTIN](BUTIN.md).

Les effets et caméras sont décrits dans [Art](../art/ART_DIRECTION.md).

## Intégration future

L'ancien combat narratif a été supprimé. `startTestFight()` est l'entrée simulation ; `startEncounter({units,items,layout,escapeChance,loot,onComplete,onError})` utilise le même `startBattle`, le même CombatCore, les mêmes animations et rendu. Une rencontre doit fournir sa composition et un callback : pas de stock de test offert par défaut (seuls les bactas du groupe sont disponibles), pas de changement arbitraire des effectifs, relance ni encerclement depuis les menus de simulation. Le callback `onComplete(snapshot)` reçoit victoire/défaite/fuite une fois après restitution de l'exploration, lorsque le joueur confirme Continuer ; `onError` est facultatif. L'appel se fait depuis l'exploration, hors transition et pause.

📋 Rencontres du scénario : [PROGRESSION](PROGRESSION.md). La Rafale se débloque par une arme plus puissante (décision D04). Les capacités du fusil de simulation sont déjà toutes ouvertes en fonction des charges : ce n'est pas encore une acquisition dans le scénario. Lier les déclencheurs narratifs, équipement et progression sans changer les règles validées.

## Sources et dépendances

- [combat-core.js](../../dist/combat-core.js) : moteur et validation.
- [combat/flow.js](../../dist/combat/flow.js) : `startEncounter`, `startBattle`, `startTestFight`, `tickTestBattle` et IA. [combat/formation.js](../../dist/combat/formation.js) : `buildRoster` et placement. [combat/panel.js](../../dist/combat/panel.js) : `syncTestBattle`. [combat/poses.js](../../dist/combat/poses.js), [combat/effects.js](../../dist/combat/effects.js), [combat/view.js](../../dist/combat/view.js) : animation et dessin.
- [combat-config.json](../../dist/combat-config.json) : chiffres, armes, compétences, unités, durées.
- [battle-stage.js](../../dist/battle-stage.js), [actors.js](../../dist/actors.js), [battle.css](../../dist/battle.css) : rendu et UI.
- [Tests](../technical/TESTING.md) : logique et présentation isolées.
