import { Link } from 'react-router-dom'
import { AVIS } from '../data/avis'
import { LIBELLES_PROFIL, libelleMois, moyenne } from '../../lib/avis'

const jour = (iso) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris',
  })

function Etoiles({ note }) {
  return (
    <span className="inline-block text-lg tracking-[0.12em] text-ocre" role="img" aria-label={`${note} sur 5`}>
      {'★'.repeat(note)}
      <span className="text-terre/20">{'★'.repeat(5 - note)}</span>
    </span>
  )
}

export function NoteMoyenne({ avis = AVIS }) {
  if (!avis.length) return null
  return (
    <p className="text-sm text-terre/65">
      <strong className="font-serif text-xl text-terre">{String(moyenne(avis)).replace('.', ',')}</strong>
      {' '}sur 5, {avis.length} avis
    </p>
  )
}

export function CarteAvis({ a }) {
  return (
    <article className="flex h-full flex-col border border-beige-dark bg-white p-6">
      <Etoiles note={a.note} />
      <p className="mt-3 flex-1 whitespace-pre-line break-words text-sm leading-relaxed text-terre/75">{a.message}</p>
      {a.reponse && (
        <div className="mt-4 border-l-2 border-ocre pl-4">
          <p className="text-xs font-semibold text-terre">Réponse de Ressources</p>
          <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-terre/65">{a.reponse}</p>
        </div>
      )}
      <div className="mt-5 border-t border-beige pt-4 text-xs leading-relaxed text-terre/60">
        <p className="font-semibold text-terre">
          {a.prenom || 'Anonyme'}{a.commune ? `, ${a.commune}` : ''}
        </p>
        <p>
          {LIBELLES_PROFIL[a.profil]}{a.moisExperience ? `, ${libelleMois(a.moisExperience)}` : ''}
        </p>
        {a.publieLe && <p>Publié le {jour(a.publieLe)}</p>}
      </div>
    </article>
  )
}

/**
 * Les trois derniers avis, ou une simple invitation tant qu'il n'y en a pas.
 * Toujours les plus récents : choisir les meilleurs serait trompeur.
 *
 * @param {string[]} profils  ne montrer que ces profils (boutique : acheteurs)
 */
export default function BlocAvis({
  profils,
  lien = '/avis/',
  invite = 'Vous avez acheté, reçu ou donné un appareil, ou suivi un atelier ? Dites-nous comment cela s’est passé. Une minute suffit, sans créer de compte.',
}) {
  const avis = profils ? AVIS.filter((a) => profils.includes(a.profil)) : AVIS
  return (
    <section className="border-t border-beige-dark bg-beige-light py-14 md:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-serif text-2xl text-terre md:text-3xl">
              {avis.length ? 'Ils nous ont laissé un avis' : 'Votre avis nous aide'}
            </h2>
            <div className="mt-2">
              {avis.length
                ? <NoteMoyenne avis={avis} />
                : <p className="leading-relaxed text-terre/65">{invite}</p>}
            </div>
          </div>
          <Link to={lien} className="btn-ocre">Donner mon avis</Link>
        </div>
        {avis.length > 0 && (
          <>
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {avis.slice(0, 3).map((a, i) => <CarteAvis key={i} a={a} />)}
            </div>
            <Link
              to="/avis/#tous-les-avis"
              className="mt-6 inline-block text-sm text-kaki underline decoration-ocre/40 underline-offset-4 hover:text-ocre"
            >
              Lire tous les avis
            </Link>
          </>
        )}
      </div>
    </section>
  )
}
