import { useCallback, useEffect, useState } from 'react'
import { appelerApi } from '../lib/api'
import { Champ, Etiquette, Message, classeSaisie, dateCourte } from '../components/Formulaire'
import PartagerLienAvis from '../components/PartagerLienAvis'
import {
  LIBELLES_PROFIL, MOTIFS_REFUS, REPONSE_MAX, STATUTS_AVIS, libelleMois,
} from '../../../lib/avis.js'

// Avis : envoyer le lien qui permet d'en laisser, puis les relire et les publier.

const BOUTON = 'px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors disabled:opacity-50'
const PLEIN = `${BOUTON} bg-ocre text-white hover:bg-ocre-dark`
const CONTOUR = `${BOUTON} border border-beige-dark text-terre bg-white hover:border-ocre`

export default function Avis() {
  const [vue, setVue] = useState('a_lire')
  const [avis, setAvis] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [message, setMessage] = useState(null)

  const charger = useCallback(async () => {
    const r = await appelerApi('/avis')
    if (!r.ok) return setErreur(r.erreur)
    setAvis(r.donnees.avis)
  }, [])

  useEffect(() => { charger() }, [charger])

  async function agir(a, methode, corps, texte) {
    setMessage(null)
    const r = await appelerApi(`/avis?id=${a.id}`, { methode, corps })
    if (!r.ok) {
      setMessage({ type: 'erreur', texte: r.erreur })
      return false
    }
    const { deploiementDeclenche } = r.donnees
    if (deploiementDeclenche === false) {
      setMessage({ type: 'avertissement', texte: `${texte} La mise à jour du site n'a pas pu être lancée : elle se fera à la prochaine publication.` })
    } else {
      setMessage({ type: 'succes', texte: deploiementDeclenche ? `${texte} Le site se met à jour en quelques minutes.` : texte })
    }
    await charger()
    return true
  }

  if (erreur) return <Message type="erreur">{erreur}</Message>
  if (!avis) return <p className="text-sm text-terre/50">Chargement…</p>
  const visibles = avis.filter((a) => a.statut === vue)

  return (
    <div className="max-w-4xl">
      <PartagerLienAvis plein={PLEIN} contour={CONTOUR} />

      <div className="flex flex-wrap gap-2 mt-8 mb-5" role="group" aria-label="Filtrer les avis">
        {STATUTS_AVIS.map((s) => (
          <button key={s.cle} type="button" aria-pressed={vue === s.cle} onClick={() => setVue(s.cle)}
            className={`${BOUTON} ${vue === s.cle ? 'bg-kaki text-white' : 'bg-white border border-beige-dark text-terre hover:border-ocre'}`}>
            {s.libelle} ({avis.filter((a) => a.statut === s.cle).length})
          </button>
        ))}
      </div>

      {message && (
        <div className="mb-5" role="status">
          <Message type={message.type}>{message.texte}</Message>
        </div>
      )}

      {visibles.length === 0 ? (
        <div className="bg-white border border-beige-dark rounded-2xl p-8 text-center text-sm text-terre/70">
          {vue === 'a_lire' ? 'Aucun avis à lire. Envoyez le lien ci-dessus pour en recevoir.' : 'Aucun avis ici.'}
        </div>
      ) : (
        <div className="space-y-4">
          {visibles.map((a) => <Fiche key={a.id} a={a} agir={agir} />)}
        </div>
      )}
    </div>
  )
}

function lienCourriel(a) {
  if (!a.email) return null
  const sujet = encodeURIComponent('Votre avis sur Ressources Recyclerie')
  if (a.statut !== 'refuse') return `mailto:${a.email}?subject=${sujet}`
  const corps = encodeURIComponent(
    `Bonjour,\n\nMerci pour votre message. Nous n'avons pas pu publier votre avis pour le motif suivant : ${a.motifRefus}.\n\nL'équipe Ressources`
  )
  return `mailto:${a.email}?subject=${sujet}&body=${corps}`
}

