// Schéma de la base de données du back-office — Étape 1 (socle) de
// docs/architecture-technique-backoffice.md.
//
// Base physiquement distincte de celle de Ressources 360, même fournisseur
// (Neon) ou non : voir §30 du cahier des charges et §5.2 de l'audit.
//
// Les tables user / session / account / verification suivent le schéma
// attendu par better-auth (vérifié contre node_modules/@better-auth/core/src/db/schema/*.ts
// le 19/09/2026, version better-auth 1.7.5) : les clés JS doivent
// correspondre exactement aux noms de champs internes de la bibliothèque
// (userId, expiresAt, emailVerified…), les noms de colonnes SQL peuvent en
// revanche suivre la convention snake_case du reste du projet. À régénérer
// avec `npx @better-auth/cli generate` dès qu'une connexion à une vraie base
// est disponible (Étape 0), pour confirmer qu'aucun champ n'a été oublié.

import {
  pgTable,
  text,
  boolean,
  timestamp,
  integer,
  serial,
  jsonb,
  unique,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

// ── Authentification (better-auth) ──────────────────────────────────────

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  // Champs additionnels propres au projet — §21 du cahier des charges.
  role: text('role').notNull().default('lecture_seule'),

  // Un compte se désactive, il ne se supprime pas.
  //
  // Ce n'est pas une préférence : la clé étrangère de `versions` interdit de
  // supprimer quelqu'un ayant modifié du contenu (constaté le 20/09/2026), et
  // c'est le bon comportement — un historique sans auteur ne vaut plus grand
  // chose. Désactiver retire l'accès sans effacer ce que la personne a fait.
  actif: boolean('actif').notNull().default(true),
  desactiveLe: timestamp('desactive_le'),

  // Vrai entre la création du compte et le choix du mot de passe par la
  // personne elle-même. Sert à deux choses : rédiger un email d'invitation
  // plutôt qu'un email de réinitialisation — ce ne sont pas les mêmes mots —
  // et montrer dans la liste qui n'est pas encore entré.
  doitDefinirMotDePasse: boolean('doit_definir_mot_de_passe').notNull().default(false),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  providerId: text('provider_id').notNull(),
  accountId: text('account_id').notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  // Uniquement rempli pour le fournisseur email + mot de passe — hachage
  // géré entièrement par better-auth (§1 de l'architecture).
  password: text('password'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

// `createdAt`/`updatedAt` sont `notNull` ici comme dans les trois tables
// précédentes : better-auth 1.7.5 les déclare requis (vérifié le 20/09/2026
// en interrogeant `getAuthTables(auth.options)` sur la version réellement
// installée). La reconstitution manuelle les avait laissés nullables — sans
// conséquence tant qu'aucun flux de vérification d'email ou de
// réinitialisation de mot de passe n'utilise cette table, mais à corriger
// avant l'écran de changement de mot de passe prévu à l'Étape 2.
export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

// ── Permissions par rubrique — module Demandes (§5 de l'architecture) ────
//
// Une exception individuelle (utilisateur_id renseigné) prime sur la règle
// de rôle correspondante. Super administrateur et Coordination ont un
// plancher garanti par le code (lib/permissions.js), pas par cette table :
// ils gardent toujours accès à tout, même si cette table est mal configurée.
//
// Les deux index uniques ne sont pas décoratifs : sans eux, rien n'empêche
// deux lignes contradictoires pour le même rôle et la même rubrique, et
// c'est alors l'ordre de lecture qui décide qui a le droit de répondre —
// autrement dit le hasard. Constaté le 21/09/2026 en testant le module
// Demandes, où une seconde ligne insérée sans le savoir prenait le pas sur
// la première une fois sur deux.

export const rubriquePermission = pgTable(
  'rubrique_permissions',
  {
    id: serial('id').primaryKey(),
    role: text('role'),
    utilisateurId: text('utilisateur_id').references(() => user.id, {
      onDelete: 'cascade',
    }),
    rubriqueCle: text('rubrique_cle').notNull(),
    peutConsulter: boolean('peut_consulter').notNull().default(false),
    peutRepondre: boolean('peut_repondre').notNull().default(false),
  },
  (t) => ({
    // Deux index partiels plutôt qu'un seul sur les trois colonnes : en SQL
    // deux NULL ne sont pas égaux, si bien qu'un index ordinaire laisserait
    // passer autant de doublons de règles de rôle qu'on voudrait.
    uniqueParRole: uniqueIndex('rubrique_permissions_role_rubrique')
      .on(t.role, t.rubriqueCle)
      .where(sql`${t.utilisateurId} is null`),
    uniqueParUtilisateur: uniqueIndex('rubrique_permissions_utilisateur_rubrique')
      .on(t.utilisateurId, t.rubriqueCle)
      .where(sql`${t.utilisateurId} is not null`),
  })
)

// ── Médiathèque (§4 de l'architecture, §14 du cahier) ────────────────────
//
// Ne décrit que les médias PUBLICS (fichiers commités dans le dépôt Git).
// Les pièces jointes confidentielles des demandes ont leur propre table,
// ajoutée à l'Étape 3 (module Demandes) — jamais celle-ci (§14.2, §7 de
// l'architecture : contenu binaire hors base, dans Vercel Blob).

export const media = pgTable('medias', {
  id: serial('id').primaryKey(),
  // Chemin public servi par le site, ex. /medias/actualites/xyz.webp —
  // le chemin GitHub réel (public/medias/…) s'en déduit, jamais l'inverse.
  chemin: text('chemin').notNull().unique(),
  titre: text('titre'),
  alt: text('alt'),
  credit: text('credit'),
  description: text('description'),

  // Point focal (§14), en pourcentages de 0 à 100 depuis le coin haut-gauche :
  // le point à garder visible quand l'image est recadrée. Stocké ici plutôt
  // que sur chaque contenu, parce qu'il dépend de la photo — le visage est au
  // même endroit quel que soit l'article qui l'utilise.
  pointFocal: jsonb('point_focal'),

  categorie: text('categorie').notNull(),

  // Média présent dans le dépôt AVANT la médiathèque, repris par
  // scripts/importer-medias-existants.mjs.
  //
  // Ces fichiers sont référencés dans du code autant qu'en base :
  // src/data/lotsTombola.js, les pages Ateliers, les composants. La
  // recherche d'usages ne regarde que la base — elle ne verrait donc rien,
  // et conclurait à tort qu'un logo de la tombola est libre. D'où ce
  // marqueur, qui interdit la suppression depuis l'interface plutôt que de
  // laisser casser une page sur la foi d'une vérification aveugle.
  //
  // À lever fichier par fichier, quand la page qui l'utilise aura été
  // branchée sur le back-office.
  protege: boolean('protege').notNull().default(false),

  utilisateurId: text('utilisateur_id').references(() => user.id),
  // SHA du blob GitHub au dernier écrit — sert à détecter les conflits
  // d'écriture (409) et à retenter avec le SHA à jour (§4, §14.1).
  shaGithub: text('sha_github'),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
})

// ── Campagnes et bandeaux temporaires (§19 du cahier) ────────────────────
//
// « Publier une information temporaire sans intervention dans le code » :
// c'est la raison d'être du module. Aujourd'hui, retirer le carrousel de
// l'accueil après le 3 octobre demande de modifier `BandeauTempsForts.jsx`.
//
// DEUX AXES, comme pour les événements et les points de collecte, et pour la
// même raison : `actif` est l'interrupteur humain, les dates sont la fenêtre
// automatique. Une campagne s'affiche quand les deux sont vrais. Les
// confondre obligerait à retenir une date de fin pour masquer une campagne
// en urgence, ou à la retaper pour la remettre.

export const campagne = pgTable('campagnes', {
  id: serial('id').primaryKey(),

  // Jamais affiché : sert à la retrouver dans la liste. Le §19 le nomme
  // explicitement « titre interne ».
  titreInterne: text('titre_interne').notNull(),

  message: text('message').notNull(),
  lien: text('lien'),
  texteBouton: text('texte_bouton'),

  // information | evenement | alerte | collecte | appel_benevoles | soutien
  type: text('type').notNull().default('information'),

  // bandeau_global | accueil | page_specifique
  emplacement: text('emplacement').notNull().default('bandeau_global'),
  // Renseigné uniquement pour `page_specifique` : le chemin de la page.
  pageCible: text('page_cible'),

  debutLe: timestamp('debut_le'),
  finLe: timestamp('fin_le'),
  actif: boolean('actif').notNull().default(false),

  // Deux campagnes visibles au même endroit se départagent par là, du plus
  // petit au plus grand. Sans cet ordre, c'est la date d'insertion qui
  // déciderait — donc rien de maîtrisable.
  ordre: integer('ordre').notNull().default(0),

  auteurId: text('auteur_id').references(() => user.id),
  modifieParId: text('modifie_par_id').references(() => user.id),
  version: integer('version').notNull().default(1),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
  majLe: timestamp('maj_le').notNull().defaultNow(),
})

// ── Paramètres généraux (§17 du cahier) ───────────────────────────────────
// Singleton : une seule ligne, id fixé à 1.

export const parametresSite = pgTable('parametres_site', {
  id: integer('id').primaryKey(),
  nomAssociation: text('nom_association'),
  logo: text('logo'),
  favicon: text('favicon'),
  adresse: text('adresse'),
  telephone: text('telephone'),
  emailGeneral: text('email_general'),
  emailPresse: text('email_presse'),
  siret: text('siret'),
  facebook: text('facebook'),
  instagram: text('instagram'),
  linkedin: text('linkedin'),
  lienDon: text('lien_don'),
  lienNewsletter: text('lien_newsletter'),
  majLe: timestamp('maj_le').defaultNow(),
})

// ── Déploiement (§2 de l'architecture) ────────────────────────────────────
//
// `etatDeploiement` est un singleton (id fixé à 1) : c'est la machine à
// états qui remplace le minuteur applicatif non fiable en serverless — voir
// lib/deploiement.js. `deploiement` journalise chaque déclenchement réel
// pour l'affichage du statut dans l'interface (§2 : jamais présenter un
// contenu comme « publié » avant que ce statut ne soit `pret`).

export const etatDeploiement = pgTable('etat_deploiement', {
  id: integer('id').primaryKey(),
  statut: text('statut').notNull().default('repos'), // repos | en_attente | en_cours
  redemande: boolean('redemande').notNull().default(false),
  vercelDeploymentId: text('vercel_deployment_id'),
  declencheLe: timestamp('declenche_le'),
  majLe: timestamp('maj_le').defaultNow(),
})

export const deploiement = pgTable('deploiements', {
  id: serial('id').primaryKey(),
  vercelDeploymentId: text('vercel_deployment_id'),
  statut: text('statut').notNull(), // en_cours | pret | echec
  contenusInclus: jsonb('contenus_inclus').default([]),
  declencheLe: timestamp('declenche_le').notNull().defaultNow(),
  resoluLe: timestamp('resolu_le'),
  erreur: text('erreur'),
})

// ── Actualités (§9 du cahier des charges) ────────────────────────────────
//
// Le schéma accueille sans perte les 11 articles existants de
// `src/data/articles.js` (migration prévue à l'Étape 4, jamais avant) :
// leurs blocs de contenu (`paragraph`, `heading`, `link`, `video`, `audio`)
// et les réglages de cadrage de l'image principale ont chacun leur place.
//
// `contenu` est un tableau de blocs en JSON plutôt que du HTML libre :
// c'est ce qui permet au site public de garder la maîtrise des styles
// (§8.3 : « l'utilisateur admin choisit le contenu, pas la charte »).
//
// `version` porte le verrou optimiste du §2 de l'architecture : un
// enregistrement envoie la version chargée au départ, et l'écriture est
// refusée si elle ne correspond plus — plutôt que d'écraser en silence le
// travail d'un collègue.

export const actualite = pgTable('actualites', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titre: text('titre').notNull(),
  resume: text('resume'),
  contenu: jsonb('contenu').notNull().default([]),

  // Image principale et son cadrage — champs repris de l'existant.
  image: text('image'),
  imageAlt: text('image_alt'),
  imageCredit: text('image_credit'),
  imageLargeur: integer('image_largeur'),
  imageHauteur: integer('image_hauteur'),
  imageCadrage: text('image_cadrage'),
  imagePosition: text('image_position'),
  galerie: jsonb('galerie').default([]),

  categorie: text('categorie'),
  tags: jsonb('tags').default([]),
  lienExterne: text('lien_externe'),

  // §22 : brouillon | a_valider | programme | publie | archive
  statut: text('statut').notNull().default('brouillon'),
  datePublication: timestamp('date_publication'),
  dateDepublication: timestamp('date_depublication'),

  miseEnAvant: boolean('mise_en_avant').notNull().default(false),
  surAccueil: boolean('sur_accueil').notNull().default(false),

  // Calculé côté serveur à partir du contenu (§9) : jamais saisi à la main,
  // donc jamais faux ni oublié.
  tempsLectureMinutes: integer('temps_lecture_minutes'),

  seo: jsonb('seo').default({}),

  auteurId: text('auteur_id').references(() => user.id),
  modifieParId: text('modifie_par_id').references(() => user.id),
  version: integer('version').notNull().default(1),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
  majLe: timestamp('maj_le').notNull().defaultNow(),
})

// ── Historique des versions (§23 du cahier des charges) ──────────────────
//
// Table transverse : une seule pour tous les types de contenu, plutôt
// qu'une table d'historique par module. `contenuPrecedent` conserve l'état
// AVANT la modification, ce qui permet de restaurer une version antérieure
// sans reconstituer quoi que ce soit.

export const versionContenu = pgTable('versions', {
  id: serial('id').primaryKey(),
  entiteType: text('entite_type').notNull(), // actualite | page | evenement…
  entiteId: integer('entite_id').notNull(),
  utilisateurId: text('utilisateur_id').references(() => user.id),
  typeModification: text('type_modification').notNull(), // creation | modification | changement_statut
  contenuPrecedent: jsonb('contenu_precedent'),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
})

// ── Événements (§10 du cahier des charges) ───────────────────────────────
//
// Le §10 énumère comme « statuts » : brouillon, annoncé, en cours, terminé,
// annulé, archivé. Ces valeurs mêlent deux choses distinctes, et les garder
// dans un seul champ rendrait certains cas impossibles à représenter — un
// brouillon d'événement déjà passé, par exemple.
//
// Séparation retenue :
//   - `statut` : l'état de PUBLICATION, commun à tous les modules (§22).
//     C'est lui qui décide de la visibilité sur le site.
//   - `annule` : le seul état de cycle de vie qui relève d'une décision
//     humaine, et qui doit rester visible même une fois l'événement passé.
//   - « à venir / en cours / terminé » ne sont PAS stockés : ils se
//     déduisent des dates à l'affichage. C'est ce qui réalise
//     l'automatisation demandée au §10 (« un événement terminé ne figure
//     plus dans les à venir ») sans que personne ait à y penser, et sans
//     risque qu'un statut oublié contredise le calendrier.

export const evenement = pgTable('evenements', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titre: text('titre').notNull(),
  descriptionCourte: text('description_courte'),
  descriptionComplete: jsonb('description_complete').default([]),
  programme: jsonb('programme').default([]),

  image: text('image'),
  imageAlt: text('image_alt'),
  imageCredit: text('image_credit'),

  debutLe: timestamp('debut_le'),
  finLe: timestamp('fin_le'),
  journeeEntiere: boolean('journee_entiere').notNull().default(false),

  lieu: text('lieu'),
  adresse: text('adresse'),
  codePostal: text('code_postal'),
  commune: text('commune'),
  lienCarte: text('lien_carte'),

  urlInscription: text('url_inscription'),
  appelAction: text('appel_action'),
  partenaires: jsonb('partenaires').default([]),
  documents: jsonb('documents').default([]),

  // Décision humaine, distincte du fait que l'événement soit passé : un
  // événement annulé doit le rester visiblement, même après sa date.
  annule: boolean('annule').notNull().default(false),
  motifAnnulation: text('motif_annulation'),

  statut: text('statut').notNull().default('brouillon'),
  datePublication: timestamp('date_publication'),
  miseEnAvant: boolean('mise_en_avant').notNull().default(false),
  surAccueil: boolean('sur_accueil').notNull().default(false),
  seo: jsonb('seo').default({}),

  auteurId: text('auteur_id').references(() => user.id),
  modifieParId: text('modifie_par_id').references(() => user.id),
  version: integer('version').notNull().default(1),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
  majLe: timestamp('maj_le').notNull().defaultNow(),
})

