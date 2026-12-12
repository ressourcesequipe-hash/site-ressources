// Relecture des avis. Servi par api/admin/reglages.js (?module=avis).
//
// Le texte, la note et l'accord de publication viennent de l'auteur et ne sont
// modifiables par aucune action. L'équipe publie, refuse avec un motif, range
// un avis privé, répond publiquement, ou supprime à la demande de l'auteur.

import { desc, eq } from 'drizzle-orm'
import { fromNodeHeaders } from 'better-auth/node'
import { auth } from '../auth.js'
import { db } from '../db.js'
import { avis } from '../../db/schema.js'
import { verifierDroit } from '../permissions.js'
import { demanderDeploiement } from '../deploiement.js'
import { messageSansDonnees } from '../demandes.js'
import { MOTIFS_REFUS, REPONSE_MAX } from '../avis.js'

async function declencherSansEchouer() {
  try {
    await demanderDeploiement()
    return { deploiementDeclenche: true }
  } catch (e) {
    console.error('[avis] déploiement non déclenché :', messageSansDonnees(e))
    return { deploiementDeclenche: false }
  }
}

// Ce que chaque action change, ou le refus à renvoyer.
function changements(action, ligne, corps) {
  switch (action) {
    case 'publier':
      if (!ligne.publiable) return { refus: "Cette personne n'a pas donné son accord pour la publication." }
      return { statut: 'publie', motifRefus: null, publieLe: ligne.publieLe || new Date() }
    case 'refuser':
      if (!MOTIFS_REFUS.includes(corps.motif)) return { refus: 'Choisissez un motif de refus.' }
      return { statut: 'refuse', motifRefus: corps.motif }
    case 'ranger':
      if (ligne.publiable) return { refus: 'Son auteur souhaite le publier : publiez-le, ou refusez-le avec un motif.' }
      return { statut: 'lu', motifRefus: null }
    case 'relire':
      return { statut: 'a_lire', motifRefus: null }
    case 'repondre': {
      const reponse = String(corps.reponse || '').trim()
      if (reponse.length > REPONSE_MAX) return { refus: `La réponse dépasse ${REPONSE_MAX} caractères.` }
      return { reponse: reponse || null }
    }
    default:
      return { refus: 'Action inconnue.' }
  }
}

export default async function handler(req, res) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) })
  if (!session) return res.status(401).json({ error: 'Non authentifié' })
  // Lecture comprise : un avis peut porter un email et un message privé.
  if (!verifierDroit(session.user.role, 'avis.gerer')) {
    return res.status(403).json({ error: 'Seules la Coordination et la Communication ont accès aux avis.' })
  }
  const id = req.query?.id ? Number(req.query.id) : null

  try {
    if (req.method === 'GET') {
      const lignes = await db.select().from(avis).orderBy(desc(avis.creeLe))
      return res.status(200).json({
        avis: lignes.map(({ empreinteIp, scoreSpam, traiteParId, ...a }) => a),
      })
    }

    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Avis non précisé.' })
    const [ligne] = await db.select().from(avis).where(eq(avis.id, id))
    if (!ligne) return res.status(404).json({ error: 'Avis introuvable.' })
    const etaitEnLigne = ligne.statut === 'publie'

    if (req.method === 'PATCH') {
      const { refus, ...maj } = changements(req.body?.action, ligne, req.body || {})
      if (refus) return res.status(400).json({ error: refus })
      await db.update(avis)
        .set({ ...maj, traiteParId: session.user.id, majLe: new Date() })
        .where(eq(avis.id, id))
      const enLigne = (maj.statut || ligne.statut) === 'publie'
      return res.status(200).json({ ok: true, ...(etaitEnLigne || enLigne ? await declencherSansEchouer() : {}) })
    }

    if (req.method === 'DELETE') {
      await db.delete(avis).where(eq(avis.id, id))
      return res.status(200).json({ ok: true, ...(etaitEnLigne ? await declencherSansEchouer() : {}) })
    }

    return res.status(405).json({ error: 'Méthode non autorisée' })
  } catch (e) {
    console.error(`[avis] ${req.method} ${id || ''} :`, messageSansDonnees(e))
    return res.status(500).json({ error: "Une erreur est survenue. Rien n'a été modifié." })
  }
}
