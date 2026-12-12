// Interrupteur du mode édition. Il ne donne aucun droit : il dit seulement
// quel affichage charger. C'est l'API qui vérifie la session et le rôle.
// Gardé pour l'onglet en cours, il s'éteint à sa fermeture.

const CLE = 'ressources-mode-edition'

export function modeEditionActif() {
  try { return sessionStorage.getItem(CLE) === '1' } catch { return false }
}

export function activerModeEdition() {
  sessionStorage.setItem(CLE, '1')
  window.location.assign('/')
}

export function quitterModeEdition() {
  sessionStorage.removeItem(CLE)
  window.location.assign('/admin/')
}
