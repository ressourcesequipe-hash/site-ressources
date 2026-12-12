import { useState } from 'react'

// Champ de mot de passe avec un bouton pour afficher ce qu'on tape.
//
// Masqué par défaut, et chaque champ a son propre état : afficher le nouveau
// mot de passe ne doit pas révéler l'ancien. `type="button"` est essentiel,
// sans lui le bouton enverrait le formulaire.
export default function ChampMotDePasse({ className = '', ...props }) {
  const [visible, setVisible] = useState(false)
  const libelle = visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        spellCheck={false}
        className={`${className} !pr-12`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={libelle}
        aria-controls={props.id}
        title={libelle}
        className="absolute inset-y-0 right-0 w-11 flex items-center justify-center rounded-r-lg text-terre/50 hover:text-terre focus-visible:outline focus-visible:outline-2 focus-visible:outline-ocre"
      >
        <svg
          viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
        >
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="2.8" />
          {visible && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  )
}
