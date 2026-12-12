import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Layout from '../components/Layout'
import SEO from '../components/SEO'
import { CarteAvis, NoteMoyenne } from '../components/BlocAvis'
import { AVIS } from '../data/avis'
import {
  CONSERVATION_ANNEES, LIBELLES_PROFIL, MESSAGE_MAX, MESSAGE_MIN, MOTIFS_REFUS, PROFILS, URL_AVIS_GOOGLE, libelleMois,
} from '../../lib/avis'

// Page d'arrivée du QR code et du lien envoyé par SMS ou email : le
// formulaire vient donc en premier, les avis publiés ensuite.
export default function Avis() {
  return (
    <Layout breadcrumbs={[{ label: 'Avis' }]}>
      <SEO
        title="Donner votre avis — Recyclerie Ressources, Landes"
        description="Vous avez acheté, reçu ou donné du matériel à la recyclerie Ressources (Landes) ? Laissez votre avis en une minute, sans créer de compte, et lisez ceux des autres."
        canonical="/avis/"
      />

      <section className="bg-beige-light py-10 md:py-16">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <h1 className="font-serif text-3xl text-terre sm:text-4xl">Donnez votre avis</h1>
          <p className="mt-3 leading-relaxed text-terre/65">
            Une minute suffit, sans créer de compte. Ce qui vous a plu comme ce qui peut être
            amélioré nous intéresse.
          </p>
          <div className="mt-8 border border-beige-dark bg-white p-5 sm:p-8">
            <FormulaireAvis />
          </div>
        </div>
      </section>

      <section id="tous-les-avis" className="scroll-mt-28 bg-white py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="font-serif text-2xl text-terre md:text-3xl">Les avis reçus</h2>
          {AVIS.length ? (
            <>
              <div className="mt-2"><NoteMoyenne /></div>
              <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {AVIS.map((a, i) => <CarteAvis key={i} a={a} />)}
              </div>
            </>
          ) : (
            <p className="mt-3 text-terre/65">
              Aucun avis publié pour l'instant. Le vôtre peut être le premier.
            </p>
          )}

          <div className="mt-12 max-w-3xl border-t border-beige pt-8 text-sm leading-relaxed text-terre/65">
            <h2 className="font-serif text-xl text-terre">Comment nous traitons les avis</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5">
              <li>
                Chaque avis est relu par l'équipe avant publication, sous 15 jours au plus. Nous ne
                vérifions pas systématiquement que son auteur a bien acheté, reçu ou donné un appareil.
              </li>
              <li>
                Les avis favorables et défavorables sont publiés de la même façon, sans
                modification, du plus récent au plus ancien.
              </li>
              <li>
                Un avis n'est refusé que pour l'un de ces motifs :{' '}
                {MOTIFS_REFUS.map((m) => m.charAt(0).toLowerCase() + m.slice(1)).join(' ; ')}. Le
                motif est communiqué à l'auteur s'il a laissé son email.
              </li>
              <li>Aucune contrepartie n'est offerte en échange d'un avis.</li>
              <li>
                Les avis sont conservés {CONSERVATION_ANNEES} ans. Pour faire retirer le vôtre,
                écrivez à{' '}
                <a
                  href="mailto:contact@ressourcesrecyclerie.fr"
                  className="text-kaki underline underline-offset-2 hover:text-ocre"
                >
                  contact@ressourcesrecyclerie.fr
                </a>.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </Layout>
  )
}

const VIDE = {
  profil: '', note: 0, message: '', moisExperience: '', prenom: '', commune: '',
  email: '', reference: '', publiable: false, piege: '',
}
const NOTES = ['', 'Très déçu', 'Déçu', 'Correct', 'Satisfait', 'Très satisfait']

