import { useState } from 'react'
import { Champ, classeSaisie } from './Formulaire'
import { PROFILS, lienAvis } from '../../../lib/avis.js'

// Le lien à envoyer (SMS, email, WhatsApp) et la carte à remettre avec
// l'appareil. Les boutons ouvrent l'application de la personne avec un message
// prêt : rien ne part tout seul, et aucune adresse n'est enregistrée.

const REMERCIEMENTS = {
  acheteur: 'merci pour votre achat chez Ressources Recyclerie.',
  beneficiaire: 'nous espérons que votre appareil vous rend service.',
  donateur: 'merci pour votre don à Ressources Recyclerie.',
  atelier: "merci d'avoir participé à notre atelier.",
}

// Le QR code mène toujours à l'adresse nue : une carte imprimée sert à tous.
async function imageQr() {
  const { default: QRCode } = await import('qrcode')
  return QRCode.toDataURL(lienAvis(), {
    width: 1000, margin: 4, errorCorrectionLevel: 'M', color: { dark: '#2D2416', light: '#FFFFFF' },
  })
}

function planche(image) {
  const carte = `<div class="carte"><img src="${image}" alt=""><div>
<h1>Votre avis nous aide</h1>
<p>Scannez ce code : une minute suffit, sans créer de compte.</p>
<p class="lien">ressourcesrecyclerie.fr/avis</p>
<p class="nom">Ressources Recyclerie</p></div></div>`
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Cartes avis Ressources</title><style>
@page{size:A4;margin:12mm 20mm}
*{box-sizing:border-box}
body{margin:0;font-family:Lato,Arial,sans-serif;color:#2D2416}
main{display:grid;grid-template-columns:85mm 85mm;grid-auto-rows:54mm;width:170mm}
.carte{display:flex;align-items:center;gap:2mm;padding:4mm;border:.2mm dashed #bbb;break-inside:avoid}
img{width:38mm;height:38mm;flex:none}
h1{font:700 13pt/1.15 Georgia,serif;margin:0 0 2mm}
p{font-size:8pt;line-height:1.35;margin:0 0 2mm}
.lien{font-weight:700;font-size:7pt}
.nom{color:#8a6420;margin:0}
</style></head><body><main>${carte.repeat(10)}</main></body></html>`
}

export default function PartagerLienAvis({ plein, contour }) {
  const [profil, setProfil] = useState('')
  const [reference, setReference] = useState('')
  const [info, setInfo] = useState(null)

  const lien = lienAvis({ profil, reference })
  const texte = `Bonjour, ${REMERCIEMENTS[profil] || 'merci pour votre visite chez Ressources Recyclerie.'} Votre avis nous aiderait beaucoup, cela prend une minute : ${lien}`

  async function copier(valeur, quoi) {
    try {
      await navigator.clipboard.writeText(valeur)
      setInfo(`${quoi} copié.`)
    } catch {
      setInfo('La copie a été bloquée : sélectionnez le lien à la main.')
    }
  }

  async function telecharger() {
    const a = document.createElement('a')
    a.href = await imageQr()
    a.download = 'qr-code-avis-ressources.png'
    a.click()
  }

  async function imprimer() {
    // Ouverte avant l'attente : après, le navigateur la prendrait pour une
    // fenêtre publicitaire et la bloquerait.
    const f = window.open('', '_blank')
    if (!f) {
      setInfo("Le navigateur a bloqué la fenêtre d'impression. Autorisez-la pour ce site, puis réessayez.")
      return
    }
    f.document.write(planche(await imageQr()))
    f.document.close()
    await Promise.all([...f.document.images].map((i) => i.decode().catch(() => {})))
    f.print()
  }

  return (
    <section className="bg-white border border-beige-dark rounded-2xl p-5">
      <h2 className="font-serif text-lg text-terre">Demander un avis</h2>
      <p className="mt-1 text-[13px] text-terre/70">
        Envoyez ce lien, ou remettez une carte avec l'appareil. Proposez-le à tout le monde, pas
        seulement aux personnes satisfaites.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Champ label="Pour qui ?">
          <select aria-label="Pour qui ?" value={profil} onChange={(e) => setProfil(e.target.value)} className={classeSaisie()}>
            <option value="">Tout le monde</option>
            {PROFILS.filter((p) => p.cle !== 'autre').map((p) => (
              <option key={p.cle} value={p.cle}>{p.libelle}</option>
            ))}
          </select>
        </Champ>
        <Champ label="Référence de l'appareil (facultatif)">
          <input aria-label="Référence de l'appareil" value={reference} maxLength={30}
            onChange={(e) => setReference(e.target.value)} className={classeSaisie()} />
        </Champ>
      </div>

      <p className="mt-4 rounded-lg bg-beige-light px-3.5 py-2.5 text-[13px] text-terre break-all select-all">{lien}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={plein} onClick={() => copier(lien, 'Lien')}>Copier le lien</button>
        <button type="button" className={contour} onClick={() => copier(texte, 'Message')}>Copier un message tout prêt</button>
        <a className={contour} href={`mailto:?subject=${encodeURIComponent('Votre avis sur Ressources Recyclerie')}&body=${encodeURIComponent(texte)}`}>Email</a>
        <a className={contour} href={`sms:?&body=${encodeURIComponent(texte)}`}>SMS</a>
        <a className={contour} href={`https://wa.me/?text=${encodeURIComponent(texte)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-beige-dark pt-4">
        <button type="button" className={contour} onClick={imprimer}>Imprimer 10 cartes avec QR code</button>
        <button type="button" className={contour} onClick={telecharger}>Télécharger le QR code</button>
      </div>
      <p className="mt-2 min-h-[18px] text-[12.5px] text-olive" role="status">{info}</p>
    </section>
  )
}
