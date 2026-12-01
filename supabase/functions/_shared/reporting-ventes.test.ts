// Lancer : node --test supabase/functions/_shared/reporting-ventes.test.ts (Node retire les types seul).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { paysDeStand } from './reporting-stands.ts'
import { alerteARedire, cleVente, perdraitUneSource, premierJourARelire, dateDePaiement, echeanceDe, horsCartesCadeaux, journee, messageAlerte, messageVersements, horsTvaParPays, recapAEnvoyer, statutDeclaration, paysEffectif, statutApresEnvoi, ventesDuDetail, verifierCommande, type Commande } from './reporting-ventes.ts'

const commande = (c: Partial<Commande>): Commande => ({
  nom: '#1', lien: 'l', pays: 'FR', ttc: 3000, tva: 500, articles: 1, payee: true, ...c,
})

test('une carte cadeau vendue sort du montant, le reste de la commande reste', () => {
  assert.equal(horsCartesCadeaux(8000, [{ carteCadeau: true, ttc: 5000 }, { carteCadeau: false, ttc: 3000 }]), 3000)
  assert.equal(horsCartesCadeaux(5000, [{ carteCadeau: true, ttc: 5000 }]), 0)
})

test('l’e-mail du matin ne se répète pas, sauf à l’approche de l’échéance', () => {
  const jours = [{ jour: '2026-11-04' }] // échéance le 20/11
  assert.equal(alerteARedire('A', null, jours, '2026-11-10'), true) // premier envoi
  assert.equal(alerteARedire('B', 'A', jours, '2026-11-10'), true) // quelque chose a changé
  assert.equal(alerteARedire('A', 'A', jours, '2026-11-10'), false) // rien de neuf, échéance loin
  assert.equal(alerteARedire('A', 'A', jours, '2026-11-18'), true) // deux jours avant
  assert.equal(alerteARedire('A', 'A', jours, '2026-11-25'), true) // échéance passée
})

test('une commande française juste ne lève rien', () => {
  assert.deepEqual(verifierCommande(commande({})), [])
})

test('un produit sans TVA dans Shopify est signalé (le sweatshirt du 09/11)', () => {
  const [a] = verifierCommande(commande({ ttc: 25173, tva: 899, articles: 3 }))
  assert.match(a?.message ?? '', /TVA de 8,99 € au lieu de 41,96 €/)
})

test('un centime d’arrondi par article est toléré', () => {
  assert.deepEqual(verifierCommande(commande({ ttc: 25173, tva: 4194, articles: 3 })), [])
})

test('l’UE sous le seuil part à 20 %, l’export en TNT1 à 0 %', () => {
  const j = journee('2026-11-07', {
    shopify: [commande({ pays: 'RE', ttc: 12369, tva: 0 }), commande({ nom: '#2', pays: 'BE' }), commande({ nom: '#3' })],
    sumup: [{ code: 'T1', ttc: 1200 }],
  })
  assert.equal(j.statut, 'prete')
  assert.equal(j.lignes[0]?.tax_exclusive_amount, '60.00') // 30 € France + 30 € Belgique + 12 € SumUp, TTC
  assert.equal(j.lignes[0]?.tax_total, '12.00')
  assert.equal(j.lignes[1]?.category_code, 'TNT1')
  assert.equal(j.lignes[1]?.tax_exclusive_amount, '123.69')
  assert.equal(j.lignes[1]?.tax_total, '0.00')
  assert.equal(j.detail.shopify?.ttc, 3000 + 3000 + 12369)
  assert.equal(j.detail.shopify?.ventes, 3)
})

test('une source muette laisse le jour en attente', () => {
  assert.equal(journee('2026-11-07', { shopify: [commande({})], sumup: null }).statut, 'en_attente')
})

test('un jour sans vente est vide, un jour propre est prêt', () => {
  assert.equal(journee('2026-11-02', { shopify: [], sumup: [] }).statut, 'vide')
  assert.equal(journee('2026-11-02', { shopify: [commande({})], sumup: [] }).statut, 'prete')
})

test('un remboursement se déduit du total du jour', () => {
  const j = journee('2026-11-02', { sumup: [{ code: 'T1', ttc: 3000 }, { code: 'T2 remboursement', ttc: -1200 }] })
  assert.equal(j.statut, 'prete')
  assert.equal(j.lignes[0]?.tax_exclusive_amount, '15.00')
  assert.equal(j.lignes[0]?.tax_total, '3.00')
})

