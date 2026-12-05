# Ressources 360 : corrections à faire dans la base

Relevé établi à partir de l'export `ressources-360-collectes.csv` (27 collectes, 186 lignes, opération « Challenge Territorial 1/2 Tonnes »). À corriger dans 360, puis à vérifier sur un nouvel export.

## 1. Erreur de rattachement (impact sur les chiffres)

| Collecte | Problème | Correction proposée |
|---|---|---|
| COL-2026-0019 (472,4 kg) | Apporteur « Mairie de Lit et Mixe » mais point de collecte « Mairie de Linxe » | Point : Mairie de Lit-et-Mixe, commune du point : Lit-et-Mixe, EPCI : CC Côte Landes Nature (créer le point s'il n'existe pas) |

Effet : Linxe passe de 805,8 kg à 333,4 kg, Lit-et-Mixe passe de 0 à 472,4 kg.

### Enlèvements chez des particuliers

Créer un point de collecte « PARTICULIER » (sans commune ni EPCI) et y rattacher COL-2026-0012 (23 kg) et COL-2026-0013 (70 kg). À exclure des analyses par point ou par commune et de la carte du site : ce n'est pas un lieu de collecte.

### Enlèvements chez des organismes

Créer un regroupement « ORGANISME » (sans commune ni EPCI) et y rattacher COL-2026-0022 (Klub, 182 kg) et COL-2026-0009 (Sidem, 40 kg). Même précaution que pour PARTICULIER. Alternative : un point « Klub » et un point « Sidem » séparés.

Les apports directs de particuliers restent sans point (éventuellement renommés « APPORT DIRECT »).

## 2. Collecte de test

| Collecte | Problème | Correction proposée |
|---|---|---|
| COL-2026-0008 | Apporteur « TEST », 10 kg, 1 unité centrale. Comptée dans le compteur public (2 011,8 kg au lieu de 2 001,8 kg) | À supprimer ou à sortir de l'opération, selon votre décision |

## 3. Doublons probables dans une même collecte (COL-2026-0003)

Lignes de même catégorie et même libellé, saisies deux fois. À vérifier : vrai doublon de saisie ou deux lots distincts.

| Catégorie | Lignes | Quantités |
|---|---|---|
| Périphérique « Repeteur Wifi » / « Repeteur wifi » | 2 | 1 + 1 |
| Souris | 2 | 2 + 2 |
| Clavier | 2 | 2 + 3 |
| Son et audio | 2 | 1 + 2 |

## 4. Noms écrits de plusieurs façons

Apporteurs :
- « Domolande » et Domolandes
- « Agrolande » et Agrolandes
- « Marie de linxe » (COL-2026-0020) : Mairie de Linxe
- « Mairie de Lit et Mixe » : Mairie de Lit-et-Mixe
- « Linxe » et « Mairie de Linxe » pour les collectes de la mairie

Communes :
- « Saint Geours de Maremne » (avec espace final) et « Saint-Geours-de-Maremne »
- « Vielle Saint Girons » et « Vielle-Saint-Girons »
- « Haut Mauco » : Haut-Mauco
- « Labenne » (avec espace final)

Points de collecte :
- « Service Technique de Labenne » : Services techniques de Labenne
- « Domolande » : Domolandes

## 5. Champs incomplets

- **Point de collecte** vide sur 11 collectes (enlèvements et apports directs : normal, mais à confirmer).
- **EPCI** vide sur 14 collectes, dont COL-2026-0015 (Domolandes), COL-2026-0016 (Labenne), COL-2026-0022 (Klub), COL-2026-0023 (Agrolandes) et les apports de particuliers.
- **Commune notée** vide sur 7 collectes (apports directs de particuliers et Sidem).
- **Mode d'entrée** : COL-2026-0004 (Landes Partage) est saisi en « Point permanent » alors que tous les points sont provisoires pour le challenge.
- **Partenaire** : « non » sur plusieurs mairies (Linxe, Labenne, Lit-et-Mixe), « oui » sur d'autres.
- **Type de point** : « temporaire » ou vide, il n'apporte aucune information.

## 6. Poids qui ne se recoupent pas

Le poids pesé est comparé au poids calculé à partir des lignes de matériel. Un écart important peut venir de matériel oublié dans la saisie ou d'un poids mal saisi.

| Collecte | Poids pesé | Poids calculé | Rapport |
|---|---|---|---|
| COL-2026-0012 | 23 kg | 0,5 kg | 2 % (une seule ligne : Home Cinéma) |
| COL-2026-0019 | 472,4 kg | 115,3 kg | 24 % |
| COL-2026-0020 | 208,3 kg | 64,7 kg | 31 % |
| COL-2026-0001 | 2,5 kg | 0,8 kg | 32 % |
| COL-2026-0025 | 39,5 kg | 12,5 kg | 32 % |
| COL-2026-0014 | 106 kg | 52,9 kg | 50 % |
| COL-2026-0009 | 40 kg | 20,3 kg | 51 % |
| COL-2026-0021 | 133 kg | 67,45 kg | 51 % |

À l'inverse, COL-2026-0022 (Klub) est plus lourde en poids calculé (222 kg) qu'en poids pesé (182 kg).

12 lots de câblerie et de vrac n'ont pas de poids renseigné.

## 7. Libellés libres hétérogènes

Catégories très génériques où le libellé libre fait tout le travail : « Périphérique » (26 appareils, libellés variés), « Informatique », « Son et audio ». À normaliser si vous voulez en tirer une statistique fiable.
