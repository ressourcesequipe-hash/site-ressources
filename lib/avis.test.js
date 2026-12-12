// node --test lib/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validerAvis, versAvisPublic, moyenne, lienAvis, libelleMois, URL_AVIS } from './avis.js'

const bon = { profil: 'acheteur', note: 4, message: 'Très bon accueil, merci.' }

test('un avis minimal est accepté, et non publiable par défaut', () => {
  const r = validerAvis(bon)
  assert.equal(r.ok, true)
  assert.equal(r.valeurs.publiable, false)
})

test('les saisies invalides sont refusées', () => {
  for (const faux of [{ note: 0 }, { note: 6 }, { note: 3.5 }, { profil: 'x' }, { message: 'ok' }, { message: 'a'.repeat(1501) }, { email: 'pas-un-email' }]) {
    assert.equal(validerAvis({ ...bon, ...faux }).ok, false, JSON.stringify(faux).slice(0, 40))
  }
})

test('un visiteur ne peut pas publier lui-même son avis', () => {
  const { valeurs } = validerAvis({ ...bon, statut: 'publie', reponse: 'x', publieLe: '2026-01-01', publiable: 'oui' })
  assert.equal('statut' in valeurs || 'reponse' in valeurs || 'publieLe' in valeurs, false)
  assert.equal(valeurs.publiable, false)
})

test("l'email et la référence ne sortent jamais sur le site", () => {
  const p = versAvisPublic({ ...bon, id: 1, email: 'a@b.fr', reference: 'ABC', empreinteIp: 'z' })
  for (const cle of ['id', 'email', 'reference', 'empreinteIp']) assert.equal(cle in p, false)
})

test('moyenne, mois et lien', () => {
  assert.equal(moyenne([]), null)
  assert.equal(moyenne([{ note: 5 }, { note: 4 }, { note: 4 }]), 4.3)
  assert.equal(libelleMois('2026-12'), 'décembre 2026')
  assert.equal(lienAvis(), URL_AVIS)
  assert.equal(lienAvis({ profil: 'acheteur', reference: ' K7 ' }), URL_AVIS + '?p=acheteur&r=K7')
})
