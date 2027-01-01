# Commandes, orientation et interface

✅ Commandes clavier et tactiles présentes. Compatibilité mobile recherchée ; vérifier dans un navigateur réel avant de déclarer une interface validée.

| Contexte | Ordinateur | Mobile |
|---|---|---|
| Déplacement | Flèches, ZQSD ou WASD ; clic au sol au quai | Joystick flottant : glisser le doigt n'importe où sur la scène, huit directions ; toucher court sur le sol au quai |
| Interaction | E ou bouton d’action ; clic PNJ au quai | Bouton d’action (Parler, Entrer…), visible seulement si une action est possible ; toucher PNJ au quai |
| Inventaire | I ou Menu | Menu → Inventaire |
| Groupe et Journal | Menu | Menu → Groupe ou Journal |
| Combat rapide | Menu → Système → Développement → Combat rapide | Même chemin |
| Dialogue | Entrée ou clic ; boutons de choix | Toucher/continuer/choix |
| Pause | Bouton Menu | Bouton Menu |
| Combat ATB | Clic, touches numériques (ordre des boutons), Tab + Entrée pour fiches | Boutons et fiches/canvases cliquables |
| Ciblage | Échap ou même action pour annuler | Même action / autre action, Retour pour objets |
| Introduction de combat | Entrée/Espace/Échap ou bouton | Accès direct au combat |

Le moteur ATB est la seule interface de combat (voir [COMBAT](../gameplay/COMBAT.md)). Le bouton Menu est masqué durant le combat et temporairement bloqué par certaines scènes/transitions.

## Disposition

- Jeu vertical centré sur ordinateur (largeur max 620 px et liée à la hauteur) ; plein écran en format étroit. À hauteur ≤ 500 px, les dialogues et le combat passent côte à côte.
- Exploration : décor en plein écran, bandeau flottant, joystick et bouton d’action transparents par-dessus ([hud.css](../../dist/hud.css)). Le panneau garde sa hauteur, donc le cadrage de la caméra. Une étiquette nomme le personnage à portée. La pastille du Menu disparaît après sa première ouverture.
- Dialogue en surimpression sur la scène ; dialogue avec portrait et texte paginé, choix défilants. Le Menu couvre la scène sans redimensionner les commandes.
- Boutons tactiles et choix de cibles sur la scène ou les fiches ; groupes alliés/ennemis séparés ; le CSS adapte tailles et commandes à l'espace.
- `prefers-reduced-motion` réduit certains effets et saute les introductions de combat ; ne pas supposer que toutes animations sont désactivées.

Le joystick vient sous le doigt, puis reprend sa place quand on le lâche. Un toucher sans glisser reste un toucher (parler, aller à un endroit du quai). Il suit un seul pointeur et libère la direction à la fin ou à l’annulation ; les touches clavier restent indépendantes. [pad-direction.js](../../dist/pad-direction.js).

Sources : [index.html](../../dist/index.html), [battle.css](../../dist/battle.css), [exploration/input.js](../../dist/exploration/input.js), [interface/hud.js](../../dist/interface/hud.js), [combat/input.js](../../dist/combat/input.js). Test manuel recommandé : [TESTING](TESTING.md).

Le Menu est plein écran, avec quatre onglets : Groupe, Inventaire, Journal et Système. Échap ou le bouton en haut à droite revient d’un sous-écran, puis ferme. Système contient la sauvegarde (désactivée en exploration libre), la taille et la vitesse du texte, les commandes, Quitter et Développement : combat rapide, variante du joueur, introduction et [statistiques de test](../gameplay/EQUIPE.md). Son est grisé, le jeu n’a pas d’audio.

En exploration, les deux bandeaux passent à 65 % d’opacité après 15 secondes d’arrêt puis disparaissent progressivement en 12 secondes. Un appui sur les commandes les réaffiche pendant 15 secondes. La marche les réactive immédiatement. Le rendu peut continuer sous le panneau inférieur sans modifier le repère des clics, qui reste celui de la scène.