// ── Organisations : partenaires et mécènes (§12 du cahier) ───────────────
//
// Collection unique plutôt qu'une table par type, comme le demande le §12 :
// « cela évite de dupliquer les fiches ». Une même commune peut être à la
// fois partenaire et hôte d'un point de collecte.
//
// Deux informations sont ici volontairement séparées :
//   - `statut` : l'état de PUBLICATION de la fiche (§22). C'est lui qui
//     décide de la visibilité sur le site — pas un second interrupteur
//     « visible oui/non », qui créerait deux réglages contradictoires pour
//     une même question.
//   - `statutPartenariat` : le suivi INTERNE de la relation (prospect,
//     échange en cours, convention signée…). Le §12 précise qu'il « ne doit
//     pas nécessairement être visible publiquement » : il ne l'est jamais,
//     et n'est renvoyé qu'aux comptes connectés.

export const organisation = pgTable('organisations', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nom: text('nom').notNull(),
  type: text('type'),
  descriptionCourte: text('description_courte'),
  siteInternet: text('site_internet'),
  commune: text('commune'),
  emailPublic: text('email_public'),
  telephonePublic: text('telephone_public'),

  logo: text('logo'),
  logoAlt: text('logo_alt'),

  // Deux informations distinctes, et non deux façons de dire la même chose.
  //
  // `statutPartenariat` suit la relation pour l'équipe : prospect, échange en
  // cours, convention signée… Il ne sort jamais du back-office.
  //
  // `libellePublic` est ce que le site affiche à côté du partenaire :
  // « Réseau professionnel rejoint », « Partenariat convenu », « Échange en
  // cours ». Texte libre, parce que la nuance qu'il porte est institutionnelle
  // avant d'être technique : présenter une collectivité comme partenaire
  // établi alors qu'aucune convention n'existe l'engage à tort. Dériver ce
  // libellé du statut interne obligerait à choisir entre huit formulations
  // figées — et à dire publiquement « prospect » d'une mairie.
  //
  // L'Étape 2 avait lu le §12 (« les statuts internes ne doivent pas
  // nécessairement être visibles publiquement ») comme une interdiction de
  // publier quoi que ce soit ; c'est une permission. Écart constaté le
  // 21/09/2026 en confrontant le schéma aux données réelles du site.
  statutPartenariat: text('statut_partenariat').default('prospect'),
  libellePublic: text('libelle_public'),
  notesInternes: text('notes_internes'),
  debutLe: timestamp('debut_le'),
  finLe: timestamp('fin_le'),

  categorieAffichage: text('categorie_affichage'),
  ordre: integer('ordre').default(0),
  surAccueil: boolean('sur_accueil').notNull().default(false),

  statut: text('statut').notNull().default('brouillon'),
  datePublication: timestamp('date_publication'),
  seo: jsonb('seo').default({}),

  auteurId: text('auteur_id').references(() => user.id),
  modifieParId: text('modifie_par_id').references(() => user.id),
  version: integer('version').notNull().default(1),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
  majLe: timestamp('maj_le').notNull().defaultNow(),
})

