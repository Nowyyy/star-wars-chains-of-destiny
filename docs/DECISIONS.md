# Décisions et arbitrages

Les décisions de conception sont issues des demandes explicites disponibles, pas déduites de l'existence d'un prototype. L'état technique est séparé.

## Validées par le créateur

| ID | Décision | Référence |
|---|---|---|
| D01 | Star Wars: Chains of Destiny est le titre retenu ; pendant la guerre des clones, après Geonosis, tonalité sombre et morale. | [Vision](PROJECT.md) |
| D02 | Création limitée au prénom et au choix garçon/fille ; imposture éventuellement découverte. Aucune Force pendant le prologue. | [Prologue](story/PROLOGUE.md) |
| D03 | Prologue : retour au travail imposé par le contremaître, récupération du matériel militaire à l'abri des regards. | [Prologue](story/PROLOGUE.md) |
| D04 | Blaster plus puissant obtenu sur les clones, débloquant une rafale moins précise mais potentiellement plus dommageable. | [Combat](gameplay/COMBAT.md) |
| D05 | Pixel art HD, perspective diagonale, conserver les décors et rendre les tests accessibles sur PC et mobile vertical. | [Art](art/ART_DIRECTION.md) |
| D06 | Dialogues modifiables dans des fichiers dédiés, moteur réutilisable et texte paginé ; avance par Entrée. | [Dialogues](story/DIALOGUES.md) |
| D07 | Documentation modulaire, contexte minimal, conservation des fonctionnalités et changements documentés. | [AGENTS](../AGENTS.md) |
| D09 | Butin du prologue : crédits et bactas aléatoires seulement ; l’équipement vient uniquement d’un butin scripté, donné une seule fois. | [Butin](gameplay/BUTIN.md) |
| D10 | Clones hommes et femmes, toujours casqués : règle volontaire, différente des films. Escorteurs sans développement émotionnel. | [Prologue](story/PROLOGUE.md) |
| D11 | Réveil à l'étage, tenue de mine déjà portée ; billet du père récupéré dans la chambre, de retour au départ de Geboth. | [Prologue](story/PROLOGUE.md) |
| D12 | Séquence quotidienne complète ; choix des armures volontairement faux, le refus menant à une fin alternative. | [Prologue](story/PROLOGUE.md) |
| D13 | Progression du niveau 1 vers le niveau 5, même expérience pour Aurek, boss B2 au spatioport. | [Progression](gameplay/PROGRESSION.md) |
| D14 | Quatre zones intérieures de la mine, parcours et variantes d'attaque ; gaz livré avant l'explosion. | [Geboth](world/GEBOTH.md) |
| D15 | Coups critiques prévus en combat, sans septième caractéristique. | [Combat](gameplay/COMBAT.md) |
| D16 | Premier combat au bâton ; premiers blasters pris sur les deux premiers droïdes ; armures et blasters des clones trouvés au poste de sécurité, avant la porte de service. | [Prologue](story/PROLOGUE.md) |

## Choix techniques constatés (pas de réorientation nouvelle)

- Web statique HTML/CSS/JavaScript, Canvas 2D et données JSON (voir [architecture](technical/ARCHITECTURE.md)).
- Simulation isolée du mode histoire ; logique de combat découplée de sa présentation. ATB Attente par défaut et mode Actif disponible. Valeurs réglables.
- Le stockage local existant ne doit pas être écrasé par une session de test. L'ancien emplacement reste intact, le futur prologue a un emplacement versionné distinct.
- D08 — Nettoyage demandé : retrait de la petite quête, de ses embranchements historiques et de l'ancien combat ; un seul système de combat ATB pour les tests et les futures rencontres.

## ❓ À faire valider

- Attributs : points par niveau (deux), remboursement, effet de la Force et niveau de sa révélation ; contenu réel des quêtes du journal.
- Prologue : casque à retirer devant des clones, nombre de droïdes du premier combat, blasters du poste de sécurité ([liste](story/PROLOGUE.md#à-décider)).
- Combat : taux et multiplicateur des coups critiques, rafale à un ou trois impacts ([Combat](gameplay/COMBAT.md)).
- Gains de caractéristiques par niveau ([Progression](gameplay/PROGRESSION.md)).
- Comment concilier l'essai d'introduction sans création de personnage avec le vrai démarrage narratif comprenant sa création.
- Nom public du site et ancien sous-titre à harmoniser si souhaité.
- Acquisition des armes, inventaire durable, état post-prologue et orientation artistique finale des variantes du héros.
- Moteur/distribution finale : le site courant reste la référence ; aucun changement de technologie présumé.
