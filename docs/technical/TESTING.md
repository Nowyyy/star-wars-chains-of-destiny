# Stratégie et état des tests

## Exécution

Depuis la racine, avec Node.js :
`node --test tests/*.test.js`

Un script ciblé peut être exécuté avec `node tests/dialogue-engine.test.js`, par exemple. Tester sans dépendances npm. Lancer le jeu via HTTP : voir [README](../../README.md).

## Couverture actuelle

| Fichier | Domaine |
|---|---|
| [pad-direction.test.js](../../tests/pad-direction.test.js) | Joystick, diagonales, zone morte et sortie du cercle |
| [story-intro.test.js](../../tests/story-intro.test.js) | Enchaînement, annulation et mouvement réduit de l’introduction |
| [team-management.test.js](../../tests/team-management.test.js) | Équipement, transfert, effectifs et sauvegarde d’essai |
| [mine-rooms.test.js](../../tests/mine-rooms.test.js) | Salles de la mine : sols, passages, éboulement, arrivées, raccords |
| [mine-floor.test.js](../../tests/mine-floor.test.js) | Limites de l’entrée de la mine, route interdite |
| [attributes.test.js](../../tests/attributes.test.js) | Points par niveau, bonus, sauvegarde et précision en combat |
| [critical.test.js](../../tests/critical.test.js) | Coups critiques : chances, plafond, défense, couverture, ratés, rafale et objets |
| [loot.test.js](../../tests/loot.test.js) | Butin : 10 000 combats du prologue, chance de bacta, plafond, butin scripté unique, fuite et défaite |
| [staff.test.js](../../tests/staff.test.js) | Bâton : os de longueur fixe, mains, corps non traversé, pieds fixes, impact, durées et retour |
| [title-scene.test.js](../../tests/title-scene.test.js) | Menu principal : rythme des vaisseaux, ordre des regards, gestes lents et variés |
| [gait.test.js](../../tests/gait.test.js) | Marche et attente : pieds fixes, arrêts, virages, gestes, mouvement réduit |
| [loading.test.js](../../tests/loading.test.js) | Écran de chargement : file d'attente, reprise, décor manquant, fichiers de la liste |
| [retro.test.js](../../tests/retro.test.js) | Effet rétro : préréglages, taille des pixels, sans WebGL, tremblement ; valeurs de combat hors des étiquettes |
| [smooth.test.js](../../tests/smooth.test.js) | Images réduites, secours sans WebGL, qualité automatique, calage au pixel |
| [port-floor.test.js](../../tests/port-floor.test.js) | Limites de la place, piste d’atterrissage interdite |
| [progression.test.js](../../tests/progression.test.js) | EXP, niveaux, défaite, fuite et stockage isolé |
| [combat-core.test.js](../../tests/combat-core.test.js) | Initiative, actions, impacts, dégâts, victoire/défaite, relance |
| [combat-team.test.js](../../tests/combat-team.test.js) | Ciblage, soin, protection |
| [combat-presentation.test.js](../../tests/combat-presentation.test.js) | DOM simulé, contrôles, retour et relance ; rencontre ATB, stock isolé et callback unique |
| [atb.test.js](../../tests/atb.test.js) | Recharge, modes, interruptions, protection, cadrage |
| [cover.test.js](../../tests/cover.test.js) | Couverture, durée, résistance |
| [items.test.js](../../tests/items.test.js) | Stock, impact et effets |
| [flee.test.js](../../tests/flee.test.js) | Fuite, succès/échec |
| [momentum.test.js](../../tests/momentum.test.js) | Pastilles, coûts, dégâts, rafale ennemie |
| [formations.test.js](../../tests/formations.test.js) | 600 formations, 4 formats, orientation |
| [opening.test.js](../../tests/opening.test.js) | Variantes d'introduction, projection, regard |
| [stance.test.js](../../tests/stance.test.js) | Postures de combat : os et prises, pieds fixes, aucun saut, visée, touché, abri, morts, droïde et barricade |
| [volley.test.js](../../tests/volley.test.js) | Trois projectiles, impact unique, ratés |
| [dialogue-engine.test.js](../../tests/dialogue-engine.test.js) | JSON, variantes, pagination, callbacks |
| [transitions.test.js](../../tests/transitions.test.js) | Chemins, positions, orientation, escaliers |

## Résultat de l'audit du 29 décembre 2026

Node.js 24.24.0 : 14 scripts réussis, 0 échec, environ 11,2 s. Les tests ne valident pas à eux seuls l'ergonomie ou un parcours narratif complet. Les fichiers sources n'ont pas été modifiés par l'audit documentaire.

## Nettoyage après la version documentaire 88

Les 14 scripts passent, y compris le nouveau scénario d'intégration ATB. Prévisualisation navigateur : démarrage libre, pause/aide ATB, inventaire et dialogue du billet, démarrage du simulateur et tir/rafale vérifiés. Aucun parcours complet du nouveau prologue ni essai sur appareil mobile physique réalisé.

## Réorganisation du code du 31 décembre 2026

Les 19 scripts passent. Ancien et nouveau code comparés dans Chromium à horloge et hasard figés (PC, mobile portrait, paysage court) : 7 150 empreintes du canvas, de l’état, du DOM et de l’écran sur les zones, transitions, dialogues, menus, introduction, sauvegardes et combats. Aucun écart de canvas, d’état ou de DOM ; captures identiques au bruit de rendu près. Aucun appareil physique testé.

## Vérification manuelle (à effectuer pour l'interface et les changements structurants)

- PC : clavier, souris, clic PNJ, arrêt du déplacement en perte de focus, menu pause.
- Mobile portrait : 360 × 640, 390 × 844 et 430 × 932 par exemple ; paysage court en complément. Vérifier commandes accessibles, safe-area, non-débordement, changements de taille réels.
- Parcourir les zones [GEBOTH](../world/GEBOTH.md) dans les deux sens ; vérifier collisions, seuils, orientation avant fondu et état du HUD.
- Dialogue long : pagination et accélération, choix, retour à la scène, erreur JSON testée sans toucher la version publiée.
- Combat : duel puis 2 × 2/4 × 4, Attente et Actif, annulation, objets, fuite, protection, couverture, rafale ; vérifier cadrage, PV à l'impact, retour à l'emplacement initial.
- Sauvegarde de test : comparer la clé avant/après simulation et exploration libre ; parcours narratif uniquement sur profil isolé si mode réactivé.
- Introduction narrative : lorsque réalisée, tester démarrage sans création, réveil, restauration de la session et annulation.

La réorganisation documentaire précédente n'avait comporté aucun essai navigateur ; le nettoyage a vérifié la sélection indiquée ci-dessus. Voir les [problèmes connus](../KNOWN_ISSUES.md).
