# Butin de fin de combat

✅ Règles, écran de victoire et remise du butin. 📋 Aucune rencontre de l'histoire n'existe encore : seuls les combats d'essai montrent du butin, sans le garder.

## Règles

**Validé** pour le prologue : butin scripté uniquement, sauf un peu d'argent et des bactas, seuls à pouvoir tomber aléatoirement. Montants et chances : à équilibrer.

- Calculé une seule fois, à la victoire. Fuite et défaite ne donnent rien.
- Deux sources, qui s'additionnent : aléatoire et scriptée.

### Aléatoire, pendant le prologue

- Crédits républicains : 8 à 15 par droïde vaincu, additionnés.
- Bacta : un seul tirage par combat, à 20 %. Combat gagné sans bacta : +15 points pour le suivant, 100 % au plus. Bacta obtenu : retour à 20 %.
- Groupe ayant déjà 5 bactas : aucun tirage, la chance ne bouge pas.
- Jamais d'arme, de tenue, d'équipement ni d'objet de quête.

### Scripté

- Écrit à la main dans la rencontre ou l'événement, garanti, donné une seule fois par identifiant, même si la scène est rejouée.
- Seule façon d'obtenir de l'équipement pendant le prologue. Le plafond de 5 bactas ne s'y applique pas et la chance de bacta ne change pas.

## Réglages

Table `loot` de [combat-config.json](../../dist/combat-config.json), une entrée par chapitre ; `s.chapter` choisit la table (`prologue` au départ).

| Champ | Rôle |
|---|---|
| `credits.min`, `credits.max` | Montant par ennemi |
| `bacta.start` | Stock d'une nouvelle partie (3, à valider) |
| `bacta.chance`, `bacta.missBonus` | Chance de départ et hausse après un combat sans bacta |
| `bacta.maxStock` | Stock à partir duquel le tirage s'arrête |
| `items` | Autres objets aléatoires, `{id, chance}` ; vide pendant le prologue |

## Ajouter un butin scripté

- Rencontre : `startEncounter({…, loot:{id:'prologue.duel', credits:50, items:[{id:'fusil_test'},{id:'bacta',quantity:2}], random:false}})`. `random:false` coupe l'aléatoire ; sans ce champ, les deux s'ajoutent.
- Événement hors combat : `giveScriptedLoot({id, credits, items})`, qui affiche « Obtenu : … » et répond `false` si le butin a déjà été reçu.
- `id` doit être unique dans le jeu. Un objet est `bacta`, `gros_bacta` ou un identifiant de [equipment-catalog.js](../../dist/equipment-catalog.js) ; un identifiant inconnu est refusé. Dans le catalogue, `loot:true` cache l'objet de l'inventaire tant qu'il n'est pas obtenu.

## Stock du groupe

- Le Bacta (cuve fine) remplace le Médipack (identifiant technique inchangé : `medpack`, +50 PV).
- Le Gros bacta (grosse cuve, `medpack_large`, +150 PV) ne vient que d'un butin scripté. Son stock est compté à part : il n'entre pas dans la limite de 5.
- Une rencontre utilise les bactas du groupe, sauf si elle impose son propre stock. Ceux utilisés sont retirés à la victoire ou à la fuite ; après une défaite, le groupe les retrouve.
- Les combats d'essai gardent leur stock fixe de 3 bactas, 1 gros bacta et 2 grenades.

## Affichage

Écran de victoire : crédits, puis objets ; butin scripté en doré avec la mention « Récompense » ; aucune section sans butin. Total de crédits sous la grille de l'Inventaire. Le symbole du crédit accompagne les montants ; l'image des lingots représente les crédits comme objet.

## Fichiers

[combat/loot.js](../../dist/combat/loot.js) : calcul pur. [combat/rewards.js](../../dist/combat/rewards.js) : stock, remise et lignes affichées. Sauvegarde : [SAVE_SYSTEM](../technical/SAVE_SYSTEM.md). Tests : [loot.test.js](../../tests/loot.test.js).