test('un total du jour négatif part tel quel : SuperPDP l’accepte (bac à sable, 09/11/2026)', () => {
  const j = journee('2026-11-02', { sumup: [{ code: 'T remboursement', ttc: -1200 }] })
  assert.equal(j.statut, 'prete')
  assert.equal(j.lignes[0]?.tax_total, '-2.00')
})

test('une vente facturée à un pro sort du total et n’alerte plus', () => {
  const ventes = { shopify: [commande({ nom: '#2', pays: 'RE', ttc: 12369, tva: 0 }), commande({})], sumup: [] }
  const j = journee('2026-11-07', ventes, new Set([cleVente('shopify', '#2')]))
  assert.equal(j.statut, 'prete')
  assert.equal(j.lignes[0]?.tax_total, '5.00')
  assert.equal(j.detail.shopify?.liste[0]?.facturee, true)
})

test('une journée se recalcule depuis les ventes qu’elle a gardées', () => {
  const j = journee('2026-11-07', { shopify: [commande({ nom: '#2' })], sumup: null })
  const ventes = ventesDuDetail(j.detail as Parameters<typeof ventesDuDetail>[0])
  assert.equal(ventes.sumup, null)
  assert.equal(journee('2026-11-07', ventes, new Set([cleVente('shopify', '#2')])).lignes.length, 0)
})

test('une TVA comptée sur un export bloque, pas son remboursement', () => {
  assert.equal(journee('2026-11-07', { shopify: [commande({ pays: 'CH', ttc: 3000, tva: 500 })] }).statut, 'a_verifier')
  assert.equal(journee('2026-11-07', { shopify: [commande({ pays: 'CH', ttc: -3000, tva: -500 })] }).statut, 'prete')
})

test('une réponse perdue ne se renvoie pas', () => {
  assert.equal(statutApresEnvoi(200), 'envoyee')
  assert.equal(statutApresEnvoi(422), 'refusee')
  assert.equal(statutApresEnvoi(500), 'inconnue')
  assert.equal(statutApresEnvoi(null), 'inconnue')
})

test('la TVA de Shopify ne se contrôle qu’une fois Shopify Tax actif', () => {
  const sansTva = { shopify: [commande({ tva: 0 })], sumup: [] }
  assert.equal(journee('2026-11-08', sansTva).statut, 'prete')
  assert.equal(journee('2026-11-10', sansTva).statut, 'a_verifier')
})

test('sans pays, seule une commande à 0 € passe', () => {
  assert.equal(verifierCommande(commande({ pays: null, ttc: 0, tva: 0 })).length, 0)
  assert.equal(verifierCommande(commande({ pays: null })).length, 1)
})

test('au-delà du seuil UE, la journée se bloque', () => {
  const ventes = { shopify: [commande({ pays: 'BE' })], sumup: [] }
  assert.equal(journee('2026-11-07', ventes, new Set(), true).statut, 'a_verifier')
})

test('un code postal d’outre-mer saisi avec France part en export, pas Monaco', () => {
  assert.equal(paysEffectif('FR', '97400'), 'FR-OUTRE-MER')
  assert.equal(paysEffectif('FR', '98800'), 'FR-OUTRE-MER')
  assert.equal(paysEffectif('FR', '98000'), 'FR')
  assert.equal(paysEffectif('FR', '75001'), 'FR')
  assert.equal(paysEffectif('BE', '97400'), 'BE')
  const j = journee('2026-11-07', { shopify: [commande({ pays: paysEffectif('FR', '97400'), tva: 0 })] })
  assert.equal(j.lignes[0]?.category_code, 'TNT1')
})

test('un stand se place d’après son GPS', () => {
  assert.equal(paysDeStand(46.8, 7.2), 'CH') // Fribourg
  assert.equal(paysDeStand(46.5, 6.4), 'CH') // Vaud
  assert.equal(paysDeStand(50.85, 4.35), 'BE') // Bruxelles
  assert.equal(paysDeStand(50.63, 3.06), null) // Lille
  assert.equal(paysDeStand(46.19, 6.24), null) // Annemasse
  assert.equal(paysDeStand(43.7, 7.3), null) // Nice
})

test('un stand à l’étranger part en TNT1, sur son HT, et se confirme', () => {
  const j = journee('2026-08-28', { sumup: [{ code: 'T1', ttc: 10810, pays: 'CH' }, { code: 'T2', ttc: 1200 }] })
  assert.equal(j.statut, 'a_verifier')
  assert.equal(j.lignes[0]?.category_code, 'TLB1')
  assert.equal(j.lignes[0]?.tax_total, '2.00')
  assert.equal(j.lignes[1]?.category_code, 'TNT1')
  assert.equal(j.lignes[1]?.tax_exclusive_amount, '108.10') // Suisse : le montant encaissé
})

