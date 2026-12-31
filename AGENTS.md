# Instructions permanentes

Applicable à l'intégralité de Star Wars: Chains of Destiny. Préserver la qualité, la stabilité et la continuité ; optimiser les tokens sans sacrifier la vérification.

## Contexte minimal

1. Lire [docs/INDEX.md](docs/INDEX.md) pour identifier les documents utiles.
2. En reprise ou nouvelle conversation, lire [docs/STATUS.md](docs/STATUS.md).
3. Lire uniquement les documents spécialisés, les décisions et les sources directement concernés. Consulter l'architecture uniquement si nécessaire.
4. Vérifier la version Git, les modifications existantes et les dépendances avant toute édition. Ne jamais supposer que le travail d'une autre conversation est accessible ; signaler un accès manquant.
5. Le code est la référence de ce qui fonctionne réellement ; les décisions validées font autorité pour la conception. Documenter les divergences au lieu de changer silencieusement le scénario.

## Développement

- Réutiliser les systèmes et conventions existants, modifier seulement les portions nécessaires ; aucune réécriture, dépendance ou refactorisation sans besoin.
- Ne pas supprimer de fonctionnalité validée ni déplacer de ressources sans justification et autorisation. Ne pas modifier le scénario, les mécaniques ou la direction artistique validés sans accord.
- Préserver PC, clavier, souris, mobile tactile et orientation verticale ; contrôler aussi les changements de taille.
- Exclure caches, dépendances, fichiers volumineux et historique sans rapport des recherches courantes. Grouper les opérations indépendantes et limiter les sorties.
- Ne pas réafficher le code intégré ni multiplier les variantes. Demander une clarification seulement en présence d'une ambiguïté bloquante.

## Vérification

- Tester les fonctions modifiées et leurs dépendances ; élargir pour un changement structurant.
- Voir [docs/technical/TESTING.md](docs/technical/TESTING.md). Pour affichage/commandes, vérifier le navigateur aux formats PC et mobile portrait.
- Ne jamais déclarer une fonctionnalité terminée sans preuve. Distinguer analyse statique, test automatisé et essai réel ; signaler tout test non exécuté.
- Ne pas écraser la sauvegarde du joueur lors d'un test.

## Documentation

- Après toute modification significative, mettre à jour les documents concernés et [CHANGELOG.md](CHANGELOG.md). Actualiser STATUS/TODO, DECISIONS (choix structurant validé), INDEX (structure) et ARCHITECTURE (changement technique) si pertinents.
- Un document = un domaine ; viser 50–150 lignes lorsque justifié, scinder au-delà de 200 lignes si utile, avec OVERVIEW.md pour les systèmes complexes. Ne créer ni fichiers vides ni découpages artificiels.
- Une seule référence par information, liens relatifs, aucun code source recopié. Prioriser objectif, état, règles, fichiers, dépendances, limitations, évolutions et points à valider.
- Employer les statuts de [docs/INDEX.md](docs/INDEX.md), en distinguant implémentation, mode expérimental, conception et incertitude. Supprimer l'obsolète après vérification ; préserver les renseignements utiles.
- Valider les liens relatifs et chemins. Ne pas prétendre avoir analysé un fichier inaccessible.

## Conversations et rendu

- Une conversation par fonctionnalité importante ; garder les micro-corrections ensemble. Avant de repartir, consigner le travail, problèmes et prochaines étapes.
- Réponses courtes : modifications, fichiers principaux, tests et résultats, problèmes, décisions non validées et instructions de test si utiles. Aucun historique répétitif.
