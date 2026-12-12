import { useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useLocation } from 'react-router-dom'
import { authClient } from '../lib/authClient'

// Demande d'un lien de réinitialisation, accessible sans session.
//
// L'écran ne dit jamais si l'adresse correspond à un compte : better-auth
// répond la même chose dans les deux cas, et le message ci-dessous aussi.
// Le lien reçu mène à DefinirMotDePasse, comme pour une invitation.

export default function MotDePasseOublie() {
  const location = useLocation()
  // L'adresse déjà saisie à la connexion est reprise, pour ne pas la retaper.
  const [email, setEmail] = useState(location.state?.email || '')
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const [demandeFaite, setDemandeFaite] = useState(false)

  async function soumettre(e) {
    e.preventDefault()
    setErreur(null)
    setEnvoi(true)
    let error
    try {
      ;({ error } = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: '/admin/definir-mot-de-passe',
      }))
    } catch {
      error = { status: 0 }
    }
    setEnvoi(false)

    if (error) {
      return setErreur(
        error.status === 429
          ? 'Trop de demandes en peu de temps. Attendez une minute, puis réessayez.'
          : "La demande n'a pas pu aboutir. Vérifiez votre connexion, puis réessayez."
      )
    }
    setDemandeFaite(true)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-beige-light px-4">
      <Helmet>
        <title>Mot de passe oublié — Back-office Ressources</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="w-full max-w-sm bg-white border border-beige-dark rounded-2xl p-8">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-lg bg-ocre flex items-center justify-center text-white font-serif font-bold">
            R
          </div>
          <div>
            <div className="font-semibold text-terre text-sm leading-tight">Ressources</div>
            <div className="text-[10.5px] text-terre/50 tracking-[0.08em] uppercase">Back-office</div>
          </div>
        </div>

        <h1 className="font-serif text-xl text-terre mb-2">Mot de passe oublié</h1>

        {demandeFaite ? (
          <p role="status" className="my-5 text-[13px] text-olive bg-kaki-pale/40 border border-olive/30 rounded-lg px-3.5 py-2.5 leading-relaxed">
            Si un compte existe avec cette adresse, un email vient de lui être envoyé. Le lien
            est valable 48 heures et ne sert qu{'’'}une fois. Pensez à regarder dans les
            courriers indésirables ; si rien n{'’'}arrive après dix minutes, recommencez.
          </p>
        ) : (
          <>
            <p className="text-[13px] text-terre/60 leading-relaxed mb-6">
              Indiquez l{'’'}adresse de votre compte. Vous recevrez un lien pour choisir un
              nouveau mot de passe.
            </p>
            <form onSubmit={soumettre} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-xs font-medium text-terre/60 mb-1.5">
                  Email
                </label>
                <input
                  id="email" type="email" required autoComplete="username"
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  disabled={envoi} className="input-field w-full"
                />
              </div>

              {erreur && <p role="alert" className="text-xs text-red-500 leading-relaxed">{erreur}</p>}

              <button type="submit" className="btn-ocre w-full" disabled={envoi}>
                {envoi ? 'Envoi…' : 'Recevoir le lien'}
              </button>
            </form>
          </>
        )}

        <Link to="/admin/connexion" className="block mt-5 text-center text-[13px] text-olive font-semibold hover:underline">
          Retour à la connexion
        </Link>
      </div>
    </div>
  )
}