// ── Points de collecte publics (§13 du cahier) ───────────────────────────
//
// Attention (§13) : il s'agit des lieux de dépôt ouverts au public, pas de
// la traçabilité des collectes, qui reste dans Ressources 360.
//
// Le §13 exige qu'« une information modifiée ici soit répercutée partout où
// le point apparaît ». C'est la raison d'être de cette table : une seule
// ligne fait foi, et chaque page du site la relira au moment du build. Il
// n'y a donc jamais deux endroits à corriger pour un horaire.
//
// Comme pour les événements, les états « prévu / actif / terminé » se
// déduisent des dates et ne sont pas stockés. Seule la fermeture
// temporaire, qui est une décision humaine, a son propre champ.

export const pointCollecte = pgTable('points_collecte', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nom: text('nom').notNull(),

  // Le logo et la commune peuvent être hérités de l'organisation (§13).
  organisationId: integer('organisation_id').references(() => organisation.id),

  adresse: text('adresse'),
  complementAdresse: text('complement_adresse'),
  codePostal: text('code_postal'),
  commune: text('commune'),
  latitude: text('latitude'),
  longitude: text('longitude'),

  horaires: jsonb('horaires').default([]),
  consignes: text('consignes'),
  informationsTemporaires: text('informations_temporaires'),
  // Réserve affichée en pastille (« En cours de formalisation ») : tant
  // qu'elle est là, le point n'accueille pas de dépôt libre.
  mention: text('mention'),

  type: text('type'),
  campagne: text('campagne'),
  debutLe: timestamp('debut_le'),
  finLe: timestamp('fin_le'),

  fermeTemporairement: boolean('ferme_temporairement').notNull().default(false),
  motifFermeture: text('motif_fermeture'),

  visibleCarte: boolean('visible_carte').notNull().default(true),
  visibleListe: boolean('visible_liste').notNull().default(true),
  ordre: integer('ordre').default(0),

  statut: text('statut').notNull().default('brouillon'),
  datePublication: timestamp('date_publication'),
  seo: jsonb('seo').default({}),

  auteurId: text('auteur_id').references(() => user.id),
  modifieParId: text('modifie_par_id').references(() => user.id),
  version: integer('version').notNull().default(1),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
  majLe: timestamp('maj_le').notNull().defaultNow(),
})

