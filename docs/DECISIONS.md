# Décisions et arbitrages

Les décisions de conception sont issues des demandes explicites disponibles, pas déduites de l'existence d'un prototype. L'état technique est séparé.

## Validées par le créateur

| ID | Décision | Référence |
|---|---|---|
| D01 | Star Wars: Chains of Destiny est le titre retenu ; épisode de la guerre des clones, tonalité sombre et morale. | [Vision](PROJECT.md) |
| D02 | Création limitée au prénom et au choix garçon/fille ; manifestation éventuelle de la Force selon choix, imposture éventuellement découverte. | [Prologue](story/PROLOGUE.md) |
| D03 | Prologue : retour au travail imposé par le contremaître, récupération du matériel militaire à l'abri des regards. | [Prologue](story/PROLOGUE.md) |
| D04 | Blaster plus puissant obtenu sur les clones, débloquant une rafale moins précise mais potentiellement plus dommageable. | [Combat](gameplay/COMBAT.md) |
| D05 | Pixel art HD, perspective diagonale, conserver les décors et rendre les tests accessibles sur PC et mobile vertical. | [Art](art/ART_DIRECTION.md) |
| D06 | Dialogues modifiables dans des fichiers dédiés, moteur réutilisable et texte paginé ; avance par Entrée. | [Dialogues](story/DIALOGUES.md) |
| D07 | Documentation modulaire, contexte minimal, conservation des fonctionnalités et changements documentés. | [AGENTS](../AGENTS.md) |
| D09 | Butin du prologue : crédits et bactas aléatoires seulement ; l’équipement vient uniquement d’un butin scripté, donné une seule fois. | [Butin](gameplay/BUTIN.md) |

## Choix techniques constatés (pas de réorientation nouvelle)

- Web statique HTML/CSS/JavaScript, Canvas 2D et données JSON (voir [architecture](technical/ARCHITECTURE.md)).
- Simulation isolée du mode histoire ; logique de combat découplée de sa présentation. ATB Attente par défaut et mode Actif disponible. Valeurs réglables.
- Le stockage local existant ne doit pas être écrasé par une session de test. L'ancien emplacement reste intact, le futur prologue a un emplacement versionné distinct.
- D08 — Nettoyage demandé : retrait de la petite quête, de ses embranchements historiques et de l'ancien combat ; un seul système de combat ATB pour les tests et les futures rencontres.

## ❓ À faire valider

- Attributs : points par niveau (deux), remboursement, effet de la Force et niveau de sa révélation ; contenu réel des quêtes du journal.
- Version cible précise du prologue : ordre des scènes, actions imposées et conséquences détaillées (N2).
- Comment concilier l'essai d'introduction sans création de personnage avec le vrai démarrage narratif comprenant sa création.
- Nom public du site et ancien sous-titre à harmoniser si souhaité.
- Règles de progression, acquisition des armes, inventaire durable, état post-prologue et orientation artistique finale des variantes du héros.
- Moteur/distribution finale : le site courant reste la référence ; aucun changement de technologie présumé.
