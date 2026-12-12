/**
 * Exporte le contenu publié du back-office vers le site — Phase 3 du §36.
 *
 * Le site est prérendu : il n'interroge aucune base à l'exécution. Le contenu
 * doit donc être figé au moment du build, exactement comme le catalogue de la
 * boutique l'est déjà par `scripts/vitrine.mjs`. Ce script suit le même
 * principe, et pour les mêmes raisons.
 *
 * DEUX RÈGLES, héritées de vitrine.mjs :
 *
 *   1. Une base injoignable ne fait jamais échouer un build. Le fichier
 *      précédent est conservé et le site se reconstruit avec le contenu de la
 *      veille. Une panne de base ne doit pas pouvoir mettre le site hors
 *      ligne.
 *
 *   2. Un contenu vide n'écrase jamais un contenu existant. Une base joignable
 *      mais vide — mauvaise branche, migration en cours — produirait sinon un
 *      site sans aucun article, et le mal serait fait au déploiement suivant.
 *
 * Le fichier produit est committé : c'est lui qui sert de repli, et il permet
 * de construire le site sans accès à la base.
 *
 * Usage : node scripts/contenus.mjs   (appelé par `npm run build`)
 */

import fs from 'node:fs'
import path from 'node:path'
import url from 'node:url'

const __dirname = path.dirname(url.fileURLToPath(import.meta.url))
const RACINE = path.join(__dirname, '..')
const CIBLE = path.join(RACINE, 'src', 'data', 'cms.json')