// ── Catégories d'ateliers (§11 du cahier des charges) ────────────────────
//
// Le §11 l'exige explicitement : « les catégories doivent être
// administrables et non codées en dur ». C'est la seule liste du projet
// dans ce cas — celles des actualités, des organisations ou des points de
// collecte restent fixées dans le code, le cahier ne demandant rien de tel.
//
// `cle` est l'identifiant stable utilisé par le site public ; `libelle` est
// ce que lit l'équipe. Renommer un libellé ne casse donc aucun lien.

export const categorieAtelier = pgTable('categories_ateliers', {
  id: serial('id').primaryKey(),
  cle: text('cle').notNull().unique(),
  libelle: text('libelle').notNull(),
  ordre: integer('ordre').notNull().default(0),
  actif: boolean('actif').notNull().default(true),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
})

// ── Ateliers (§11 du cahier des charges) ─────────────────────────────────
//
// `disponible` est distinct du statut de publication, pour la même raison
// que partout ailleurs : une fiche d'atelier peut rester consultable sur le
// site tout en indiquant que l'atelier n'est pas proposé en ce moment.
// Les confondre obligerait à dépublier la fiche pour signaler une
// indisponibilité, donc à la faire disparaître au lieu de l'expliquer.

export const atelier = pgTable('ateliers', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nom: text('nom').notNull(),
  theme: text('theme'),
  publicCible: text('public_cible'),

  image: text('image'),
  imageAlt: text('image_alt'),
  imageCredit: text('image_credit'),

  description: jsonb('description').default([]),
  objectifs: jsonb('objectifs').default([]),
  programme: jsonb('programme').default([]),

  duree: text('duree'),
  capacite: integer('capacite'),
  lieuPossible: text('lieu_possible'),
  materielNecessaire: text('materiel_necessaire'),
  modalites: text('modalites'),

  // §11 : « tarif ou mention sur devis ». Deux champs plutôt qu'un texte
  // libre, pour que le site sache quoi afficher sans interpréter.
  surDevis: boolean('sur_devis').notNull().default(false),
  tarif: text('tarif'),

  disponible: boolean('disponible').notNull().default(true),
  motifIndisponibilite: text('motif_indisponibilite'),

  categories: jsonb('categories').default([]),
  urlDemande: text('url_demande'),
  libelleBoutonDemande: text('libelle_bouton_demande'),

  statut: text('statut').notNull().default('brouillon'),
  datePublication: timestamp('date_publication'),
  ordre: integer('ordre').default(0),
  seo: jsonb('seo').default({}),

  auteurId: text('auteur_id').references(() => user.id),
  modifieParId: text('modifie_par_id').references(() => user.id),
  version: integer('version').notNull().default(1),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
  majLe: timestamp('maj_le').notNull().defaultNow(),
})

