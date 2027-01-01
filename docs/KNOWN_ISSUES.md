# Problèmes connus, écarts et limites

Après nettoyage de la version 88. Les identifiants résolus sont retirés de la liste courante ; historique dans [CHANGELOG](../CHANGELOG.md).

| ID | Type | Constat |
|---|---|---|
| N2 | 📋 Manquant | L’animation spécifique du réveil reste à réaliser ; les durées et plans de l’introduction restent à ajuster. |
| P3 | 🟡 Billet | Aucun rappel dans la scène du départ de Geboth, qui n'existe pas encore. En exploration libre, le billet est déjà dans l'inventaire. |
| P4 | 🟡 Progression | Simulateur : 50 EXP par ennemi, seuils 100, 150, 200, 250. Conception : voir [PROGRESSION](gameplay/PROGRESSION.md). Aucune expérience de quête. |
| P5 | 📋 Manquant | Quêtes et combats de la mine, variantes d'attaque des extérieurs, B2, choix des armures, fin alternative et sauvegarde automatique absents du code. |
| T4 | 🟡 Sauvegarde | Exploration libre n'enregistre pas. Retour de combat conserve l'état en mémoire mais aucun état durable de combat. Le nouveau format contient le personnage, la zone et ses coordonnées ; pas de continuité automatique depuis la sauvegarde legacy préservée. |
| T6 | 🟡 Commandes | Clic sur le décor pour marcher disponible au quai seulement ; autres zones utilisent le pad/clavier. Le libellé et la mise en page doivent refléter cela. |
| T7 | 🟡 Combat | Colonnes d'actions/cibles et cadrage 4 × 4 à vérifier réellement en petit portrait. Pas de gestion de butin, XP ou inventaire persistant par le nouveau combat. |
| T8 | 🟡 Rendu | Personnages/adversaires additionnels réutilisent des modèles ; pas de sprite fille distinct sélectionné par le rendu actuel. |
| T9 | 🟡 Titres | Nom administratif Nerys distinct du titre Chains of Destiny. |
| T10 | ❓ Ressources | Aucun fichier audio ni lecteur audio détecté ; identité sonore et licences/provenance des assets non établies dans le dépôt. |

Voir les tâches dans [TODO](TODO.md) et les décisions dans [DECISIONS](DECISIONS.md).
