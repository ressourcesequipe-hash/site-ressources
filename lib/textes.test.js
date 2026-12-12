import test from 'node:test'
import assert from 'node:assert/strict'
import { decouper, estModifiable, normaliserChemin, validerTexte } from './textes.js'

test('les espaces de bord sont séparés du texte', () => {
  assert.deepEqual(decouper(' Produits par '), { avant: ' ', coeur: 'Produits par', apres: ' ' })
  assert.deepEqual(decouper('   '), { avant: '   ', coeur: '', apres: '' })
})

test('les chiffres et symboles seuls ne sont pas modifiables', () => {
  for (const t of ['2 013,8', '→', '%', '']) assert.equal(estModifiable(t), false)
  assert.equal(estModifiable('Être bénévole'), true)
})

test('une adresse a toujours sa barre finale', () => {
  assert.equal(normaliserChemin('/contact'), '/contact/')
  assert.equal(normaliserChemin('/'), '/')
})

test('les pages juridiques et les adresses invalides sont refusées', () => {
  const ok = { portee: '/contact/', original: 'Bonjour', valeur: 'Salut' }
  assert.equal(validerTexte(ok), null)
  assert.equal(validerTexte({ ...ok, portee: '*' }), null)
  assert.equal(validerTexte({ ...ok, portee: '/' }), null)
  assert.ok(validerTexte({ ...ok, portee: '/mentions-legales/' }))
  assert.ok(validerTexte({ ...ok, portee: 'contact' }))
  assert.ok(validerTexte({ ...ok, valeur: 'x'.repeat(3001) }))
  assert.ok(validerTexte({ ...ok, valeur: undefined }))
})
