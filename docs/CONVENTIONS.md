# Conventions

- Documentation et texte affiché en français ; identifiants du code existant en anglais ou français sans renommage cosmétique.
- JavaScript classique avec `'use strict'` dans les modules, fonctions/globales partagées existantes ; logique testable dans les modules exportant une API CommonJS lorsque pertinent.
- Données JSON UTF-8, identifiants stables, clés techniques inchangées sauf changement coordonné des consommateurs ; valeurs de configuration modifiables hors logique.
- Dialogues : règles dans [DIALOGUES](story/DIALOGUES.md) ; aucun texte de scénario validé changé sans accord.
- Rendu Canvas et HUD DOM distincts. Ne pas lier règles de combat ou sauvegardes au rendu.
- Préserver l'aspect pixelisé (désactivation du lissage pour les modèles au combat), direction du regard, appuis sol, proportions et identité graphique.
- Accessibilité : boutons nommés, focus, clavier et tactile, surfaces utilisables en portrait, ARIA établie, respect de la réduction de mouvement.
- Ressources dans dist, sous leur nom existant ; aucune suppression/déplacement sans validation. Ne pas compromettre les chemins utilisés par HTML/JS ou JSON.
- Tests Node natifs avec assert, VM pour isoler la présentation ; pas d'ajout de dépendance sans nécessité. Voir [TESTING](technical/TESTING.md).
- Documentation : conventions et maintenance globales dans [AGENTS.md](../AGENTS.md) et [INDEX](INDEX.md).
