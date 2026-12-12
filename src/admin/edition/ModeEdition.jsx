import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ContexteEdition } from '../../textes/contexte'
import { quitterModeEdition } from '../../textes/modeEdition'
import { NAV } from '../../data/navigation'
import { PAGES_PROTEGEES, cleTexte, normaliserChemin } from '../../../lib/textes.js'
import cms from '../../data/cms.json'
import vitrine from '../../data/vitrine.json'
import { appelerApi } from '../lib/api'
import ChampTexte from './ChampTexte'
import './edition.css'

// Mode édition : les textes du site se modifient en cliquant dessus.
// Chargé à la demande, seulement quand l'interrupteur est actif : un visiteur
// ne télécharge jamais ce fichier.

// Textes déjà gérés ailleurs (actualités, partenaires, points de collecte,
// matériel) : les modifier ici les ferait diverger de leur fiche.
const GERES_AILLEURS = new Set()
;(function relever(v) {
  if (typeof v === 'string') GERES_AILLEURS.add(v.trim())
  else if (v && typeof v === 'object') Object.values(v).forEach(relever)
})([cms.actualites, cms.organisations, cms.pointsCollecte, cms.pages, cms.campagnes, cms.avis, vitrine])

const GESTION_A_PART = [
  ['/materiel-disponible/', 'Le matériel se gère dans Ressources 360.'],
  ['/avis/', 'Les avis se gèrent dans le back-office, rubrique Avis.'],
]

function consigne(chemin) {
  if (PAGES_PROTEGEES.includes(chemin)) return 'Page protégée : son texte ne se modifie pas ici. En-tête et pied de page restent modifiables.'
  if (/^\/association\/actualites\/.+/.test(chemin)) return 'Cet article se modifie dans le back-office, rubrique Actualités.'
  return GESTION_A_PART.find(([p]) => chemin.startsWith(p))?.[1] ?? 'Cliquez sur un texte encadré pour le modifier.'
}

export default function ModeEdition({ children }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [textes, setTextes] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [message, setMessage] = useState(null)
  const [aPublier, setAPublier] = useState(false)
  const [publication, setPublication] = useState(false)
  const [actif, setActif] = useState(null)

  useEffect(() => {
    let annule = false
    appelerApi('/textes').then((r) => {
      if (annule) return
      if (!r.ok) return setErreur(r.erreur)
      setTextes(Object.fromEntries(r.donnees.textes.map((t) => [cleTexte(t.portee, t.original), t.valeur])))
      setAPublier(r.donnees.aPublier)
    })
    return () => { annule = true }
  }, [])

  useEffect(() => {
    document.body.classList.add('mode-edition')
    // Cliquer sur le texte d'un lien ou d'un bouton sert à l'écrire, pas à
    // l'actionner. On change de page avec la liste de la barre.
    const retenir = (e) => {
      const champ = document.activeElement
      const dansTexte = e.target.closest?.('[data-texte]')
      const autourDuChamp = champ?.hasAttribute('data-texte') && e.target !== document.body && e.target.contains(champ)
      if (dansTexte || autourDuChamp) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    document.addEventListener('click', retenir, true)
    return () => {
      document.body.classList.remove('mode-edition')
      document.removeEventListener('click', retenir, true)
    }
  }, [])

  const enregistrer = useCallback(async (portee, original, valeur) => {
    setMessage({ texte: 'Enregistrement…' })
    const r = await appelerApi('/textes', { methode: 'PUT', corps: { portee, original, valeur } })
    if (!r.ok) {
      setMessage({ texte: r.erreur, erreur: true })
      return null
    }
    const nouvelle = r.donnees.valeur
    setTextes((t) => {
      const suite = { ...t }
      if (nouvelle === null) delete suite[cleTexte(portee, original)]
      else suite[cleTexte(portee, original)] = nouvelle
      return suite
    })
    setAPublier(true)
    setMessage({ texte: nouvelle === null ? "Texte d'origine rétabli." : 'Enregistré.' })
    return nouvelle ?? original
  }, [])

  const contexte = useMemo(() => textes && {
    rendre({ portee, original, avant, apres }) {
      if (GERES_AILLEURS.has(original)) return avant + original + apres
      const valeur = textes[cleTexte(portee, original)] ?? original
      return (
        <ChampTexte
          valeur={valeur} avant={avant} apres={apres}
          onEnregistrer={(v) => enregistrer(portee, original, v)}
          onActif={(oui) => setActif(oui ? { portee, original, modifie: valeur !== original } : null)}
        />
      )
    },
  }, [textes, enregistrer])

  async function publier() {
    setPublication(true)
    const r = await appelerApi('/textes?action=publier', { methode: 'POST' })
    setPublication(false)
    if (!r.ok) return setMessage({ texte: r.erreur, erreur: true })
    setAPublier(false)
    setMessage({ texte: 'Mise en ligne lancée : visible par tous dans quelques minutes.' })
  }

  const chemin = normaliserChemin(pathname)
  if (chemin.startsWith('/admin/')) return children

  const pages = [{ to: '/', label: 'Accueil' }, ...NAV, { to: '/contact/', label: 'Contact' }]
  const connue = pages.some((p) => p.to === chemin || p.children?.some((c) => c.to === chemin))
  const bouton = 'rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors disabled:opacity-40'

  return (
    <>
      <ContexteEdition.Provider value={contexte}>{children}</ContexteEdition.Provider>

      <div className="fixed inset-x-0 bottom-0 z-[100] bg-kaki-dark text-white border-t-2 border-ocre px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 font-sans">
        <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-ocre">Mode édition</span>

        <select
          aria-label="Aller à la page"
          value={connue ? chemin : ''}
          onChange={(e) => navigate(e.target.value)}
          className="rounded-lg bg-white text-terre text-[13px] px-2.5 py-2 max-w-[220px]"
        >
          {!connue && <option value="">Autre page</option>}
          {pages.map((p) => p.children
            ? (
              <optgroup key={p.to} label={p.label}>
                <option value={p.to}>{p.label}</option>
                {p.children.map((c) => <option key={c.to} value={c.to}>{c.label}</option>)}
              </optgroup>
            )
            : <option key={p.to} value={p.to}>{p.label}</option>)}
        </select>

        <span
          role="status"
          className={`flex-1 min-w-[180px] text-[13px] ${erreur || message?.erreur ? 'text-red-200 font-semibold' : 'text-white/85'}`}
        >
          {erreur
            || (actif && (actif.portee === '*' ? 'Ce texte est partagé : il changera sur toutes les pages.' : 'Entrée pour valider, Échap pour annuler.'))
            || message?.texte
            || (textes ? consigne(chemin) : 'Chargement…')}
        </span>

        {actif?.modifie && (
          // onMouseDown : garder la main avant que le champ ne s'enregistre.
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault()
              const champ = document.activeElement
              champ.textContent = actif.original
              champ.blur()
            }}
            className={`${bouton} border border-white/40 hover:bg-white/10`}
          >
            Rétablir le texte d{'’'}origine
          </button>
        )}
        {erreur ? (
          <a href="/admin/connexion" className={`${bouton} bg-ocre hover:bg-ocre-dark`}>Se connecter</a>
        ) : (
          <button type="button" onClick={publier} disabled={!aPublier || publication} className={`${bouton} bg-ocre hover:bg-ocre-dark`}>
            {publication ? 'Lancement…' : 'Mettre en ligne'}
          </button>
        )}
        <button type="button" onClick={quitterModeEdition} className={`${bouton} border border-white/40 hover:bg-white/10`}>
          Quitter
        </button>
      </div>
    </>
  )
}
