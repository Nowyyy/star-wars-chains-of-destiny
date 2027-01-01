# Scénario et prologue

Document de référence du prologue : conception d'abord, puis ce qui existe dans le code. ⚠️ Spoilers.

Chaque point de conception porte son statut : **validé**, **à équilibrer** (valeur de départ, à régler en playtest) ou **à décider**. Aucun de ces mots ne signifie « implémenté » : voir [État dans le code](#état-dans-le-code).

## Vision — validé

Le protagoniste, pauvre, travaille à la mine pour survivre et ne voit pas d'avenir sur sa planète. Une bataille lui offre une chance de partir en se faisant passer pour un clone mort. La guerre, la survie et le prix moral de l'imposture sont au centre du récit. Période : [PROJECT](../PROJECT.md).

Choix du joueur : être découvert rapidement ou non ; manifestations possibles de la Force (claire, sombre ou aucune) selon ses actes. Le prologue se termine au départ de Geboth, sauf fin alternative.

## Personnages

- **Protagoniste** : jeune mineur, prénom et garçon/fille au choix, vit seul dans une petite maison.
- **Aurek Korr** : meilleur ami, mineur, optimiste et rêveur. Accompagne le protagoniste chaque jour ; contrôlé par le joueur en combat.
- **Clones — validé** : hommes et femmes, toujours casqués. Règle volontaire du jeu, différente des films : ne pas la corriger.
- **Les deux clones escorteurs — validé** : ils accompagnent les mineurs et servent seulement le contexte. Pas de développement émotionnel. Leurs corps sont découverts près de l'entrée de la mine pendant l'attaque.
- Mara : compagne/alliée du prototype, mécanicienne selon ses dialogues. Venn : contremaître.
- CT-4092 (« Six ») : soldat rencontré sur le quai. CT-7186 (« Fil ») : référence historique à confirmer.
- Droïde/B1 et Medic du simulateur : unités d'essai, non compagnons persistants.

Lieux et présence des clones : [GEBOTH](../world/GEBOTH.md).

## Déroulement

### Réveil — validé

1. Le héros se réveille à l'étage. Il porte déjà sa tenue de mine.
2. Il descend manger au réfrigérateur.
3. Il remonte chercher le billet de son père dans sa chambre.
4. Il redescend et sort.

**Billet périmé du père** : récupéré dans la chambre, il reste examinable dans l'inventaire et revient dans la scène du départ de Geboth.

### Quêtes quotidiennes — validé

Séquence complète conservée : elle fait ressentir la monotonie avant la rupture. Durée **à équilibrer** après playtest ; l'estimation ancienne, environ 31 minutes avec l'introduction, n'est pas un objectif.

| Quête | Contenu |
|---|---|
| Un matin ordinaire | Manger, récupérer le billet du père, sortir |
| De quoi tenir la journée | Acheter une ration ; hausse des prix, crédits et inventaire |
| Les problèmes du quotidien | Aider à réparer une installation collective, récupérer une pièce chez un ferrailleur |
| Comme chaque matin | Retrouver Aurek, parler du salaire et des rêves |
| Une journée de plus | Passer le contrôle, rejoindre les deux clones et aller à la mine |

Le contremaître impose le retour au travail dans les profondeurs de la mine ; pas de choix sur les conduites. Travail : activer une foreuse, surveiller la pression, remplir des réservoirs de gaz, livrer au point de collecte. Titres et détails des quêtes à vérifier avant implémentation.

### Attaque séparatiste — validé

1. Explosion pendant le travail sur la foreuse ; un éboulement ferme la sortie normale de la galerie.
2. Traversée de la mine, avec Aurek, jusqu'au poste de sécurité : soins et blasters.
3. Sortie par la porte de service, près de l'entrée de la mine.
4. Découverte des deux clones morts et choix des armures ; combats à l'entrée de la mine, puis dans les lieux du quotidien jusqu'au spatioport.
5. Boss du spatioport, puis départ.

Parcours et zones : [GEBOTH](../world/GEBOTH.md). Combats obligatoires, boss et expérience : [PROGRESSION](../gameplay/PROGRESSION.md). Butin : [BUTIN](../gameplay/BUTIN.md).

### Choix des armures — validé

Faux choix volontaire, avec sauvegarde automatique juste avant.

- **Accepter** : les deux amis prennent les armures et l'identité des clones morts. Ils combattent jusqu'au spatioport, rejoignent un régiment de clones et embarquent vers une base spatiale républicaine. L'histoire continue.
- **Refuser** : une patrouille de clones interrompt les deux amis et les raccompagne en sécurité. Fondu au noir, texte sur la vie monotone qui reprend. C'est une vraie fin alternative, pas une défaite ; Aurek ne part pas seul. « Revenir au dernier choix » permet d'essayer l'autre voie. Texte final à écrire.

### À décider

- Scène où des clones demandent aux héros de retirer leur casque.
- Lieu exact de la découverte et du changement de tenue : près de l'entrée de la mine, où sont les corps, ou dans une grotte à l'abri des regards (ancienne version). Aucune grotte ne figure dans les zones validées.
- Combat de l'entrée de la mine avant ou après le choix des armures.
- Première arme : l'ancienne version la prend sur les deux premiers droïdes abattus ; les blasters viennent désormais du poste de sécurité, après deux combats. L'arme de ces deux combats n'est pas fixée (le bâton était envisagé).
- Blasters plus puissants pris sur les clones, avec la rafale ([D04](../DECISIONS.md)) : articulation avec ceux du poste de sécurité.
- Ordre entre la livraison du gaz au point de collecte et l'explosion dans la salle d'extraction.
- Force : la vision ci-dessus admet des manifestations dans le prologue, l'[archive](archives/PROLOGUE.md) place sa découverte plus tard, lors d'une mission.
- Conditions et conséquences d'une découverte de l'imposture ; rôle futur du compagnon.

## État dans le code

🟡 Vérifié dans la source. Écarts avec la conception : [KNOWN_ISSUES](../KNOWN_ISSUES.md), lignes P1 à P6.

- Création minimale : prénom (24 caractères maximum), garçon/fille, placement au RDC.
- `morning=0,1,2` : étapes de l'ancien matin (repas, tenue à l'étage, sortie).
- En `FREE_EXPLORE=true`, aucune de ces étapes n'est déclenchée au démarrage, qui se fait au spatioport.
- Rien après la matinée : ni quête, ni mine intérieure, ni rencontre, ni choix des armures. Les futurs déclencheurs devront appeler `startEncounter` ([Combat](../gameplay/COMBAT.md)).

