// Mise en ligne des actualités programmées.
//
// Appelée par la tâche planifiée, une fois par jour tôt le matin (palier
// Hobby) : une actualité se programme donc à un jour, pas à une heure. Si un
// passage échoue, le suivant rattrape le retard.

import { and, eq, lte, sql } from 'drizzle-orm'
import { actualite, versionContenu } from '../db/schema.js'

/** @returns {Promise<number[]>} identifiants des actualités publiées */
export async function publierProgrammes(db, maintenant = new Date()) {
  const publiees = await db
    .update(actualite)
    .set({ statut: 'publie', version: sql`${actualite.version} + 1`, majLe: maintenant })
    .where(and(eq(actualite.statut, 'programme'), lte(actualite.datePublication, maintenant)))
    .returning()

  if (publiees.length) {
    await db.insert(versionContenu).values(publiees.map((a) => ({
      entiteType: 'actualite',
      entiteId: a.id,
      typeModification: 'changement_statut',
      contenuPrecedent: { ...a, statut: 'programme', version: a.version - 1 },
    })))
  }
  return publiees.map((a) => a.id)
}