test('l’échéance d’une décade (tableau 13 de la DGFiP)', () => {
  assert.equal(echeanceDe('2026-11-04'), '2026-11-20')
  assert.equal(echeanceDe('2026-02-15'), '2026-02-28')
  assert.equal(echeanceDe('2026-12-25'), '2027-01-10')
})

test('le dernier événement d’une déclaration fait foi', () => {
  const d = statutDeclaration({ start_period: '2026-11-01', end_period: '2026-11-10', events: [{ status_code: 'ppf:ereporting' }, { status_code: 'ppf:ereporting-rejected' }] })
  assert.deepEqual(d, { debut: '20261101', fin: '20261110', statut: 'ppf:ereporting-rejected' })
})

test('l’e-mail : rien à dire, rien d’envoyé', () => {
  assert.equal(messageAlerte([], [], [], true), null)
  const m = messageAlerte([{ jour: '2026-11-04', statut: 'a_verifier' }], ['SumUp'], [], true)
  assert.equal(m?.sujet, 'Fellowship E-Reporting : 2 choses à regarder')
  assert.match(m?.texte ?? '', /04\/11\/2026 : à vérifier \(à déposer avant le 20\/11\/2026\)/)
})

test('une journée restée ouverte est relue, même après un jour plus récent déjà parti', () => {
  assert.equal(premierJourARelire('2026-11-04', '2026-11-05', '2026-10-17'), '2026-11-04')
  assert.equal(premierJourARelire(null, '2026-11-05', '2026-10-17'), '2026-11-06') // rien d'ouvert avant
  assert.equal(premierJourARelire(null, null, '2026-10-17'), '2026-10-17') // rien n'est parti
  assert.equal(premierJourARelire('2026-09-30', null, '2026-10-17'), '2026-09-30') // plus vieux que la fenêtre
})

test('le remboursement d’une vente facturée à un pro sort aussi du total', () => {
  const j = journee('2026-11-07', { shopify: [commande({ nom: '#10 remboursement 1', ttc: -12000, tva: -2000 })] }, new Set([cleVente('shopify', '#10')]))
  assert.equal(j.lignes.length, 0)
  assert.equal(j.detail.shopify?.liste[0]?.facturee, true)
})

test('un jour qui a des ventes d’une source qu’on ne lit plus ne se réécrit pas', () => {
  const detail = { shopify: { ventes: 1 }, sumup: { ventes: 2 } }
  assert.equal(perdraitUneSource(detail, ['shopify']), true)
  assert.equal(perdraitUneSource(detail, ['shopify', 'sumup']), false)
  assert.equal(perdraitUneSource({ shopify: { ventes: 1 }, sumup: { ventes: 0 } }, ['shopify']), false)
})

test('un envoi que SuperPDP n’a pas traité (jeton, droits, débit) reste prêt', () => {
  for (const http of [401, 403, 429]) assert.equal(statutApresEnvoi(http), 'prete')
  assert.equal(statutApresEnvoi(408), 'inconnue')
})

