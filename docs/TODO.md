# Tâches restantes

Priorités recommandées, non équivalentes à des décisions validées. Les bugs/écarts détaillés ont leurs identifiants dans [KNOWN_ISSUES](KNOWN_ISSUES.md).

## P0 — Préserver et vérifier

- [ ] Valider manuellement les six zones, transitions, dialogues et retour de combat sur PC et mobile portrait selon [TESTING](technical/TESTING.md).
- [ ] Confirmer l'ordre de reprise narrative et le point de départ des essais ; conserver l'exploration libre jusqu'à validation.
- [ ] Valider le déroulé précis du futur prologue et de son introduction (N2).
- [ ] Vérifier les nouvelles commandes au format mobile et le cycle de rencontre ATB en navigateur.

## P1 — Prologue et combat narratif

- [ ] Implémenter l'introduction générale du jeu et son entrée « Voir l'introduction » dans la pause, avec restauration intégrale de la session testée.
- [ ] Terminer la journée à la mine selon [PROLOGUE](story/PROLOGUE.md), puis les premières rencontres et la récupération des armures.
- [ ] Brancher les rencontres du futur prologue à `startEncounter` ; définir équipement persistant, gains et issues.
- [ ] Rédiger les nouveaux dialogues de prologue dans les JSON à identifiants stables.
- [ ] Tester le format versionné et vérifier la reprise avant de réactiver le mode narratif.

## P2 — Extension après validation

- [ ] Définir progression, statistiques, inventaire et équipement RPG, puis les couches de données correspondantes.
- [ ] Décider du rôle des compagnons et des embranchements post-prologue.
- [ ] Finaliser visuels garçon/fille, tenues et animations, puis définir l'audio.
- [ ] Définir une stratégie de tests de navigateur et de performances mobiles.

Ne pas traiter cette liste comme une autorisation à changer les règles validées. Voir [DECISIONS](DECISIONS.md).
