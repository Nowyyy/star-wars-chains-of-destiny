# Poses assises pour le menu principal

Sources des personnages du [menu principal](../../docs/technical/MENU_PRINCIPAL.md). Le jeu ne charge aucun de ces fichiers : il utilise une version articulée, `dist/accueil/amis.js`.

Le héros garçon et Aurek Korr, assis de dos sur un muret, avec leurs coiffures actuelles. Le décor et le vaisseau de la maquette ne sont pas inclus.

| Fichier | Contenu |
|---|---|
| [Assis.mjs](Assis.mjs) | Pose d'origine : `modeleMenu(id, secondes)`, `id` 0 pour le héros et 8 pour Aurek. Renvoie un canvas transparent de 368 × 364 à redessiner à chaque image ; le regard et la respiration bouclent en 12 secondes. |
| [Heros-Assis.glb](Heros-Assis.glb), [Aurek-Korr-Assis.glb](Aurek-Korr-Assis.glb) | Modèles 3D pour un logiciel externe, avec l'animation « Regard ». Le jeu ne lit pas ce format. |

`Assis.mjs` est autonome : il a son propre rendu et n'utilise pas le [squelette de combat](../../docs/art/ANIMATIONS.md).
