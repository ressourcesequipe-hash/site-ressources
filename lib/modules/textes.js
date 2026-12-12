// Textes du site modifiés en mode édition.
//
//   GET                     → remplacements en cours
//   PUT                     → enregistrer un texte (vide, ou identique à
//                             l'original : on rétablit l'original)
//   POST ?action=publier    → reconstruire le site
//
// Enregistrer ne reconstruit pas le site, contrairement aux autres modules :
// on corrige souvent dix textes d'affilée, et chacun aurait demandé un
// déploiement. La mise en ligne est un geste à part, fait une seule fois.

import { and, desc, eq, isNotNull } from 'drizzle-orm'
import { auth } from '../auth.js'
import { fromNodeHeaders } from 'better-auth/node'
import { db } from '../db.js'
import { deploiement, texteSite, versionContenu } from '../../db/schema.js'
import { verifierDroit } from '../permissions.js'
import { demanderDeploiement } from '../deploiement.js'
import { messageSansDonnees } from '../demandes.js'
import { validerTexte } from '../textes.js'

// Vrai si un texte a changé depuis la dernière mise en ligne demandée.
async function resteAPublier() {
  const [derniere] = await db.select({ le: versionContenu.creeLe }).from(versionContenu)
    .where(eq(versionContenu.entiteType, 'texte')).orderBy(desc(versionContenu.id)).limit(1)
  if (!derniere) return false
  const [ligne] = await db.select({ le: deploiement.declencheLe }).from(deploiement)
    .where(isNotNull(deploiement.declencheLe)).orderBy(desc(deploiement.id)).limit(1)
  return !ligne || derniere.le > ligne.le
}

export default async function handler(req, res) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) })
  if (!session) return res.status(401).json({ error: 'Votre session a expiré. Reconnectez-vous.' })
  // Même droit que les pages (§21) : Coordination et Super administrateur.
  if (!verifierDroit(session.user.role, 'pages.gerer')) {
    return res.status(403).json({ error: 'Seule la Coordination peut modifier les textes du site.' })
  }

  try {
    if (req.method === 'GET') {
      const textes = await db
        .select({ portee: texteSite.portee, original: texteSite.original, valeur: texteSite.valeur })
        .from(texteSite)
      return res.status(200).json({ textes, aPublier: await resteAPublier() })
    }

    if (req.method === 'PUT') {
      const { portee, original } = req.body || {}
      const valeur = typeof req.body?.valeur === 'string' ? req.body.valeur.trim() : undefined
      const erreur = validerTexte({ portee, original, valeur })
      if (erreur) return res.status(400).json({ error: erreur })

      const cible = and(eq(texteSite.portee, portee), eq(texteSite.original, original))
      const [avant] = await db.select().from(texteSite).where(cible)
      const retablir = valeur === '' || valeur === original

      if (retablir && !avant) return res.status(200).json({ valeur: null })

      let id = avant?.id
      if (retablir) {
        await db.delete(texteSite).where(cible)
      } else {
        const champs = { valeur, modifieParId: session.user.id, majLe: new Date() }
        const [ligne] = await db.insert(texteSite).values({ portee, original, ...champs })
          .onConflictDoUpdate({ target: [texteSite.portee, texteSite.original], set: champs })
          .returning({ id: texteSite.id })
        id = ligne.id
      }

      await db.insert(versionContenu).values({
        entiteType: 'texte',
        entiteId: id,
        utilisateurId: session.user.id,
        typeModification: retablir ? 'suppression' : avant ? 'modification' : 'creation',
        contenuPrecedent: avant ?? { portee, original, valeur: original },
      })
      return res.status(200).json({ valeur: retablir ? null : valeur })
    }

    if (req.method === 'POST' && req.query?.action === 'publier') {
      try {
        await demanderDeploiement()
      } catch (e) {
        console.error('[textes] déploiement non déclenché :', messageSansDonnees(e))
        return res.status(502).json({
          error: "Vos textes sont enregistrés, mais la mise en ligne n'a pas pu démarrer. Réessayez dans un instant.",
        })
      }
      return res.status(200).json({ ok: true })
    }

    return res.status(405).json({ error: 'Méthode non autorisée' })
  } catch (e) {
    console.error(`[textes] ${req.method} :`, messageSansDonnees(e))
    return res.status(500).json({ error: "Une erreur est survenue. Le texte n'a pas été enregistré." })
  }
}