function Fiche({ a, agir }) {
  const [panneau, setPanneau] = useState(null)
  const [motif, setMotif] = useState('')
  const [reponse, setReponse] = useState(a.reponse || '')
  const [envoi, setEnvoi] = useState(false)
  const courriel = lienCourriel(a)

  async function faire(methode, corps, texte) {
    setEnvoi(true)
    const ok = await agir(a, methode, corps, texte)
    setEnvoi(false)
    if (ok) setPanneau(null)
  }
  const annuler = (
    <button type="button" className={CONTOUR} onClick={() => setPanneau(null)}>Annuler</button>
  )

  return (
    <article className="bg-white border border-beige-dark rounded-2xl p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-ocre-dark font-semibold">
          {a.note}/5 <span aria-hidden>{'★'.repeat(a.note)}</span>
        </span>
        <Etiquette>{LIBELLES_PROFIL[a.profil] || a.profil}</Etiquette>
        {!a.publiable && <Etiquette ton="alerte">Privé, ne pas publier</Etiquette>}
        <span className="ml-auto text-[12px] text-terre/60">Reçu le {dateCourte(a.creeLe)}</span>
      </div>

      <p className="mt-3 text-[14px] leading-relaxed text-terre whitespace-pre-line break-words">{a.message}</p>

      <p className="mt-3 text-[12.5px] text-terre/65 break-words">
        {[a.prenom || 'Sans prénom', a.commune, libelleMois(a.moisExperience), a.reference && `Référence ${a.reference}`]
          .filter(Boolean).join(' · ')}
        {courriel && (
          <>
            {' · '}
            <a href={courriel} className="underline hover:text-ocre-dark">
              {a.statut === 'refuse' ? `Communiquer le motif à ${a.email}` : a.email}
            </a>
          </>
        )}
      </p>
      {a.motifRefus && <p className="mt-2 text-[12.5px] text-red-700">Refusé : {a.motifRefus}</p>}
      {a.reponse && panneau !== 'reponse' && (
        <p className="mt-3 border-l-2 border-ocre pl-3 text-[13px] text-terre/75 whitespace-pre-line break-words">
          <strong>Votre réponse :</strong> {a.reponse}
        </p>
      )}

      {!panneau && (
        <div className="mt-4 flex flex-wrap gap-2">
          {a.publiable && a.statut !== 'publie' && (
            <button type="button" disabled={envoi} className={PLEIN}
              onClick={() => faire('PATCH', { action: 'publier' }, 'Avis publié.')}>
              Publier
            </button>
          )}
          {!a.publiable && a.statut === 'a_lire' && (
            <button type="button" disabled={envoi} className={PLEIN}
              onClick={() => faire('PATCH', { action: 'ranger' }, 'Avis marqué comme lu.')}>
              Marquer comme lu
            </button>
          )}
          {a.publiable && (
            <button type="button" className={CONTOUR} onClick={() => setPanneau('reponse')}>
              {a.reponse ? 'Modifier la réponse' : 'Répondre publiquement'}
            </button>
          )}
          {a.publiable && a.statut !== 'refuse' && (
            <button type="button" className={CONTOUR} onClick={() => setPanneau('refus')}>
              {a.statut === 'publie' ? 'Retirer du site' : 'Refuser'}
            </button>
          )}
          {['spam', 'refuse'].includes(a.statut) && (
            <button type="button" disabled={envoi} className={CONTOUR}
              onClick={() => faire('PATCH', { action: 'relire' }, 'Avis remis à lire.')}>
              Remettre à lire
            </button>
          )}
          <button type="button" className={`${BOUTON} text-red-700 hover:bg-red-50`}
            onClick={() => setPanneau('suppression')}>
            Supprimer
          </button>
        </div>
      )}

      {panneau === 'reponse' && (
        <div className="mt-4 space-y-3">
          <Champ label="Votre réponse" aide="Elle paraît sous l'avis, une fois celui-ci publié. Laissez vide pour la retirer.">
            <textarea aria-label="Votre réponse" rows={4} maxLength={REPONSE_MAX} value={reponse}
              onChange={(e) => setReponse(e.target.value)} className={classeSaisie()} />
          </Champ>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={envoi} className={PLEIN}
              onClick={() => faire('PATCH', { action: 'repondre', reponse }, 'Réponse enregistrée.')}>
              Enregistrer la réponse
            </button>
            {annuler}
          </div>
        </div>
      )}

      {panneau === 'refus' && (
        <div className="mt-4 space-y-3">
          <Champ label="Motif" aide="Une mauvaise note n'est pas un motif : un avis défavorable se publie, et vous pouvez y répondre.">
            <select aria-label="Motif" value={motif} onChange={(e) => setMotif(e.target.value)} className={classeSaisie()}>
              <option value="">Choisir…</option>
              {MOTIFS_REFUS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </Champ>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={envoi || !motif} className={PLEIN}
              onClick={() => faire('PATCH', { action: 'refuser', motif }, 'Avis refusé.')}>
              {a.statut === 'publie' ? 'Retirer cet avis' : 'Refuser cet avis'}
            </button>
            {annuler}
          </div>
        </div>
      )}

      {panneau === 'suppression' && (
        <div className="mt-4 space-y-3">
          <p className="text-[13px] text-terre">
            Supprimer définitivement cet avis ? Réservez ce geste au spam et aux demandes de l'auteur.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={envoi} className={`${BOUTON} bg-red-700 text-white hover:bg-red-800`}
              onClick={() => faire('DELETE', undefined, 'Avis supprimé.')}>
              Supprimer définitivement
            </button>
            {annuler}
          </div>
        </div>
      )}
    </article>
  )
}
