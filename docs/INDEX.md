# Index documentaire

Commencer par [STATUS](STATUS.md) en reprise. Ouvrir seulement les documents utiles ; les informations détaillées ne sont pas répétées dans les résumés.

## Pilotage

| Document | Quand le lire |
|---|---|
| [PROJECT](PROJECT.md) | Vision et contraintes générales |
| [STATUS](STATUS.md) | État vérifié et mode actif |
| [ROADMAP](ROADMAP.md) | Jalons de développement |
| [TODO](TODO.md) | Travaux prioritaires |
| [DECISIONS](DECISIONS.md) | Décisions validées et arbitrages |
| [KNOWN_ISSUES](KNOWN_ISSUES.md) | Limites et divergences |
| [CHANGELOG](../CHANGELOG.md) | Historique significatif |

## Systèmes

| Domaine | Document de référence |
|---|---|
| Groupe, équipement et composition du simulateur | [gameplay/EQUIPE](gameplay/EQUIPE.md) |
| Combat ATB, simulation, armes, objets | [gameplay/COMBAT](gameplay/COMBAT.md) |
| Expérience, niveaux et combats obligatoires du prologue | [gameplay/PROGRESSION](gameplay/PROGRESSION.md) |
| Butin aléatoire et scripté, bactas, crédits | [gameplay/BUTIN](gameplay/BUTIN.md) |
| Déplacements, inventaire, objectifs | [gameplay/EXPLORATION](gameplay/EXPLORATION.md) |
| Scénario du prologue : décisions, déroulement, choix, personnages (spoilers) | [story/PROLOGUE](story/PROLOGUE.md) |
| Archive de conception du 31/12/2026 : notes non reprises et suite de l’histoire (spoilers ; non probante pour l’implémentation) | [story/archives/PROLOGUE](story/archives/PROLOGUE.md) |
| Dialogues et édition textuelle | [story/DIALOGUES](story/DIALOGUES.md) |
| Zones et données | [world/GEBOTH](world/GEBOTH.md) |
| Architecture et arborescence source | [technical/ARCHITECTURE](technical/ARCHITECTURE.md) |
| Sauvegardes et isolation des essais | [technical/SAVE_SYSTEM](technical/SAVE_SYSTEM.md) |
| Commandes et adaptation mobile | [technical/CONTROLS](technical/CONTROLS.md) |
| Tests, vérifications et lancement | [technical/TESTING](technical/TESTING.md) |
| Graphismes, modèles, animations, interface, audio | [art/ART_DIRECTION](art/ART_DIRECTION.md) |
| Animations de combat et d'exploration, page de test | [art/ANIMATIONS](art/ANIMATIONS.md) |
| Sources des personnages du menu principal, non chargées par le jeu | [reserve/menu-principal](../reserve/menu-principal/README.md) |
| Menu principal, logo du studio | [technical/MENU_PRINCIPAL](technical/MENU_PRINCIPAL.md) |
| Effet rétro façon PS1 : réglages, rendu, essai | [technical/EFFET_RETRO](technical/EFFET_RETRO.md) |
| Conventions techniques | [CONVENTIONS](CONVENTIONS.md) |

## Légende

- ✅ Implémenté : constaté dans la source ; préciser la preuve et le périmètre, pas une garantie d'absence de bugs.
- 🟡 Partiellement implémenté : code existant mais incomplet, désactivé ou non intégré à son usage cible.
- 🧪 Expérimental : test ou prototype volontairement isolé.
- 📋 Planifié : demande ou décision de conception non réalisée.
- ❓ À définir : décision ou preuve manquante.
- 🐛 Problème connu : écart établi ; préciser s'il vient d'une lecture statique plutôt que d'une reproduction.

Dans les documents de conception, un autre statut porte sur la décision, pas sur le code : **validé**, **à équilibrer** (valeur de départ, à régler en playtest), **à décider**.

Instructions transversales : [AGENTS.md](../AGENTS.md).