// ── Pages institutionnelles (§8 du cahier des charges) ───────────────────
//
// `titreInterne` et `titrePublic` sont distincts (§8.2) : l'équipe a besoin
// de retrouver « Page d'accueil du silo végétal » dans une liste, alors que
// le visiteur lit « La recyclerie végétale ».
//
// `protegee` ne peut qu'AJOUTER une protection. Les pages juridiques listées
// dans lib/pages.js le sont par leur slug, dans le code : une protection
// désactivable depuis l'interface n'en serait pas une (§8.4).

export const page = pgTable('pages', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titreInterne: text('titre_interne').notNull(),
  titrePublic: text('titre_public'),
  extrait: text('extrait'),
  contenu: jsonb('contenu').notNull().default([]),

  image: text('image'),
  imageAlt: text('image_alt'),
  imageCredit: text('image_credit'),

  // Marquage manuel : protège une page de plus, n'en déprotège aucune.
  protegee: boolean('protegee').notNull().default(false),

  statut: text('statut').notNull().default('brouillon'),
  datePublication: timestamp('date_publication'),
  ordre: integer('ordre').default(0),
  seo: jsonb('seo').default({}),

  auteurId: text('auteur_id').references(() => user.id),
  modifieParId: text('modifie_par_id').references(() => user.id),
  version: integer('version').notNull().default(1),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
  majLe: timestamp('maj_le').notNull().defaultNow(),
})

