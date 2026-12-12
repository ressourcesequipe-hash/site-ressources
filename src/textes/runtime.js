// Fabrique JSX des pages publiques : chaque texte affiché passe par un
// composant, qui montre le remplacement saisi en mode édition s'il existe.
//
// Le branchement se fait ici plutôt que dans les pages : elles continuent de
// s'écrire normalement, et un texte ajouté demain sera modifiable sans y
// penser. Les fichiers concernés sont choisis dans vite.config.js.

import { createElement, useContext } from 'react'
import { useLocation } from 'react-router-dom'
import cms from '../data/cms.json' with { type: 'json' }
import { PORTEE_COMMUNE, cleTexte, decouper, estModifiable, normaliserChemin } from '../../lib/textes.js'
import { ContexteEdition } from './contexte'

const REMPLACEMENTS = cms.textes ?? {}

// Ces balises n'acceptent que du texte brut.
const BALISES_EXCLUES = new Set(['option', 'title', 'textarea', 'style', 'script', 'noscript', 'text', 'tspan', 'desc'])

function afficher(edition, portee, texte) {
  const { avant, coeur, apres } = decouper(texte)
  if (edition) return edition.rendre({ portee, original: coeur, avant, apres })
  const remplacement = REMPLACEMENTS[cleTexte(portee, coeur)]
  return remplacement === undefined ? texte : avant + remplacement + apres
}

export function TextePage({ t }) {
  const { pathname } = useLocation()
  return afficher(useContext(ContexteEdition), normaliserChemin(pathname), t)
}

export function TexteCommun({ t }) {
  return afficher(useContext(ContexteEdition), PORTEE_COMMUNE, t)
}

export function envelopper(Texte, type, props, statique) {
  const enfants = props?.children
  if (BALISES_EXCLUES.has(type)) return props
  const texte = (e) => typeof e === 'string' && estModifiable(e)

  if (texte(enfants)) return { ...props, children: createElement(Texte, { t: enfants }) }
  // Seuls les enfants écrits dans la page (et non issus d'un `.map`) : leur
  // ordre est fixe, ils n'ont donc pas besoin de clé.
  if (statique && Array.isArray(enfants) && enfants.some(texte)) {
    return { ...props, children: enfants.map((e) => (texte(e) ? createElement(Texte, { t: e }) : e)) }
  }
  return props
}
