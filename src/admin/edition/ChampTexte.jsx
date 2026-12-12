import { useLayoutEffect, useRef } from 'react'
import { LONGUEUR_MAX } from '../../../lib/textes.js'

// Un texte du site, modifiable sur place. Enregistré quand on clique ailleurs
// ou avec Entrée ; Échap annule.
//
// React ne gère pas le contenu du champ (rien entre les balises) : le
// navigateur y écrit directement, et les deux se contrediraient.
export default function ChampTexte({ valeur, avant, apres, onEnregistrer, onActif }) {
  const ref = useRef(null)

  useLayoutEffect(() => { ref.current.textContent = valeur }, [valeur])

  const lire = () => ref.current.textContent.replace(/\s+/g, ' ').trim()

  async function terminer() {
    onActif(false)
    const saisie = lire()
    if (saisie === valeur) {
      ref.current.textContent = valeur
      return
    }
    // En cas d'échec, la saisie reste à l'écran : elle n'est pas perdue.
    const resultat = await onEnregistrer(saisie)
    if (resultat !== null && ref.current) ref.current.textContent = resultat
  }

  function touche(e) {
    // Les boutons et les menus du site ont leurs propres raccourcis clavier.
    e.stopPropagation()
    if (e.key === 'Enter') {
      e.preventDefault()
      ref.current.blur()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      ref.current.textContent = valeur
      ref.current.blur()
    } else if (e.key === ' ' && ref.current.closest('button, summary')) {
      // Dans un bouton, la barre d'espace clique au lieu d'écrire.
      e.preventDefault()
      document.execCommand('insertText', false, ' ')
    }
  }

  function coller(e) {
    e.preventDefault()
    const texte = e.clipboardData.getData('text/plain').replace(/\s+/g, ' ').slice(0, LONGUEUR_MAX)
    document.execCommand('insertText', false, texte)
  }

  return (
    <>
      {avant}
      <span
        ref={ref}
        data-texte=""
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        tabIndex={0}
        spellCheck
        title="Cliquez pour modifier. Entrée pour valider, Échap pour annuler."
        onFocus={() => onActif(true)}
        onBlur={terminer}
        onKeyDown={touche}
        onPaste={coller}
      />
      {apres}
    </>
  )
}