test('une autre devise ou une référence en double bloquent', () => {
  const messages = (ventes: Parameters<typeof journee>[1]) => journee('2026-11-07', ventes).anomalies.map((a) => a.message).join()
  assert.match(messages({ shopify: [commande({ devise: 'CHF' })] }), /#1 : montant en CHF/)
  assert.match(messages({ sumup: [{ code: 'T1', ttc: 1200, devise: 'CHF' }] }), /T1 : montant en CHF/)
  assert.match(messages({ sumup: [{ code: 'T1', ttc: 1200 }, { code: 'T1', ttc: 1200 }] }), /T1 apparaît deux fois/)
  assert.equal(messages({ shopify: [commande({ devise: 'EUR' })] }), '')
})

test('une vente compte au jour de son premier paiement réussi', () => {
  const t = (kind: string, status: string, processedAt: string) => ({ kind, status, processedAt })
  assert.equal(dateDePaiement([t('SALE', 'FAILURE', '2026-11-01'), t('AUTHORIZATION', 'SUCCESS', '2026-11-02'),
    t('CAPTURE', 'SUCCESS', '2026-11-05'), t('SALE', 'SUCCESS', '2026-11-04'), t('REFUND', 'SUCCESS', '2026-11-03')]), '2026-11-04')
  assert.equal(dateDePaiement([]), null) // une commande à 0 €, ou pas encore payée
})

test('l’e-mail au comptable ne porte que les versements, avec leurs totaux', () => {
  const m = messageVersements('2026-11', [{ source: 'Shopify', nombre: 13, net: 347198 }, { source: 'SumUp', nombre: 1, net: 3865 }])
  assert.equal(m.sujet, 'Runes de Chêne : versements Shopify et SumUp de novembre 2026')
  assert.match(m.texte, /exports des versements de novembre 2026 :\n- Shopify : 13 versements, 3\s471,98 € nets\n- SumUp : 1 versement, 38,65 € net\n\nLes dates/)
  assert.doesNotMatch(m.texte, /HT|TVA|ventes/)
  assert.match(messageVersements('2026-10', [{ source: 'SumUp', nombre: 2, net: 100 }], 'Une précision.').texte, /d’octobre 2026[\s\S]*\n\nUne précision\.\n\nLes dates/)
})

test('le récap automatique part dès le 11, se retente, et ne part jamais deux fois', () => {
  assert.equal(recapAEnvoyer('2026-11', '2026-12-10', null), false)
  assert.equal(recapAEnvoyer('2026-11', '2026-12-11', null), true)
  assert.equal(recapAEnvoyer('2026-11', '2026-12-14', null), true) // le 11 a échoué
  assert.equal(recapAEnvoyer('2026-11', '2026-12-11', '2026-11-01'), false) // déjà parti, à la main ou non
  assert.equal(recapAEnvoyer('2026-11', '2026-12-11', '2026-10-01'), true)
})


test('l’intro écrite remplace le « Bonjour », la phrase du mois reste', () => {
  const releves = [{ source: 'SumUp', nombre: 1, net: 100 }]
  assert.match(messageVersements('2026-11', releves, null, 'Salut Marc,\nJ’espère que tu vas bien.').texte, /^Salut Marc,\nJ’espère que tu vas bien\.\nVoici en pièces jointes/)
  assert.match(messageVersements('2026-11', releves, null, null).texte, /^Bonjour,\nVoici/)
})

test('le résumé hors TVA française additionne par pays, remboursements déduits (novembre 2026)', () => {
  const o = (nom: string, pays: string, ttc: number) => commande({ nom, pays, ttc, tva: 0 })
  const jours = [
    journee('2026-11-02', { shopify: [o('#1984 remboursement 1', 'CH', -3800)] }),
    journee('2026-11-07', { shopify: [o('#1997', 'RE', 12369), o('#1', 'FR', 3000), o('#2', 'BE', 3000)] }),
    journee('2026-11-10', { shopify: [o('#2003', 'CH', 17721), o('#2003 remboursement 1', 'CH', -4336)] }),
    journee('2026-11-24', { shopify: [o('#2019', 'CH', 20739), o('#2025', 'CH', 10384), o('#3', 'CH', 999)] }, new Set([cleVente('shopify', '#3')])),
  ]
  const resume = horsTvaParPays(jours)
  assert.deepEqual(resume, [{ pays: 'CH', montant: 40708 }, { pays: 'RE', montant: 12369 }])
  const { texte } = messageVersements('2026-11', [], 'Ma note.', null, resume)
  assert.match(texte, /Ma note\.\n\nVentes sans TVA française de novembre 2026, remboursements déduits :\n- Suisse \(CH\) : 407,08 €\n- La Réunion \(RE\) : 123,69 €\nTotal sans TVA française, novembre 2026 : 530,77 €\n\nLes dates/)
  // Un stand en Belgique : son HT, comme dans la déclaration.
  assert.deepEqual(horsTvaParPays([journee('2026-08-28', { sumup: [{ code: 'T', ttc: 12100, pays: 'BE' }] })]), [{ pays: 'BE', montant: 10000 }])
  assert.doesNotMatch(messageVersements('2026-11', [], null, null, []).texte, /sans TVA/)
  assert.match(messageVersements('2026-10', [], null, null, null).texte, /sans TVA française d’octobre 2026 : mois lu en partie, à compléter\./)
})

test('la conclusion écrite ferme le message ; vide, rien ne s’ajoute', () => {
  const { texte } = messageVersements('2026-11', [], null, null, [], 'Bonne journée,\nUriel')
  assert.match(texte, /de quelques jours\.\n\nBonne journée,\nUriel$/)
  assert.match(messageVersements('2026-11', [], null, null, []).texte, /de quelques jours\.$/)
})
