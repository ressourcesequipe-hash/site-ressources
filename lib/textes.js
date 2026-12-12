// Textes du site modifiés en mode édition : règles communes au site, au
// back-office et à l'API. Fonctions pures, sans dépendance.
//
// Les textes restent écrits dans les pages. La base ne garde que les
// remplacements, retrouvés par leur texte d'origine et l'endroit où il
// s'affiche. Si le texte d'origine change dans le code, le remplacement ne
// s'applique plus : le site montre alors le nouveau texte, jamais un mélange.

export const LONGUEUR_MAX = 3000

// En-tête, pied de page et blocs partagés : une seule modification vaut pour
// toutes les pages.
export const PORTEE_COMMUNE = '*'

// Pages dont le texte engage l'association (§8.4 du cahier des charges).
// Elles gardent leur propre circuit, avec relecture avant mise en ligne.
export const PAGES_PROTEGEES = [
  '/mentions-legales/',
  '/confidentialite/',
  '/recyclerie-informatique/effacement-donnees/',
  '/recyclerie-informatique/reconditionnement/',
]

export function normaliserChemin(chemin) {
  return chemin.endsWith('/') ? chemin : `${chemin}/`
}

export function cleTexte(portee, original) {
  return `${portee}|${original}`
}

/** Sépare les espaces de bord, à conserver tels quels autour d'un mot en gras. */
export function decouper(texte) {
  const [, avant, coeur, apres] = texte.match(/^(\s*)([\s\S]*?)(\s*)$/)
  return { avant, coeur, apres }
}

/** Un nombre, une flèche ou un symbole seul n'est pas un texte à modifier. */
export function estModifiable(texte) {
  return /\p{L}{2,}/u.test(texte)
}

export function validerTexte({ portee, original, valeur }) {
  if (typeof portee !== 'string' || typeof original !== 'string' || typeof valeur !== 'string') {
    return 'Demande incomplète.'
  }
  if (portee !== PORTEE_COMMUNE && !/^\/([a-z0-9-]+\/)*$/.test(portee)) return 'Page inconnue.'
  if (PAGES_PROTEGEES.includes(portee)) {
    return "Cette page engage l'association : elle ne se modifie pas en mode édition."
  }
  if (!estModifiable(original) || original.length > LONGUEUR_MAX) return "Ce texte n'est pas modifiable."
  if (valeur.length > LONGUEUR_MAX) return `Ce texte est trop long (${LONGUEUR_MAX} caractères au plus).`
  return null
}