// Le fichier .env.local n'existe pas sur Vercel, où les variables sont
// fournies par la plateforme. Il est lu ici pour que `npm run build` marche
// à l'identique en local.
const fichierEnv = path.join(RACINE, '.env.local')
if (fs.existsSync(fichierEnv)) {
  // Découpage sur /\r?\n/ et non sur '\n' : en CRLF le \r resterait en fin de
  // ligne, et `.` ne matche pas \r en JavaScript — la ligne ne correspondrait
  // alors jamais, sans le moindre message. Constaté le 21/09/2026.
  for (const ligne of fs.readFileSync(fichierEnv, 'utf-8').split(/\r?\n/)) {
    const m = ligne.match(/^([A-Z0-9_]+)=(.*)$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim()
  }
}

function conserverExistant(raison) {
  console.warn(`[contenus] ${raison}`)
  if (fs.existsSync(CIBLE)) {
    console.warn('[contenus] Le build continue avec le contenu précédent.')
  } else {
    console.warn('[contenus] Aucun contenu précédent : écriture d\'un fichier vide.')
    // Même forme que le fichier nominal, les deux blocs de partenaires
    // compris : un repli d'une autre forme ferait échouer les pages au moment
    // précis où l'on cherche à les protéger.
    fs.writeFileSync(
      CIBLE,
      JSON.stringify(
        { maj: null, actualites: [], campagnes: [], organisations: { confirmes: [], cooperations: [] }, pointsCollecte: [], pages: [], avis: [], textes: {} },
        null,
        2
      ) + '\n'
    )
  }
  process.exit(0)
}

if (!process.env.DATABASE_URL) {
  conserverExistant('DATABASE_URL absente.')
}

const { db } = await import('../lib/db.js')
const { actualite, campagne, organisation, page, pointCollecte } = await import('../db/schema.js')
const { regrouperHoraires } = await import('../lib/points-collecte.js')
const { STATUTS_EN_LIGNE } = await import('../lib/contenus.js')
const { versArticlePublic } = await import('../lib/actualites.js')
const { eq, inArray, asc, desc } = await import('drizzle-orm')

// Le site présente les partenaires en deux blocs : ce qui est formalisé, et
// ce qui ne l'est pas encore. La distinction se déduit du suivi interne, si
// bien que faire passer une structure d'un bloc à l'autre revient à mettre
// son statut à jour — et non à la déplacer à la main dans un fichier.
const STATUTS_FORMALISES = ['formalisation', 'actif', 'convention_signee']

function versOrganisationPublique(o) {
  return {
    nom: o.nom,
    label: o.libellePublic ?? '',
    categorie: o.categorieAffichage ?? '',
    logo: o.logo ?? null,
    logoAlt: o.logoAlt ?? null,
    desc: o.descriptionCourte ?? '',
    lien: o.siteInternet ?? null,
  }
}

// Les points de collecte, sous la forme de `src/data/defiCollecte.js`.
// `note` réunit les consignes et l'information du moment ; le site ne
// distingue que les mairies des autres structures.
function versPointPublic(p) {
  const lat = Number(String(p.latitude ?? '').replace(',', '.'))
  const lon = Number(String(p.longitude ?? '').replace(',', '.'))
  const localise = p.latitude && p.longitude && !Number.isNaN(lat) && !Number.isNaN(lon)
  const note = [p.consignes, p.informationsTemporaires].map((t) => String(t ?? '').trim()).filter(Boolean).join(' ')
  return {
    nom: p.nom,
    ville: p.commune ?? '',
    adresse: p.adresse ?? null,
    coords: localise && p.visibleCarte ? [lat, lon] : null,
    type: p.type === 'mairie' ? 'Point communal' : 'Point partenaire',
    statut: 'confirme',
    mention: p.mention || (p.fermeTemporairement ? `Fermé temporairement : ${p.motifFermeture}` : null),
    horaires: p.mention ? null : regrouperHoraires(p.horaires),
    note: note || null,
    debutLe: p.debutLe ? new Date(p.debutLe).toISOString() : null,
    finLe: p.finLe ? new Date(p.finLe).toISOString() : null,
  }
}

// Interrogés à part : la colonne `mention` n'existe que là où la migration
// 0014 est passée. Ailleurs, la requête échoue et le site garde la liste
// écrite dans `src/data/defiCollecte.js`, sans que les actualités et les
// partenaires en pâtissent.
let pointsCollecte = []
try {
  pointsCollecte = await db.select().from(pointCollecte)
    .where(inArray(pointCollecte.statut, STATUTS_EN_LIGNE))
    .orderBy(asc(pointCollecte.ordre), asc(pointCollecte.nom))
  pointsCollecte = pointsCollecte.filter((p) => p.visibleListe)
} catch (e) {
  const bref = String(e.message || e).split(/\bparams:/)[0].split('\n')[0].slice(0, 160)
  console.warn(`[contenus] Points de collecte non exportés (${bref}).`)
}

// Pages institutionnelles (§8). Même précaution que pour les points : une
// erreur ici ne prive pas le site du reste du contenu, et les pages
// juridiques retombent sur leur version écrite dans le code.
let pages = []
try {
  pages = (await db.select().from(page)
    .where(inArray(page.statut, STATUTS_EN_LIGNE))
    .orderBy(asc(page.ordre), asc(page.slug)))
    .map((p) => ({
      slug: p.slug,
      titre: p.titrePublic || p.titreInterne,
      extrait: p.extrait ?? '',
      contenu: p.contenu ?? [],
      image: p.image ?? null,
      imageAlt: p.imageAlt ?? null,
      imageCredit: p.imageCredit ?? null,
      seo: p.seo ?? {},
    }))
} catch (e) {
  const bref = String(e.message || e).split(/\bparams:/)[0].split('\n')[0].slice(0, 160)
  console.warn(`[contenus] Pages non exportées (${bref}).`)
}

// Avis publiés, du plus récent au plus ancien. Zéro avis est un état normal
// (le dernier a pu être retiré) ; en cas d'erreur seulement, on garde ceux du
// fichier précédent.
let avisPublies = []
try {
  const { avis } = await import('../db/schema.js')
  const { versAvisPublic } = await import('../lib/avis.js')
  avisPublies = (await db.select().from(avis).where(eq(avis.statut, 'publie')).orderBy(desc(avis.publieLe)))
    .filter((a) => a.publiable)
    .map(versAvisPublic)
} catch (e) {
  const bref = String(e.message || e).split(/\bparams:/)[0].split('\n')[0].slice(0, 160)
  console.warn(`[contenus] Avis non exportés (${bref}).`)
  try { avisPublies = JSON.parse(fs.readFileSync(CIBLE, 'utf-8')).avis ?? [] } catch { /* premier export */ }
}

// Textes modifiés en mode édition. Comme pour les avis : aucun est un état
// normal, et une erreur conserve ceux du fichier précédent.
let textes = {}
try {
  const { texteSite } = await import('../db/schema.js')
  const { cleTexte } = await import('../lib/textes.js')
  const lignes = await db.select().from(texteSite).orderBy(asc(texteSite.portee), asc(texteSite.original))
  textes = Object.fromEntries(lignes.map((t) => [cleTexte(t.portee, t.original), t.valeur]))
} catch (e) {
  const bref = String(e.message || e).split(/\bparams:/)[0].split('\n')[0].slice(0, 160)
  console.warn(`[contenus] Textes modifiés non exportés (${bref}).`)
  try { textes = JSON.parse(fs.readFileSync(CIBLE, 'utf-8')).textes ?? {} } catch { /* premier export */ }
}

let actualites = []
let organisations = []
let campagnes = []

try {
  const [lignesA, lignesO, lignesC] = await Promise.all([
    db.select().from(actualite)
      .where(inArray(actualite.statut, STATUTS_EN_LIGNE))
      .orderBy(desc(actualite.datePublication)),
    db.select().from(organisation)
      .where(inArray(organisation.statut, STATUTS_EN_LIGNE))
      .orderBy(asc(organisation.ordre), asc(organisation.nom)),
    // Les campagnes ACTIVES sont exportées, y compris celles dont la fenêtre
    // n'est pas encore ouverte ou déjà refermée : c'est la page qui tranche
    // à l'affichage, d'après l'heure du visiteur. Attendre un déploiement
    // pour qu'un bandeau apparaisse ou disparaisse le rendrait faux pendant
    // des heures — la tâche planifiée ne passe qu'une fois par jour (§3).
    db.select({
      id: campagne.id, message: campagne.message, lien: campagne.lien,
      texteBouton: campagne.texteBouton, type: campagne.type,
      emplacement: campagne.emplacement, pageCible: campagne.pageCible,
      debutLe: campagne.debutLe, finLe: campagne.finLe, ordre: campagne.ordre,
      // `actif` est transmis alors que le filtre ci-dessous le garantit déjà
      // vrai : `estVisible` le lit, et une campagne exportée sans ce champ
      // est jugée désactivée. Le sélectionner par la requête plutôt que de
      // l'écrire en dur garde une seule source de vérité — et l'oubli initial
      // rendait tous les bandeaux invisibles, sans le moindre message
      // (constaté le 21/09/2026).
      actif: campagne.actif,
    })
      .from(campagne)
      .where(eq(campagne.actif, true))
      .orderBy(asc(campagne.ordre)),
  ])
  actualites = lignesA
  organisations = lignesO
  campagnes = lignesC
} catch (e) {
  // Drizzle recopie la requête entière, et ses paramètres, dans le message.
  // Un journal de build reste lisible : la première ligne suffit à situer
  // l'erreur, et les valeurs n'y ont rien à faire (§16).
  const bref = String(e.message || e).split(/\bparams:/)[0].split('\n')[0].slice(0, 160)
  conserverExistant(`Base injoignable (${bref}).`)
}

// Les campagnes ne comptent pas dans ce contrôle : n'en avoir aucune est
// l'état normal la plupart du temps, et ne dit rien sur la santé de la base.
if (actualites.length === 0 && organisations.length === 0) {
  conserverExistant('La base ne contient aucun contenu publié.')
}

const sortie = {
  maj: new Date().toISOString(),
  actualites: actualites.map(versArticlePublic),
  campagnes: campagnes.map((c) => ({
    ...c,
    debutLe: c.debutLe ? new Date(c.debutLe).toISOString() : null,
    finLe: c.finLe ? new Date(c.finLe).toISOString() : null,
  })),
  pointsCollecte: pointsCollecte.map(versPointPublic),
  pages,
  avis: avisPublies,
  textes,
  organisations: {
    confirmes: organisations
      .filter((o) => STATUTS_FORMALISES.includes(o.statutPartenariat))
      .map(versOrganisationPublique),
    cooperations: organisations
      .filter((o) => !STATUTS_FORMALISES.includes(o.statutPartenariat))
      .map(versOrganisationPublique),
  },
}

fs.writeFileSync(CIBLE, JSON.stringify(sortie, null, 2) + '\n')
console.log(
  `[contenus] ${sortie.actualites.length} article(s), ` +
    `${sortie.organisations.confirmes.length} partenaire(s) confirmé(s), ` +
    `${sortie.organisations.cooperations.length} coopération(s) en cours, ` +
    `${sortie.campagnes.length} campagne(s) active(s), ` +
    `${sortie.pointsCollecte.length} point(s) de collecte, ${sortie.pages.length} page(s), ${sortie.avis.length} avis, ` +
    `${Object.keys(sortie.textes).length} texte(s) modifié(s).`
)
