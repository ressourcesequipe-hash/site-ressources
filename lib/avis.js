// Règles du module Avis. Sans base ni réseau : partagé entre le formulaire
// public, le serveur et le back-office, et testable sans connexion.

export const PROFILS = [
  { cle: 'acheteur', libelle: 'Acheteur', choix: "J'ai acheté un appareil" },
  { cle: 'beneficiaire', libelle: 'Bénéficiaire', choix: "J'ai reçu un appareil" },
  { cle: 'donateur', libelle: 'Donateur', choix: "J'ai donné du matériel ou des plantes" },
  { cle: 'atelier', libelle: 'Participant à un atelier', choix: "J'ai participé à un atelier" },
  { cle: 'autre', libelle: 'Visiteur', choix: 'Autre' },
]
export const LIBELLES_PROFIL = Object.fromEntries(PROFILS.map((p) => [p.cle, p.libelle]))

export const STATUTS_AVIS = [
  { cle: 'a_lire', libelle: 'À lire' },
  { cle: 'publie', libelle: 'Publiés' },
  { cle: 'lu', libelle: 'Non publiés' },
  { cle: 'refuse', libelle: 'Refusés' },
  { cle: 'spam', libelle: 'Spam' },
]

// La liste est fermée exprès : « avis négatif » n'y figure pas, et ne doit pas
// y entrer. Écarter un avis parce qu'il est défavorable est une pratique
// commerciale trompeuse. Ces motifs sont annoncés sur la page /avis/.
export const MOTIFS_REFUS = [
  'Propos injurieux ou discriminatoires',
  'Données personnelles d’un tiers',
  'Sans rapport avec Ressources',
  'Publicité ou faux avis',
]

export const MESSAGE_MIN = 10
export const MESSAGE_MAX = 1500
export const REPONSE_MAX = 1500

// Durée annoncée sur /avis/ et /confidentialite/, appliquée par la tâche
// quotidienne (api/cron/taches.js).
export const CONSERVATION_ANNEES = 3

export function limiteConservation(maintenant = new Date()) {
  const d = new Date(maintenant)
  d.setFullYear(d.getFullYear() - CONSERVATION_ANNEES)
  return d
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const MOIS = /^\d{4}-(0[1-9]|1[0-2])$/

const court = (v, max) => {
  const t = typeof v === 'string' ? v.trim().slice(0, max) : ''
  return t || null
}

/** Ne retient que les champs connus : tout le reste du corps est ignoré. */
export function validerAvis(corps = {}) {
  const erreurs = []
  const message = typeof corps.message === 'string' ? corps.message.trim() : ''
  const note = Number(corps.note)
  const email = court(corps.email, 200)

  if (!LIBELLES_PROFIL[corps.profil]) erreurs.push('Dites-nous dans quel cas vous êtes.')
  if (!Number.isInteger(note) || note < 1 || note > 5) erreurs.push('Choisissez une note de 1 à 5.')
  if (message.length < MESSAGE_MIN) erreurs.push('Ajoutez quelques mots à votre avis.')
  if (message.length > MESSAGE_MAX) erreurs.push(`Votre avis dépasse ${MESSAGE_MAX} caractères.`)
  if (email && !EMAIL.test(email)) erreurs.push("L'adresse email n'est pas valide.")

  return {
    ok: erreurs.length === 0,
    erreurs,
    valeurs: {
      profil: corps.profil,
      note,
      message,
      moisExperience: MOIS.test(corps.moisExperience || '') ? corps.moisExperience : null,
      prenom: court(corps.prenom, 60),
      commune: court(corps.commune, 80),
      email,
      reference: court(corps.reference, 30),
      publiable: corps.publiable === true,
    },
  }
}

/** Ce qui sort sur le site : ni email, ni référence, ni identifiant interne. */
export function versAvisPublic(a) {
  return {
    profil: a.profil,
    note: a.note,
    message: a.message,
    moisExperience: a.moisExperience ?? null,
    prenom: a.prenom ?? null,
    commune: a.commune ?? null,
    reponse: a.reponse ?? null,
    publieLe: a.publieLe ? new Date(a.publieLe).toISOString() : null,
  }
}

export function moyenne(liste) {
  if (!liste.length) return null
  return Math.round((liste.reduce((s, a) => s + a.note, 0) / liste.length) * 10) / 10
}

export function libelleMois(mois) {
  if (!MOIS.test(mois || '')) return ''
  const [a, m] = mois.split('-').map(Number)
  return new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(a, m - 1, 1)))
}

// ── Lien à envoyer ───────────────────────────────────────────────────────

export const URL_AVIS = 'https://www.ressourcesrecyclerie.fr/avis/'

// Fiche Google de l'association. Proposée à tout le monde après l'envoi, quelle
// que soit la note : Google interdit de ne solliciter que les avis positifs.
export const URL_AVIS_GOOGLE = 'https://g.page/r/Cdib1ZlS-YiZEBM/review'

/** Le lien peut présélectionner le cas et la référence ; jamais un nom. */
export function lienAvis({ profil, reference } = {}) {
  const p = new URLSearchParams()
  if (LIBELLES_PROFIL[profil]) p.set('p', profil)
  if (reference?.trim()) p.set('r', reference.trim())
  const q = p.toString()
  return q ? `${URL_AVIS}?${q}` : URL_AVIS
}
