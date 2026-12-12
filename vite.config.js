import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Mode édition : les textes de ces fichiers deviennent modifiables depuis le
// site (voir src/textes/runtime.js). Restent en dehors :
//   - les pages juridiques et les textes de consentement ;
//   - les avis, dont le texte ne se modifie jamais ;
//   - ce qui vient déjà du back-office ou de Ressources 360 ;
//   - les écrans de projection.
const PAGES_EXCLUES = [
  'ArticlePage', 'Avis', 'Boutique', 'BoutiqueProduit', 'Confidentialite', 'Defi',
  'EffacementDonnees', 'Inauguration', 'MentionsLegales', 'PageCms', 'Reconditionnement',
]
const COMPOSANTS_EXCLUS = [
  'BandeauConsentement', 'BandeauxCampagnes', 'BlocAvis', 'BlocsPage', 'CartePoints',
  'CarteProduit', 'ChoixMesure', 'Icons', 'OptinNewsletter', 'SEO',
]

function textesModifiables() {
  return {
    name: 'textes-modifiables',
    enforce: 'pre',
    transform(code, id) {
      const m = id.split('?')[0].replace(/\\/g, '/').match(/\/src\/(pages|components)\/(?:.+\/)?([^/]+)\.jsx$/)
      if (!m) return null
      const [, dossier, nom] = m
      if ((dossier === 'pages' ? PAGES_EXCLUES : COMPOSANTS_EXCLUS).includes(nom)) return null
      const source = dossier === 'pages' ? 'textes-page' : 'textes-commun'
      // Sur la première ligne, sans saut : les numéros de ligne restent justes.
      return { code: `/** @jsxImportSource ${source} */ ${code}`, map: null }
    },
  }
}

const dossierTextes = (nom) => fileURLToPath(new URL(`./src/textes/${nom}`, import.meta.url))

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [textesModifiables(), react()],
  resolve: {
    alias: {
      'textes-page': dossierTextes('page'),
      'textes-commun': dossierTextes('commun'),
    },
  },
  ssr: {
    // react-helmet-async est publié en CommonJS : il doit être intégré au bundle
    // SSR plutôt qu'externalisé, sinon Node ne peut pas en lire les exports nommés.
    noExternal: ['react-helmet-async'],
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      // Le découpage en chunks ne concerne que le bundle client : en build SSR,
      // react-router-dom est externalisé et ne peut donc pas être chunké.
      output: isSsrBuild
        ? {}
        : {
            manualChunks: {
              router: ['react-router-dom'],
              helmet: ['react-helmet-async'],
            },
          },
    },
  },
}))
