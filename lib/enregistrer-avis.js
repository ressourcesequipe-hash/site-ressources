// Enregistrement d'un avis déposé sur /avis/. Rien n'est publié ici : l'avis
// attend une relecture dans le back-office. Chargé dynamiquement par
// api/contact.js, comme enregistrer-demande.js.

import { and, eq, gt, sql } from 'drizzle-orm'
import { db } from './db.js'
import { avis } from '../db/schema.js'
import { FENETRE_CADENCE_MS, scorerSpam } from './demandes.js'
import { adresseDe, empreinte } from './enregistrer-demande.js'

export async function enregistrerAvis(valeurs, { piegeRempli }, req) {
  const empreinteIp = empreinte(adresseDe(req))
  let envoisRecents = 0
  if (empreinteIp) {
    const [compte] = await db
      .select({ recents: sql`count(*)::int` })
      .from(avis)
      .where(and(eq(avis.empreinteIp, empreinteIp), gt(avis.creeLe, new Date(Date.now() - FENETRE_CADENCE_MS))))
    envoisRecents = Number(compte?.recents || 0)
  }
  const spam = scorerSpam(valeurs, { piegeRempli, envoisRecents })
  const statut = spam.suspect ? 'spam' : 'a_lire'
  await db.insert(avis).values({ ...valeurs, statut, scoreSpam: spam.score, empreinteIp })
  return { statut }
}