// ── Demandes (§15 du cahier, §5 de l'architecture) ───────────────────────
//
// Le module ne remplace rien de l'existant : chaque envoi de formulaire
// continue de déclencher l'email de notification et la mise à jour du
// contact Brevo. L'écriture d'une ligne ici est une troisième conséquence,
// pas un remplacement des deux premières.
//
// `donnees` conserve le formulaire d'origine tel quel. Les champs varient
// d'un formulaire à l'autre et le §15 interdit explicitement d'en faire un
// éditeur de formulaires : figer ces champs en colonnes obligerait à migrer
// la base au moindre ajout de champ sur le site.

export const demande = pgTable('demandes', {
  id: serial('id').primaryKey(),
  // Type de formulaire d'origine (donMateriel, contact, rejoindre…).
  typeFormulaire: text('type_formulaire').notNull(),
  // Rubrique déduite du type et, pour les formulaires à menu, du choix du
  // visiteur — le même qui décide déjà de la liste Brevo (§5).
  rubrique: text('rubrique').notNull(),

  // Champs extraits pour la recherche et l'affichage en liste. Ils restent
  // présents dans `donnees`, dont ils ne sont qu'une copie commode.
  nom: text('nom'),
  email: text('email'),
  telephone: text('telephone'),
  commune: text('commune'),
  message: text('message'),

  donnees: jsonb('donnees').notNull().default({}),

  // §15 : nouveau | a_traiter | en_cours | en_attente | traite | cloture | spam
  statut: text('statut').notNull().default('nouveau'),
  assigneAId: text('assigne_a_id').references(() => user.id),

  // Traces techniques utiles à l'anti-spam, jamais affichées dans la fiche.
  // Empreinte de l'adresse IP, et non l'adresse elle-même : elle ne sert
  // qu'à reconnaître un même expéditeur d'un envoi à l'autre (§16). Une
  // empreinte suffit pour cela, et conserver l'adresse en clair serait
  // garder une donnée personnelle dont on n'a aucun usage.
  empreinteIp: text('empreinte_ip'),
  scoreSpam: integer('score_spam'),

  creeLe: timestamp('cree_le').notNull().defaultNow(),
  majLe: timestamp('maj_le').notNull().defaultNow(),
})

