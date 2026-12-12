import { useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { authClient } from '../lib/authClient'

// `LienAVenir` a été retiré le 21/09/2026 : tous les modules du menu
// existent désormais. Le remettre pour un module futur est trivial — il
// affichait un libellé grisé, sans lien, plutôt que de pointer vers une page
// qui n'existe pas.

function LienActif({ to, label, end = false }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-2 px-3.5 py-2.5 lg:py-2 rounded-lg text-[14.5px] lg:text-[13.5px] font-medium transition-colors ${
          isActive ? 'bg-ocre text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
        }`
      }
    >
      {label}
    </NavLink>
  )
}

function EtiquetteSection({ children }) {
  return (
    <div className="text-[10.5px] tracking-[0.13em] uppercase text-white/40 font-bold px-3.5 pt-4 pb-1.5">
      {children}
    </div>
  )
}

export default function AdminLayout({ titre, children }) {
  const { data: session } = authClient.useSession()
  const { pathname } = useLocation()

  // Sous 1024 px, le menu est un volet fermé par défaut. Au-delà, il est
  // toujours visible et cet état ne sert à rien.
  const [menuOuvert, setMenuOuvert] = useState(false)
  const boutonMenu = useRef(null)
  const boutonFermer = useRef(null)

  useEffect(() => { setMenuOuvert(false) }, [pathname])

  useEffect(() => {
    if (!menuOuvert) return
    boutonFermer.current?.focus()
    const touche = (e) => { if (e.key === 'Escape') fermer() }
    // Téléphone tourné ou fenêtre élargie : le volet n'a plus lieu d'être, et
    // la page resterait sinon inactive derrière lui.
    const grandEcran = window.matchMedia('(min-width: 1024px)')
    window.addEventListener('keydown', touche)
    grandEcran.addEventListener('change', fermer)
    return () => {
      window.removeEventListener('keydown', touche)
      grandEcran.removeEventListener('change', fermer)
      boutonMenu.current?.focus()
    }
  }, [menuOuvert])

  function fermer() { setMenuOuvert(false) }

  return (
    <div className="flex h-screen h-[100dvh] bg-beige-light overflow-hidden">
      <Helmet>
        {/* Jamais indexé : c'est un espace de gestion, pas du contenu public
            (§15 de l'audit — à compléter en plus du Disallow de robots.txt). */}
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {menuOuvert && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={fermer} aria-hidden="true" />}

      {/* `invisible` et pas seulement hors de l'écran : sinon le clavier
          passerait par les liens du volet fermé. */}
      <aside
        id="menu-admin"
        className={`fixed inset-y-0 left-0 z-50 w-[280px] max-w-[85vw] duration-200 lg:static lg:z-auto lg:w-[248px] lg:visible lg:translate-x-0 shrink-0 bg-kaki-dark flex flex-col py-5 box-border ${
          menuOuvert ? 'transition-transform visible translate-x-0' : 'transition-[transform,visibility] invisible -translate-x-full'
        }`}
      >
        <div className="flex items-center gap-2.5 px-3.5 pb-5 border-b border-white/10 mb-2">
          <div className="w-[34px] h-[34px] rounded-lg bg-ocre flex items-center justify-center text-white font-serif font-bold text-base shrink-0">
            R
          </div>
          <div>
            <div className="text-white text-sm font-semibold leading-tight">Ressources</div>
            <div className="text-white/50 text-[10.5px] tracking-[0.08em] uppercase">Back-office</div>
          </div>
          <button
            ref={boutonFermer} type="button" onClick={fermer} aria-label="Fermer le menu"
            className="lg:hidden ml-auto w-11 h-11 -my-2 flex items-center justify-center rounded-lg text-white/80 hover:bg-white/10"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <nav
          className="overflow-y-auto flex-1 px-2 flex flex-col gap-0.5"
          // Couvre aussi la rubrique déjà ouverte, qui ne change pas d'adresse.
          onClick={(e) => { if (e.target.closest('a')) fermer() }}
        >
          <LienActif to="/admin/" label="Tableau de bord" end />

          <EtiquetteSection>Contenus</EtiquetteSection>
          <LienActif to="/admin/pages" label="Pages" />
          <LienActif to="/admin/actualites" label="Actualités" />
          <LienActif to="/admin/evenements" label="Événements" />
          <LienActif to="/admin/ateliers" label="Ateliers" />
          <LienActif to="/admin/partenaires" label="Partenaires" />
          <LienActif to="/admin/points-collecte" label="Points de collecte" />
          <LienActif to="/admin/mediatheque" label="Médiathèque" />
          <LienActif to="/admin/campagnes" label="Campagnes & bandeaux" />

          <EtiquetteSection>Demandes</EtiquetteSection>
          <LienActif to="/admin/demandes" label="Boîte de demandes" />
          <LienActif to="/admin/avis" label="Avis" />

          <EtiquetteSection>Administration</EtiquetteSection>
          <LienActif to="/admin/mot-de-passe" label="Mon mot de passe" />
          <LienActif to="/admin/utilisateurs" label="Utilisateurs & rôles" />
        </nav>

        {/* Sur téléphone, l'en-tête n'a pas la place pour ces deux actions. */}
        <div className="lg:hidden px-2 pt-3 mt-2 border-t border-white/10">
          <Link to="/" className="block px-3.5 py-2.5 rounded-lg text-[14.5px] font-medium text-white/80 hover:bg-white/10">
            Voir le site ↗
          </Link>
          {session && (
            <button type="button" onClick={() => authClient.signOut()}
              className="w-full text-left px-3.5 py-2.5 rounded-lg text-[14.5px] font-medium text-white/80 hover:bg-white/10">
              Se déconnecter
            </button>
          )}
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col" inert={menuOuvert ? '' : undefined}>
        <header className="h-[60px] lg:h-[68px] shrink-0 bg-white border-b border-beige-dark flex items-center justify-between gap-3 px-3 sm:px-5 lg:px-8 box-border">
          <div className="flex items-center gap-2 min-w-0">
            <button
              ref={boutonMenu} type="button" onClick={() => setMenuOuvert(true)}
              aria-label="Ouvrir le menu" aria-expanded={menuOuvert} aria-controls="menu-admin"
              className="lg:hidden shrink-0 w-11 h-11 flex items-center justify-center rounded-lg text-terre hover:bg-beige-light"
            >
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <h1 className="font-serif text-lg text-terre truncate">{titre}</h1>
          </div>
          <div className="hidden lg:flex items-center gap-4">
            <Link to="/" className="text-[13px] text-olive font-semibold hover:underline">
              Voir le site ↗
            </Link>
            {session && (
              <div className="flex items-center gap-2 pl-4 border-l border-beige-dark">
                <div className="w-8 h-8 rounded-full bg-kaki-pale text-kaki flex items-center justify-center text-xs font-bold">
                  {session.user.name?.slice(0, 2).toUpperCase() || '?'}
                </div>
                <div>
                  <div className="text-[12.5px] font-semibold text-terre">{session.user.name}</div>
                  <div className="text-[11px] text-terre/60">{session.user.role}</div>
                </div>
                <button
                  type="button"
                  onClick={() => authClient.signOut()}
                  className="ml-2 text-[12px] text-terre/50 hover:text-ocre-dark"
                >
                  Se déconnecter
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 box-border">{children}</main>
      </div>
    </div>
  )
}
