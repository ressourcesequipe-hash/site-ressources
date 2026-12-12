// Tableau de bord — §7 du cahier des charges.
//
// Rassemble ce qui doit sauter aux yeux en arrivant : les demandes et les avis
// en attente, puis la fréquentation du site — d'où une fonction dédiée plutôt qu'un module de `reglages.js`, qui porte des réglages et non
// une vue d'ensemble.
//
// Onzième fonction serverless sur les douze du forfait. Les modules restants
// (navigation §18, SEO §20, historique §23) sont prévus dans `reglages.js`,
// la marge tient.

import { auth } from '../../lib/auth.js'
import { fromNodeHeaders } from 'better-auth/node'
import {
  JOURS_DEFAUT,
  lireFrequentation,
  statistiquesConfigurees,
} from '../../lib/statistiques.js'
import { CLES_RUBRIQUES, STATUTS_OUVERTS, messageSansDonnees } from '../../lib/demandes.js'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { db } from '../../lib/db.js'
import { avis, demande } from '../../db/schema.js'
import { rubriquesAccessibles, verifierDroit } from '../../lib/permissions.js'

const compter = sql`count(*)::int`

// Ce qui attend cette personne, dans la limite de ce qu'elle a le droit de
// voir : `null` quand le module ne lui est pas ouvert. Une panne ici ne prive
// pas des statistiques, et inversement.
async function lireAttente(utilisateur) {
  try {
    const { consulter } = await rubriquesAccessibles(db, utilisateur, CLES_RUBRIQUES)
    const [demandes, aLire] = await Promise.all([
      consulter.length
        ? db.select({ statut: demande.statut, n: compter }).from(demande)
          .where(and(inArray(demande.rubrique, consulter), inArray(demande.statut, STATUTS_OUVERTS)))
          .groupBy(demande.statut)
        : null,
      verifierDroit(utilisateur.role, 'avis.gerer')
        ? db.select({ n: compter }).from(avis).where(eq(avis.statut, 'a_lire'))
        : null,
    ])
    return {
      demandes: demandes && {
        total: demandes.reduce((s, l) => s + l.n, 0),
        nouvelles: demandes.find((l) => l.statut === 'nouveau')?.n ?? 0,
      },
      avis: aLire && { total: aLire[0].n },
    }
  } catch (e) {
    console.error('[tableau-de-bord] demandes et avis :', messageSansDonnees(e))
    return { erreur: true }
  }
}

export default async function handler(req, res) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) })
  if (!session) return res.status(401).json({ error: 'Non authentifié' })
  if (req.method !== 'GET') return res.status(405).json({ error: 'Méthode non autorisée' })

  const attente = await lireAttente(session.user)

  // Ouvert à tout compte connecté, y compris en lecture seule : ce sont des
  // nombres agrégés sur le site public, rien qu'un visiteur ne puisse déduire
  // en regardant les pages. Les réserver au Super administrateur reviendrait
  // à priver l'équipe de ce qui la concerne le plus directement.
  const jours = Number(req.query?.jours) || JOURS_DEFAUT

  if (!statistiquesConfigurees()) {
    return res.status(200).json({
      attente,
      frequentation: null,
      indisponible: {
        code: 'non_configure',
        message:
          "La mesure d'audience n'est pas configurée sur le serveur. Il manque VERCEL_API_TOKEN ou VERCEL_PROJECT_ID.",
      },
    })
  }

  try {
    return res.status(200).json({ attente, frequentation: await lireFrequentation({ jours }) })
  } catch (e) {
    // Une statistique manquante ne doit jamais casser le tableau de bord : le
    // reste de l'écran garde sa valeur. On renvoie donc 200 avec la raison, plutôt qu'une
    // erreur qui viderait la page.
    console.error('[tableau-de-bord] fréquentation :', messageSansDonnees(e))
    return res.status(200).json({
      attente,
      frequentation: null,
      indisponible: {
        code: e.code || 'erreur',
        message:
          e.code === 'non_active'
            ? "Web Analytics n'est pas encore activé sur le projet Vercel. Une fois activé, les chiffres s'accumuleront à partir de ce moment-là."
            : e.code === 'api'
              // Message technique, sans donnée personnelle : il ne contient
              // que des nombres et des noms de champs de l'API Vercel.
              ? `Les statistiques n'ont pas pu être lues. ${e.message}`
              : "Les statistiques n'ont pas pu être récupérées. Réessayez dans un instant.",
      },
    })
  }
}
