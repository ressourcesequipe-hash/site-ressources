import { createContext } from 'react'

// Nul pour un visiteur. En mode édition, le back-office y dépose de quoi
// afficher un champ modifiable à la place de chaque texte.
export const ContexteEdition = createContext(null)