export const demandeNote = pgTable('demande_notes', {
  id: serial('id').primaryKey(),
  demandeId: integer('demande_id')
    .notNull()
    .references(() => demande.id, { onDelete: 'cascade' }),
  auteurId: text('auteur_id').references(() => user.id),
  contenu: text('contenu').notNull(),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
})

// Suivi des envois — §5 de l'architecture, révisé.
//
// Quatre statuts et non trois : `incertain` existe parce que Brevo peut
// accepter un message sans que la réponse nous parvienne (coupure réseau,
// instance interrompue). Plutôt que de deviner — et risquer un vrai double
// envoi en relançant — l'incertitude est rendue visible et l'équipe
// tranche.

export const demandeEmail = pgTable('demande_emails', {
  id: serial('id').primaryKey(),
  demandeId: integer('demande_id')
    .notNull()
    .references(() => demande.id, { onDelete: 'cascade' }),
  auteurId: text('auteur_id').references(() => user.id),
  destinataire: text('destinataire').notNull(),
  sujet: text('sujet').notNull(),
  corps: text('corps').notNull(),
  // en_cours | envoye | echec | incertain
  statutEnvoi: text('statut_envoi').notNull().default('en_cours'),
  brevoMessageId: text('brevo_message_id'),
  erreur: text('erreur'),
  tentativeLe: timestamp('tentative_le').notNull().defaultNow(),
  confirmeLe: timestamp('confirme_le'),
})

