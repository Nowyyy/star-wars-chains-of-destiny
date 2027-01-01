# Problèmes connus, écarts et limites

Après nettoyage de la version 88. Les identifiants résolus sont retirés de la liste courante ; historique dans [CHANGELOG](../CHANGELOG.md).

| ID | Type | Constat |
|---|---|---|
| N2 | 📋 Manquant | L’animation spécifique du réveil reste à réaliser ; les durées et plans de l’introduction restent à ajuster. |
| P1 | 🟡 Réveil | Le vrai départ place le héros au RDC, pas à l'étage ; seul l'essai d'introduction commence dans la chambre, matin déjà terminé. |
| P2 | 🟡 Tenue | Le code demande encore « S'habiller » à l'étage avant de sortir, avec ses objectifs dans `monde.json`. Le héros est pourtant dessiné en tenue dès le départ. |
| P3 | 🟡 Billet | Présent d'office dans l'inventaire : aucune récupération dans la chambre, aucun rappel au départ de Geboth. |
| P4 | 🟡 Progression | Simulateur : 50 EXP par ennemi, seuils 100, 150, 200, 250. Conception : voir [PROGRESSION](gameplay/PROGRESSION.md). Aucune expérience de quête. |
| P5 | 📋 Manquant | Zones intérieures de la mine, variantes d'attaque, B2, choix des armures, fin alternative et sauvegarde automatique absents du code. |
| P6 | ❓ Clones | « Mes frères m'appellent « Six » », réplique de CT-4092, ne mentionne que des frères alors que les clones sont hommes et femmes. À arbitrer. |
| T4 | 🟡 Sauvegarde | Exploration libre n'enregistre pas. Retour de combat conserve l'état en mémoire mais aucun état durable de combat. Le nouveau format contient le personnage, la zone et ses coordonnées ; pas de continuité automatique depuis la sauvegarde legacy préservée. |
| T6 | 🟡 Commandes | Clic sur le décor pour marcher disponible au quai seulement ; autres zones utilisent le pad/clavier. Le libellé et la mise en page doivent refléter cela. |
| T7 | 🟡 Combat | Colonnes d'actions/cibles et cadrage 4 × 4 à vérifier réellement en petit portrait. Pas de gestion de butin, XP ou inventaire persistant par le nouveau combat. |
| T8 | 🟡 Rendu | Personnages/adversaires additionnels réutilisent des modèles ; pas de sprite fille distinct sélectionné par le rendu actuel. |
| T9 | 🟡 Titres | Nom administratif Nerys distinct du titre Chains of Destiny. |
| T10 | ❓ Ressources | Aucun fichier audio ni lecteur audio détecté ; identité sonore et licences/provenance des assets non établies dans le dépôt. |

Voir les tâches dans [TODO](TODO.md) et les décisions dans [DECISIONS](DECISIONS.md).