### Introduction générale : essai

- Lancée par « Nouvelle partie » ou par Menu → Système → Développement → « Revoir l'intro ». Sans musique, sans création de personnage ni démarrage de quête.
- À vitesse normale, la phrase bleue sur noir apparaît en 1 s et s'efface de 4 à 5 s. Le logo STAR WARS centré recule de 6 à 16 s, puis CHAINS OF DESTINY ouvre le texte incliné.
- Le texte incliné à 35° défile sur toute la hauteur pendant 90 s. Maintenir le doigt ou le clic hors boutons accélère la cinématique ×8 jusqu'au relâchement. Toucher la scène ou déplacer la souris rappelle les commandes.
- Geboth rejoint le centre en 10 s et reste fixe 4 s. Un Venator 3D à facettes, calculé depuis [le maillage](../../dist/venator.json) exporté par [Blender](../../art/export-venator.py), survole la caméra dans l'axe de la proue pendant environ 6 s puis s'éloigne vers Geboth ([modèle](../../art/venator.blend), [image de secours](../../dist/venator.webp)). Deux plans d'étoiles remontent plus lentement. Le cercle à bord diffus se ferme puis se rouvre sur la chambre en 3,7 s par phase. Commandes et message de réveil apparaissent 2 s après la réouverture, sauf en cas de saut manuel.
- « Passer au réveil » et retour à la partie ou au menu. Le personnage est placé dans la chambre, sans animation de réveil.

## Sources

[intro.js](../../dist/intro.js), [intro.css](../../dist/intro.css), [exploration/intro-preview.js](../../dist/exploration/intro-preview.js) ; [exploration/state.js](../../dist/exploration/state.js) : `fresh` ; [exploration/main.js](../../dist/exploration/main.js) : `characterSetup` ; [exploration/input.js](../../dist/exploration/input.js) : `availableAction`. [monde.json](../../dist/donnees/monde.json) : noms et objectifs. [DIALOGUES](DIALOGUES.md) : textes. [SAVE_SYSTEM](../technical/SAVE_SYSTEM.md) : persistance. Suite de l'histoire et anciennes notes : [archive](archives/PROLOGUE.md).
