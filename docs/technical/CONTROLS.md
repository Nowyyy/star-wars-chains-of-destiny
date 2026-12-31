# Commandes, orientation et interface

✅ Commandes clavier et tactiles présentes. Compatibilité mobile recherchée ; vérifier dans un navigateur réel avant de déclarer une interface validée.

| Contexte | Ordinateur | Mobile |
|---|---|---|
| Déplacement | Flèches, ZQSD ou WASD ; clic au sol au quai | Pad directionnel maintenu ou glissement entre directions (diagonales possibles) ; toucher le sol au quai |
| Interaction | E ; clic PNJ au quai | Interagir ; toucher PNJ au quai |
| Inventaire | I ou bouton | Inventaire |
| Groupe et Journal | Boutons du bandeau inférieur | Groupe et Journal |
| Essai de combat | Menu → clé → Essai de combat | Même chemin |
| Dialogue | Entrée ou clic ; boutons de choix | Toucher/continuer/choix |
| Pause | Bouton Menu | Bouton Menu |
| Combat ATB | Clic, touches numériques (ordre des boutons), Tab + Entrée pour fiches | Boutons et fiches/canvases cliquables |
| Ciblage | Échap ou même action pour annuler | Même action / autre action, Retour pour objets |
| Introduction de combat | Entrée/Espace/Échap ou bouton | Accès direct au combat |

Le moteur ATB est la seule interface de combat (voir [COMBAT](../gameplay/COMBAT.md)). Le bouton Menu est masqué durant le combat et temporairement bloqué par certaines scènes/transitions.

## Disposition

- Jeu vertical centré sur ordinateur (largeur max 620 px et liée à la hauteur) ; plein écran en format étroit. À hauteur ≤ 500 px, panneaux horizontaux côte à côte.
- Canvas flexible, HUD au-dessus, panneau de commandes en dessous (portrait), marges safe-area, pad multi-direction.
- Dialogue en surimpression sur la scène ; dialogue avec portrait et texte paginé, choix défilants. L’inventaire, la pause et la gestion du groupe s’ouvrent au-dessus de la scène, sans redimensionner les commandes.
- Boutons tactiles et choix de cibles sur la scène ou les fiches ; groupes alliés/ennemis séparés ; le CSS adapte tailles et commandes à l'espace.
- `prefers-reduced-motion` réduit certains effets et saute les introductions de combat ; ne pas supposer que toutes animations sont désactivées.

Le pad suit un seul pointeur, libère la direction à la fin, à l’annulation ou hors de sa zone ; les touches clavier restent indépendantes. [pad-direction.js](../../dist/pad-direction.js).

Sources : [index.html](../../dist/index.html), [battle.css](../../dist/battle.css), [exploration/input.js](../../dist/exploration/input.js), [interface/hud.js](../../dist/interface/hud.js), [combat/input.js](../../dist/combat/input.js). Test manuel recommandé : [TESTING](TESTING.md).

Pause propose Reprendre, Options (vitesse du texte et aide), Sauvegarder / Charger (désactivé en exploration libre) et Quitter avec confirmation. La clé ouvre Développement pour la variante du joueur, l’introduction ainsi que le combat et les [statistiques de test](../gameplay/EQUIPE.md).

En exploration, les deux bandeaux passent à 65 % d’opacité après 15 secondes d’arrêt puis disparaissent progressivement en 12 secondes. Un appui sur les commandes les réaffiche pendant 15 secondes. La marche les réactive immédiatement. Le rendu peut continuer sous le panneau inférieur sans modifier le repère des clics, qui reste celui de la scène.