// Verrou de rédaction — §15 : « deux utilisateurs ne doivent pas pouvoir
// répondre simultanément à la même demande sans le savoir ».
//
// Verrou actif et non simplement optimiste : contrairement à un contenu,
// un double envoi d'email ne se rattrape pas. Il expire de lui-même pour ne
// jamais bloquer définitivement une fiche sur un onglet resté ouvert.

export const demandeVerrou = pgTable('demande_verrous', {
  demandeId: integer('demande_id')
    .primaryKey()
    .references(() => demande.id, { onDelete: 'cascade' }),
  verrouilleParId: text('verrouille_par_id').references(() => user.id),
  verrouilleLe: timestamp('verrouille_le').notNull().defaultNow(),
  expireLe: timestamp('expire_le').notNull(),
})

// ── Textes modifiés en mode édition ──────────────────────────────────────
//
// Uniquement les remplacements : le texte d'origine reste dans les pages (voir
// lib/textes.js). Supprimer une ligne rétablit donc l'original.

export const texteSite = pgTable(
  'textes_site',
  {
    id: serial('id').primaryKey(),
    portee: text('portee').notNull(), // adresse de la page, ou '*' partout
    original: text('original').notNull(),
    valeur: text('valeur').notNull(),
    modifieParId: text('modifie_par_id').references(() => user.id),
    majLe: timestamp('maj_le').notNull().defaultNow(),
  },
  (t) => [unique('textes_site_portee_original').on(t.portee, t.original)]
)

// ── Avis (acheteurs, bénéficiaires, donateurs, participants) ─────────────
//
// Table à part, et non une rubrique de `demandes` : un avis se publie, une
// demande se traite. Le texte d'un avis ne se modifie jamais, ni par l'écran
// ni par l'API : le corriger reviendrait à faire dire autre chose à quelqu'un.

export const avis = pgTable('avis', {
  id: serial('id').primaryKey(),
  // acheteur | beneficiaire | donateur | atelier | autre
  profil: text('profil').notNull(),
  note: integer('note').notNull(),
  message: text('message').notNull(),
  // Mois de l'achat, du don ou de l'atelier (AAAA-MM) : l'article D. 111-17
  // du Code de la consommation demande de l'afficher avec l'avis.
  moisExperience: text('mois_experience'),

  prenom: text('prenom'),
  commune: text('commune'),
  // Jamais publiés : ils servent à retrouver l'appareil et à répondre.
  email: text('email'),
  reference: text('reference'),

  // Accord de l'auteur pour la publication. Sans lui, l'avis reste interne.
  publiable: boolean('publiable').notNull().default(false),

  // a_lire | publie | refuse | lu | spam
  statut: text('statut').notNull().default('a_lire'),
  motifRefus: text('motif_refus'),
  reponse: text('reponse'),
  publieLe: timestamp('publie_le'),
  traiteParId: text('traite_par_id').references(() => user.id),

  empreinteIp: text('empreinte_ip'),
  scoreSpam: integer('score_spam'),
  creeLe: timestamp('cree_le').notNull().defaultNow(),
  majLe: timestamp('maj_le').notNull().defaultNow(),
})
