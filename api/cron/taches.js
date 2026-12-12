// Tâche planifiée unique du back-office — §3 de l'architecture technique.
//
// Déclarée dans vercel.json (`crons`). Sur le palier Hobby confirmé en
// Étape 0, Vercel n'exécute une tâche qu'une fois par jour, et à l'heure
// indiquée « à une heure près ». Toute la conception en tient compte : cette
// tâche est un FILET DE SÉCURITÉ, jamais le chemin principal.
//
// Ce qu'elle fait aujourd'hui (Étape 1) :
//   - refermer un cycle de déploiement resté ouvert (§2), si aucun des deux
//     chemins plus réactifs ne l'a déjà fait : la vérification opportuniste
//     à chaque publication, et le bouton manuel de Coordination.
//
//   - publier les actualités programmées dont le jour est arrivé. Ici la
//     tâche n'est pas un filet : c'est elle qui les met en ligne.
//
// Ce qui l'a rejointe depuis (Étape 3), sans nouvelle tâche planifiée :
//   - requalifier en `incertain` les lignes `demande_emails` restées
//     `en_cours` au-delà de quelques minutes ;
//   - effacer les verrous de rédaction expirés.
// Là encore ce n'est qu'un filet : les deux traitements ont un chemin plus
// réactif à l'ouverture d'une fiche, sans quoi une demande resterait bloquée
// jusqu'au lendemain.

import { demanderDeploiement, resoudreSiTermine, lireEtatDeploiement } from '../../lib/deploiement.js'
import { messageSansDonnees } from '../../lib/demandes.js'
import { rafraichirEnvoisOrphelins } from '../../lib/envoi-reponse.js'
import { publierProgrammes } from '../../lib/programmation.js'
import { limiteConservation } from '../../lib/avis.js'
import { db } from '../../lib/db.js'
import { avis, demandeVerrou } from '../../db/schema.js'
import { lt } from 'drizzle-orm'

export default async function handler(req, res) {
  // Vercel ajoute automatiquement cet en-tête aux requêtes de cron dès que
  // la variable CRON_SECRET existe sur le projet. Sans ce contrôle, l'URL
  // serait publiquement déclenchable.
  const secret = process.env.CRON_SECRET
  if (!secret) {
    return res.status(500).json({ error: 'CRON_SECRET manquante — voir docs/backoffice-variables-environnement.md' })
  }
  if (req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Non autorisé' })
  }

  const resultats = {}

  try {
    resultats.deploiement = await resoudreSiTermine()
  } catch (e) {
    // Une tâche planifiée ne doit jamais échouer en bloc : chaque traitement
    // est isolé pour que l'échec de l'un n'empêche pas les autres (utile dès
    // que les étapes 2 et 3 s'ajouteront ici).
    console.error('[cron] résolution du déploiement :', e)
    resultats.deploiement = { erreur: e.message }
  }

  // Après la clôture du cycle précédent, pour que la mise en ligne reparte.
  try {
    const publiees = await publierProgrammes(db)
    resultats.actualitesPubliees = publiees.length
    if (publiees.length) await demanderDeploiement()
  } catch (e) {
    console.error('[cron] actualités programmées :', messageSansDonnees(e))
    resultats.actualitesPubliees = { erreur: true }
  }

  try {
    resultats.envoisOrphelins = await rafraichirEnvoisOrphelins(db)
  } catch (e) {
    console.error('[cron] requalification des envois orphelins :', e)
    resultats.envoisOrphelins = { erreur: e.message }
  }

  try {
    const effaces = await db
      .delete(demandeVerrou)
      .where(lt(demandeVerrou.expireLe, new Date()))
      .returning({ demandeId: demandeVerrou.demandeId })
    resultats.verrousExpires = effaces.length
  } catch (e) {
    console.error('[cron] nettoyage des verrous expirés :', e)
    resultats.verrousExpires = { erreur: e.message }
  }

  // Durée de conservation annoncée aux auteurs (lib/avis.js).
  try {
    const perimes = await db
      .delete(avis)
      .where(lt(avis.creeLe, limiteConservation()))
      .returning({ statut: avis.statut })
    resultats.avisPerimes = perimes.length
    if (perimes.some((a) => a.statut === 'publie')) await demanderDeploiement()
  } catch (e) {
    console.error('[cron] avis arrivés au terme de leur conservation :', messageSansDonnees(e))
    resultats.avisPerimes = { erreur: true }
  }

  const { etat } = await lireEtatDeploiement()
  return res.status(200).json({ ok: true, resultats, etat })
}