function derniersMois() {
  const d = new Date()
  return Array.from({ length: 18 }, (_, i) => {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1)
    return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`
  })
}

function FormulaireAvis() {
  const [form, setForm] = useState(VIDE)
  const [mois, setMois] = useState([])
  const [etat, setEtat] = useState(null)
  const [erreur, setErreur] = useState(null)
  const merci = useRef(null)
  const [copie, setCopie] = useState(null)
  const maj = (cle, v) => setForm((f) => ({ ...f, [cle]: v }))
  const champ = (cle) => ({
    id: `avis-${cle}`,
    value: form[cle],
    onChange: (e) => maj(cle, e.target.value),
    className: 'input-field',
  })

  // Après le premier rendu : le HTML prérendu ne connaît ni la date du jour,
  // ni les paramètres du lien reçu (?p=beneficiaire&r=ABC123).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    const liste = derniersMois()
    setMois(liste)
    setForm((f) => ({
      ...f,
      moisExperience: liste[0],
      profil: LIBELLES_PROFIL[p.get('p')] ? p.get('p') : f.profil,
      reference: (p.get('r') || f.reference).slice(0, 30),
    }))
  }, [])

  // Le formulaire disparaît d'un coup : sans cela, un téléphone se retrouve
  // plus bas dans la page, et le remerciement hors de l'écran.
  useEffect(() => {
    if (etat !== 'ok') return
    merci.current?.focus({ preventScroll: true })
    merci.current?.scrollIntoView({ behavior: 'instant', block: 'center' })
  }, [etat])

  async function copier() {
    try {
      await navigator.clipboard.writeText(form.message.trim())
      setCopie('Texte copié. Il ne reste qu’à le coller sur Google.')
    } catch {
      setCopie('La copie a été bloquée par votre navigateur.')
    }
  }

  async function envoyer(e) {
    e.preventDefault()
    setEtat('envoi')
    setErreur(null)
    try {
      const r = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'avis', ...form }),
      })
      if (r.ok) {
        setEtat('ok')
        return
      }
      const d = await r.json().catch(() => null)
      setErreur(r.status === 400 && d?.error ? d.error : null)
      setEtat('erreur')
    } catch {
      setEtat('erreur')
    }
  }

  if (etat === 'ok') {
    return (
      <div ref={merci} tabIndex={-1} role="status" className="outline-none">
        <p className="font-serif text-2xl text-terre">Merci pour votre avis</p>
        <p className="mt-3 leading-relaxed text-terre/65">
          {form.publiable
            ? 'Il est bien arrivé. Nous le relisons, et il paraîtra sur cette page sous 15 jours au plus.'
            : "Il est bien arrivé. Il restera entre vous et l'équipe, et ne sera pas publié."}
        </p>

        {/* Même proposition pour tous, sans condition sur la note. */}
        <div className="mt-7 border-t border-beige pt-6">
          <p className="font-semibold text-terre">Voulez-vous aussi le partager sur Google&nbsp;?</p>
          <p className="mt-2 text-sm leading-relaxed text-terre/65">
            Cela aide les habitants du territoire à nous trouver. Il faut un compte Google, et votre
            avis y sera public, avec le nom de ce compte.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a href={URL_AVIS_GOOGLE} target="_blank" rel="noopener noreferrer" className="btn-ocre">
              Laisser un avis sur Google
            </a>
            <button
              type="button"
              onClick={copier}
              className="border border-kaki px-6 py-3 text-sm font-medium text-kaki transition-colors hover:border-ocre hover:text-ocre"
            >
              Copier mon texte
            </button>
          </div>
          <p className="mt-2 min-h-[20px] text-sm text-kaki" aria-live="polite">{copie}</p>
        </div>

        <Link to="/" className="mt-4 inline-block text-sm text-kaki underline underline-offset-4 hover:text-ocre">
          Retour à l'accueil
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={envoyer} className="relative space-y-7">
      <fieldset>
        <legend className="mb-3 font-semibold text-terre">Dans quel cas êtes-vous ?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PROFILS.map((p) => (
            <label
              key={p.cle}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-beige-dark px-4 py-3 text-sm text-terre transition-colors hover:border-ocre has-[:checked]:border-ocre has-[:checked]:bg-ocre-pale"
            >
              <input
                type="radio"
                name="profil"
                required
                checked={form.profil === p.cle}
                onChange={() => maj('profil', p.cle)}
                className="accent-ocre"
              />
              {p.choix}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-semibold text-terre">Votre note</legend>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div className="-ml-1 flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <label
                key={n}
                className="relative cursor-pointer rounded px-1 text-4xl leading-none focus-within:outline focus-within:outline-2 focus-within:outline-ocre"
              >
                <input
                  type="radio"
                  name="note"
                  required
                  checked={form.note === n}
                  onChange={() => maj('note', n)}
                  className="sr-only"
                  aria-label={`${n} sur 5, ${NOTES[n]}`}
                />
                <span aria-hidden className={n <= form.note ? 'text-ocre' : 'text-terre/25'}>★</span>
              </label>
            ))}
          </div>
          <span className="text-sm text-terre/65">{NOTES[form.note]}</span>
        </div>
      </fieldset>

      <div>
        <label htmlFor="avis-message" className="mb-2 block font-semibold text-terre">Votre avis</label>
        <textarea
          {...champ('message')}
          rows={5}
          required
          minLength={MESSAGE_MIN}
          maxLength={MESSAGE_MAX}
          placeholder="L'accueil, l'appareil, les conseils reçus…"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Libelle pour="prenom" texte="Prénom" aide="facultatif">
          <input {...champ('prenom')} type="text" maxLength={60} autoComplete="given-name" />
        </Libelle>
        <Libelle pour="commune" texte="Commune" aide="facultatif">
          <input {...champ('commune')} type="text" maxLength={80} autoComplete="address-level2" />
        </Libelle>
        <Libelle pour="moisExperience" texte="C'était quand ?">
          <select {...champ('moisExperience')}>
            {mois.map((m) => <option key={m} value={m}>{libelleMois(m)}</option>)}
            <option value="">Plus ancien, ou je ne sais plus</option>
          </select>
        </Libelle>
        <Libelle pour="reference" texte="Référence de l'appareil" aide="facultatif">
          <input {...champ('reference')} type="text" maxLength={30} />
        </Libelle>
        <div className="sm:col-span-2">
          <Libelle pour="email" texte="Email pour vous répondre" aide="facultatif, jamais publié">
            <input {...champ('email')} type="email" maxLength={200} autoComplete="email" />
          </Libelle>
        </div>
      </div>

      {/* Piège à robots : hors écran, hors tabulation, ignoré des lecteurs. */}
      <div className="sr-only" aria-hidden="true">
        <label>
          Ne pas remplir
          <input
            type="text"
            name="site"
            tabIndex={-1}
            autoComplete="off"
            value={form.piege}
            onChange={(e) => maj('piege', e.target.value)}
          />
        </label>
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-terre/75">
        <input
          type="checkbox"
          checked={form.publiable}
          onChange={(e) => maj('publiable', e.target.checked)}
          className="mt-1 accent-ocre"
        />
        <span>
          J'accepte que mon avis soit publié sur le site, avec mon prénom et ma commune si je les ai
          indiqués.
          <span className="block text-terre/60">Sans cette case, seule l'équipe le lira.</span>
        </span>
      </label>

      {etat === 'erreur' && (
        <p role="alert" className="text-sm text-red-700">
          {erreur || "Votre avis n'a pas pu être envoyé. Réessayez, ou écrivez-nous à contact@ressourcesrecyclerie.fr."}
        </p>
      )}

      <div>
        <button type="submit" className="btn-ocre w-full sm:w-auto" disabled={etat === 'envoi'}>
          {etat === 'envoi' ? 'Envoi en cours…' : 'Envoyer mon avis'}
        </button>
        <p className="mt-4 text-xs leading-relaxed text-terre/60">
          Vos données servent uniquement à traiter votre avis.{' '}
          <Link to="/confidentialite/" className="underline underline-offset-2 hover:text-ocre">
            Politique de confidentialité
          </Link>
        </p>
      </div>
    </form>
  )
}

function Libelle({ pour, texte, aide, children }) {
  return (
    <div>
      <label htmlFor={`avis-${pour}`} className="mb-1.5 block text-sm text-terre">
        {texte}{aide && <span className="text-terre/60"> ({aide})</span>}
      </label>
      {children}
    </div>
  )
}
