// Avis publiés depuis le back-office, figés dans `cms.json` au moment du
// build par `scripts/contenus.mjs`, du plus récent au plus ancien.

import cms from './cms.json' with { type: 'json' }

export const AVIS = cms.avis ?? []
