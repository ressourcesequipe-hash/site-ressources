# Ressources 360 : audit UX

Relevé du 7 novembre 2026, à partir du code de l'application (projet `etabli`). Classé par gravité : ce qui fait perdre du travail ou mentir l'écran d'abord, le confort ensuite.

## Gravité haute : l'écran ment ou du travail se perd

### 1. Les erreurs réseau s'affichent comme des listes vides
45 chargements, sur 22 écrans, remplacent une erreur par une liste vide (`.catch(() => setListe([]))`). Si le serveur ou la connexion tombe, l'équipe lit « Tout est contrôlé », « Aucun appareil » ou un rapport à zéro, et croit que c'est vrai.
**Correctif :** un état « Impossible de charger, réessayer » distinct de l'état vide, partout. Un composant commun, branché écran par écran.
Écrans les plus touchés : Rapports (5), Sorties, Caisse, Collectes, OngletsCollecte (4 chacun).

### 2. Suppressions sans confirmation ni retour en arrière
Un clic suffit, sans filet, pour :
- retirer une photo d'un appareil (`Photo.jsx`) ;
- retirer une ligne d'une collecte (`Collectes.jsx`), ce qui change les poids et les bilans ;
- supprimer un instantané de sauvegarde (`OngletSauvegarde.jsx`).
Les suppressions de collecte et de fiche, elles, demandent bien une confirmation.
**Correctif :** une confirmation courte, ou mieux un bandeau « Supprimé. Annuler » pendant quelques secondes.

### 3. Une fiche modifiée peut être quittée sans prévenir
Sur la fiche appareil, les champs modifiés restent en brouillon jusqu'à « Enregistrer ». Changer de page, fermer l'onglet ou scanner un autre appareil les perd en silence.
**Correctif :** avertir avant de quitter quand il reste des modifications.

### 4. Le panier de la caisse disparaît au rechargement
Un rechargement, une mise en veille de la tablette ou une fausse manœuvre vident le panier en cours devant le client.
**Correctif :** garder le panier en cours dans le navigateur jusqu'à l'encaissement (comme le brouillon de collecte le fait déjà).

## Gravité moyenne : ralentit ou embrouille

### 5. Tous les onglets s'appellent « Ressources 360 — Recyclerie »
Aucun écran ne donne son titre au navigateur. Avec trois fiches et la caisse ouvertes, impossible de s'y retrouver dans les onglets ni dans l'historique.
**Correctif :** titre par écran (« Atelier · 360 », « EQ-0123 Écran plat · 360 »…).

### 6. Atelier : deux systèmes de navigation superposés
Les deux grandes portes (« Trier ce qui arrive », « Travailler un appareil ») et la rangée « Filtrer par état » font la même chose, avec des chiffres qui se recoupent (492 en haut, 492 en bas). On ne sait pas lequel utiliser.
**Correctif :** garder les portes ; rendre les états secondaires (repliés par défaut, ou dans la seule porte « Travailler »).

### 7. Atelier : 492 lignes à la suite, sans regroupement
Même avec le filtre par type ajouté aujourd'hui, la liste « Trier ce qui arrive » reste une seule colonne. Les lignes d'une même collecte sont éparpillées dans l'ordre d'arrivée.
**Correctif :** regrouper par collecte (titre de collecte repliable, avec son total), ou proposer le choix « par collecte / par type ».

### 8. Retours après action inégaux
Certains écrans disent « Enregistré » (fiche appareil, collectes), d'autres rien du tout (déplacement d'emplacement, photo principale, retrait d'une ligne de caisse). L'utilisateur reclique pour être sûr.
**Correctif :** un petit message de confirmation commun, utilisé partout.

### 9. Texte très petit
52 textes en 10 ou 11 pixels (sous-lignes de l'Atelier, pastilles, compteurs). Illisible sur une tablette tenue à bout de bras à l'atelier.
**Correctif :** 12 px minimum, 13 px pour ce qui se lit en travaillant.

## Gravité basse : finitions

### 10. Placeholder trompeur sur la recherche de l'Atelier
Il annonce « EQ-…, code court, série, modèle, collecte… » mais pas le type ni le nom, alors que c'est ce qu'on cherche le plus. À reformuler : « Écran, portable, EQ-…, collecte… ».

### 11. « Chargement… » partout en texte brut (34 fois)
Rien n'indique la forme de ce qui arrive, et la page saute quand les données arrivent. Des blocs gris à la forme des cartes éviteraient le saut.

### 12. Fiche appareil : huit onglets
Résumé, diagnostic, technique, effacement, interventions, vente, économie… Sur téléphone, ils défilent hors de l'écran. L'onglet utile dépend du statut de l'appareil : l'ouvrir directement sur celui-là.

## Ce qui est déjà bien fait
- Le brouillon de nouvelle collecte survit au rechargement.
- Les suppressions lourdes (collecte, fiche) expliquent leurs conséquences avant d'agir.
- Menu mobile, Échap pour fermer, champs numériques adaptés au clavier du téléphone.
- Les filtres sont dans l'adresse : on peut partager ou recharger une vue filtrée.

## Ordre proposé
1. Points 1 à 4 (une journée environ) : plus rien ne se perd, plus rien ne ment.
2. Points 5, 8, 10 (rapides, gain quotidien).
3. Points 6, 7, 9 (refonte légère de l'Atelier).
4. Points 11, 12 si le temps le permet.
