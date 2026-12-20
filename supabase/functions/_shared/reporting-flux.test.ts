// Lancer : node --test supabase/functions/_shared/reporting-flux.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fluxDuMois, type Mouvement, rapprocher, type Vente } from './reporting-flux.ts'
import { messageAlerte } from './reporting-ventes.ts'

const vente = (reference: string, ttc: number, jour = '2026-11-05'): Vente => ({ reference, ttc, jour })
const m = (p: Partial<Mouvement>): Mouvement => ({ type: 'encaissement', reference: '#1', jour: '2026-11-05', montant: 1000, frais: 20, verseLe: '2026-11-09', ...p })
const lire = (ventes: Vente[], mouvements: Mouvement[], aujourdhui = '2026-12-01') => rapprocher('Shopify', '2026-11', ventes, mouvements, aujourdhui)
const pas = (r: ReturnType<typeof lire>) => Object.fromEntries(r.pas.map((p) => [p.cle, p.montant]))

test('le pont va de la vente au versement et retombe juste', () => {
  const r = lire(
    [vente('#1', 1000), vente('#2', 500, '2026-11-29'), vente('#1 remboursement 1', -300)],
    [
      m({}),
      m({ reference: '#0', jour: '2026-10-30', montant: 700, frais: 10 }), // vendu en octobre, versé en novembre
      m({ reference: '#2', jour: '2026-11-29', montant: 500, frais: 15, verseLe: null }), // pas encore versé
      m({ type: 'remboursement', montant: -300, frais: 0 }),
    ],
  )
  assert.deepEqual(pas(r), { vendu: 1500, avant: 700, attente: -500, encaisse: 1700, remboursements: -300, frais: -30, verse: 1370 })
  assert.deepEqual(r.ecarts, [])
})

test('un centime d’écart se voit sans alerter, deux alertent', () => {
  const un = lire([vente('#1', 1001)], [m({})])
  assert.equal(pas(un).ecart, -1)
  assert.deepEqual(un.ecarts.map((e) => e.alerte), [false])
  assert.equal(lire([vente('#1', 1002)], [m({})]).ecarts[0]?.alerte, true)
})

test('un encaissement du mois sans vente alerte : une vente manque peut-être à la déclaration', () => {
  const r = lire([], [m({ reference: '#9' })])
  assert.match(r.ecarts[0]?.message ?? '', /#9 : 10,00 € encaissés, aucune vente/)
  assert.equal(r.ecarts[0]?.alerte, true)
})

test('une vente jamais encaissée alerte après dix jours, pas avant', () => {
  assert.match(lire([vente('#1', 1000)], []).ecarts[0]?.message ?? '', /#1 : 10,00 € vendus, aucun encaissement/)
  assert.deepEqual(lire([vente('#1', 1000, '2026-11-28')], []).ecarts, [])
})

test('un remboursement qui ne concorde pas alerte', () => {
  const r = lire([vente('#1', 1000), vente('#1 remboursement 1', -300)], [m({}), m({ type: 'remboursement', montant: -200, frais: 0 })])
  assert.match(r.ecarts[0]?.message ?? '', /#1 : remboursement de 3,00 € dans les ventes, 2,00 € dans les encaissements/)
})

test('la page rassemble les ponts, les jours et ce que le récap compte', () => {
  const j = (jour: string, statut: string, nom: string) => ({
    jour, statut,
    lignes: [{ category_code: 'TLB1', tax_exclusive_amount: '10.00', tax_total: '2.00' }],
    detail: { shopify: { liste: [{ nom, ttc: 1200 }] }, sumup: null },
  })
  const f = fluxDuMois('2026-11', [j('2026-11-04', 'prete', '#1'), j('2026-11-05', 'a_verifier', '#2')],
    { shopify: [m({ montant: 1200, verseLe: '2026-11-09' })] }, null, '2026-12-01')
  assert.deepEqual(f.compte, { ht: 1000, tva: 200, hors: 0 })
  assert.equal(f.bloquees, 1)
  assert.deepEqual(f.jours.find((x) => x.jour === '2026-11-04')?.ventes, { shopify: 1200 })
  assert.deepEqual(f.jours.find((x) => x.jour === '2026-11-09')?.versements, { shopify: 1180 })
  assert.equal(f.sources[0]?.source, 'Shopify')
})

test('un encaissement d’un jour pas encore lu n’alerte pas', () => {
  const f = fluxDuMois('2026-11', [], { shopify: [m({ verseLe: null })] }, null, '2026-11-05')
  assert.deepEqual(f.sources[0]?.ecarts, [])
})

test('une journée à déposer n’envoie plus rien, mais son écart de versement alerte toujours', () => {
  const jours = [{ jour: '2026-12-03', statut: 'a_verifier', lignes: [], detail: { shopify: { liste: [{ nom: '#2', ttc: 1200 }] } } }]
  const alerte = (montant: number) => {
    const f = fluxDuMois('2026-12', jours, { shopify: [m({ reference: '#2', jour: '2026-12-03', montant })] }, null, '2026-12-20')
    assert.equal(f.bloquees, 1)
    return messageAlerte([], f.sources.flatMap((s) => s.ecarts).filter((x) => x.alerte).map((x) => x.message))
  }
  assert.equal(alerte(1200), null)
  assert.match(alerte(1000)?.texte ?? '', /- Shopify, #2 : 12,00 € vendus, 10,00 € encaissés\./)
})
