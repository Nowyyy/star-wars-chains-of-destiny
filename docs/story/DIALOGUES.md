# Dialogues et édition des textes

✅ Moteur réutilisable implémenté ; les dialogues neutres sont externalisés et les textes obsolètes retirés. Aucun état de quête n'est stocké dans le moteur.

## Organisation

| Fichier | Identifiants existants |
|---|---|
| [lieux/quai.json](../../dist/dialogues/lieux/quai.json) | quai.mara.cle ; quai.mara.dortoir ; quai.venn.horloge ; quai.venn.bureau ; quai.six.surveillance ; quai.six.surnom ; quai.six.interdit (approche de la piste) |
| [lieux/maison.json](../../dist/dialogues/lieux/maison.json) | maison.billet |
| [lieux/mine.json](../../dist/dialogues/lieux/mine.json) | réservé à la mine, vide |

Chaque identifiant stable est un tableau non vide de répliques ; chaque réplique a `personnage` (chaîne) et `texte` (chaîne ou objet avec variantes `garcon` et `fille`). Ordre de lecture = ordre du tableau. Pour le protagoniste, utiliser `personnage: joueur`; son prénom sera affiché et son portrait suit la variante choisie. Ajouter éventuellement `emotion` à chaque réplique : `neutre`, `sourire`, `inquietude`, `tristesse` ou `colere` (accents acceptés). Sans émotion reconnue, le portrait neutre est utilisé. Les dix images du protagoniste se trouvent dans `dist/portraits/joueur/`. Pour `Aurek Korr` ou `Aurek`, les mêmes émotions sélectionnent les cinq colonnes de `dist/portraits/aurek-expressions.webp`. Le menu Groupe utilise la première. Variables : `{nom}`, `{planete}` (le contexte est fourni par `game.js`). Sans genre choisi = variante garçon ; valeurs manquantes de variable laissées intactes.

Ajouter un dialogue dans un fichier déjà référencé en respectant le préfixe et les identifiants uniques ; pour un nouveau fichier, ajouter la correspondance dans `DIALOGUE_FILES` de `interface/dialogues.js`. Les identifiants utilisent minuscules, chiffres, underscores et points. Respecter JSON UTF-8 : guillemets doubles, pas de commentaires ou virgule finale, retours ligne encodés `\n`.

## Fonctionnement

- `DialogueCatalog.get(id)` choisit le fichier par préfixe, valide et met en cache sa promesse ; en cas d'erreur, purge le cache, signale au code appelant.
- `DialogueController` : interpolation, pagination par mots selon la mesure réelle de la zone de texte, effet machine à écrire (18 ms/caractère par défaut), plusieurs répliques, choix à la fin, callback exécuté une fois.
- `playDialogue(id,{onComplete,choices,actor,helmet,fallback})` lance un identifiant ; le callback est facultatif. En cas d'erreur, utilise le texte de secours s'il existe, sinon restaure l'état précédent et affiche un message ; console avertie.
- Les règles, choix et conséquences des quêtes restent dans le code, jamais dans le JSON d'une réplique.
- Entrée, clic/toucher hors bouton ou bouton dédié accélèrent la frappe puis avancent ; les choix apparaissent après la dernière réplique. Voir [CONTROLS](../technical/CONTROLS.md).
- Le panneau bleu de hauteur constante réserve une zone mesurée à la réplique et une liste défilante pour 2 à 4 choix. Fermer apparaît en ambre à la fin sans choix.
- Le champ optionnel `emotion` accepte neutre, sourire, inquiétude, tristesse et colère. Le joueur et Aurek ont cinq variantes. Les autres locuteurs utilisent leur portrait neutre si la variante manque.

## Édition et validation

Modifier le JSON dans les sources, tester via HTTP et lancer `node tests/dialogue-engine.test.js`. Pour présenter les textes modifiés aux joueurs, republier le site (pas uniquement sauvegarder les fichiers). Les fichiers sont chargés à la demande ; recharger une session pour voir une modification après mise en cache.

Sources : [dialogue-engine.js](../../dist/dialogue-engine.js), [interface/dialogues.js](../../dist/interface/dialogues.js), [index.html](../../dist/index.html). Voir [prologue](PROLOGUE.md) et [monde](../world/GEBOTH.md).

Affichage : carte en bas de la scène, quatre lignes au plus par page. La hauteur de la page entière est réservée dès le début, la carte ne bouge donc pas pendant la frappe. Les choix s’affichent sous le texte.
