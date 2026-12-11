// stripe-checkout-session : crée une session Stripe Checkout pour souscrire au plan Pro
// d'une entité, avec trial 14j (30j si filleul parrainé) et Stripe Tax. Retourne l'URL Checkout à laquelle
// rediriger l'utilisateur.
//
// Auth : verify_jwt = true côté config.toml → la gateway Supabase valide déjà le JWT.
// Authz : vérification côté DB via is_entity_owner(entity_actor_id) : le propriétaire seul.
// Spec : docs/superpowers/specs/2026-05-28-stripe-mvp-design.md §3.2.

import { createClient } from 'jsr:@supabase/supabase-js@2'
import { getStripe } from '../_shared/stripe.ts'
import { getSupabaseAdmin } from '../_shared/supabase-admin.ts'
import { APP_URL } from '../_shared/app-url.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { syncCustomerBilling, validSiren } from '../_shared/billing.ts'

// Deux formules annuelles depuis le 11/12/2026 : les abonnements mensuels en cours courent encore.
const PRICES = {
  eclaireur: Deno.env.get('STRIPE_PRICE_ECLAIREUR')!,
  conquerant: Deno.env.get('STRIPE_PRICE_CONQUERANT')!,
}

interface Body {
  entityId: string
  formule?: 'eclaireur' | 'conquerant'
  legalName?: string
  siren?: string | null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  try {
    // App URL pour les redirects : on prend l'Origin de la requête (= URL d'où vient
    // le clic, marche en local et en prod sans secret). À défaut, l'adresse du site.
    const origin = req.headers.get('Origin') ?? req.headers.get('Referer')?.replace(/\/$/, '') ?? APP_URL
    const appUrl = origin.replace(/\/$/, '')

    // User context via JWT (verify_jwt déjà passé par la gateway).
    const authHeader = req.headers.get('Authorization') ?? ''
    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    )
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ error: 'unauthorized' }, 401)

    const body = (await req.json()) as Body
    if (!body.entityId) {
      return json({ error: 'invalid_body' }, 400)
    }

    // Le propriétaire seul paie : can_act_as accepterait n'importe quel membre.
    const { data: isOwner, error: ownerErr } = await userClient
      .rpc('is_entity_owner', { target_entity: body.entityId })
    if (ownerErr) {
      console.error('[checkout-session] is_entity_owner error', ownerErr)
      return json({ error: 'authz_failed' }, 500)
    }
    if (!isOwner) return json({ error: 'forbidden' }, 403)

    // Lecture entité via admin (bypass RLS pour lire stripe_customer_id même si plan='free').
    const admin = getSupabaseAdmin()
    const { data: entity, error: entityErr } = await admin
      .from('entities')
      .select('actor_id, stripe_customer_id, stripe_subscription_id, brand_name, subscription_status, legal_name, siren, billing_no_siren')
      .eq('actor_id', body.entityId)
      .maybeSingle()
    if (entityErr || !entity) {
      console.error('[checkout-session] entity lookup error', entityErr)
      return json({ error: 'entity_not_found' }, 404)
    }

    // Le body apporte-t-il des infos de facturation ? (modale checkout = SIREN seul).
    // Si NON (clic direct « déjà renseigné »), on ne touche À RIEN de stocké — sinon on
    // écraserait le SIREN avec du vide (bug : la modale rouvrait à chaque clic).
    const hasBodyBilling = body.siren !== undefined || body.legalName !== undefined
    const bodySiren = (body.siren ?? '').replace(/\D/g, '') || null

    // Valeurs effectives pour Stripe : ce que le body fournit, sinon le déjà-stocké.
    const e = entity as typeof entity & { legal_name?: string | null; siren?: string | null; billing_no_siren?: boolean | null }
    const effSiren = hasBodyBilling ? bodySiren : (e.siren ?? null)
    const effLegalName = (body.legalName ?? '').trim() || e.legal_name || entity.brand_name || ''

    // Si déjà un sub actif/trialing/past_due, on signale au client de rediriger
    // vers le portail. 200 (pas 409) pour que supabase.functions.invoke laisse
    // passer le body au lieu de throw une FunctionsHttpError.
    if (entity.subscription_status && ['active', 'trialing', 'past_due'].includes(entity.subscription_status)) {
      return json({ portal: true, reason: 'already_subscribed' }, 200)
    }

    // Pas d'abonnement sans SIREN, sauf entreprise étrangère (Uriel, 09/11/2026).
    // 200, comme ci-dessus : le client lit la réponse et ouvre la fenêtre de facturation.
    const abroad = e.billing_no_siren === true
    if (!abroad && !validSiren(effSiren ?? '')) return json({ billing_required: true }, 200)

    const stripe = getStripe()

    // Un abonnement resté en plan (impayé au bout des relances, premier paiement jamais abouti,
    // essai fini sans carte) ne donne plus le Pro mais vit encore chez Stripe : on le ferme avant
    // d'en ouvrir un neuf, sinon l'enseigne en aurait deux.
    if (entity.stripe_subscription_id && ['unpaid', 'incomplete', 'paused'].includes(entity.subscription_status ?? '')) {
      await stripe.subscriptions.cancel(entity.stripe_subscription_id)
    }

    // Persistance : UNIQUEMENT les champs réellement fournis par le body. La raison sociale
    // n'est PAS persistée ici (Stripe la collecte au checkout → recopiée via le webhook).
    if (hasBodyBilling) {
      const update: Record<string, unknown> = { siren: bodySiren }
      if (body.legalName !== undefined) update.legal_name = (body.legalName ?? '').trim() || null
      await admin.from('entities').update(update).eq('actor_id', entity.actor_id)
    }

    // Récupère ou crée le Customer Stripe pour cette entité.
    let customerId = entity.stripe_customer_id
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: effLegalName || entity.brand_name || undefined,
        metadata: { entity_actor_id: entity.actor_id },
      })
      customerId = customer.id
      await admin
        .from('entities')
        .update({ stripe_customer_id: customerId })
        .eq('actor_id', entity.actor_id)
    }

    // Synchronise le SIREN (custom field) + un nom de base sur le Customer Stripe.
    // Le nom définitif sera celui collecté au Checkout (customer_update[name]=auto).
    await syncCustomerBilling(stripe, customerId, { legalName: effLegalName || entity.brand_name || '', siren: effSiren })

    // Parrainage : le filleul parrainé (rattachement en attente, cadeau non encore consommé)
    // bénéficie d'un essai de 30 jours au lieu de 14. Pas de coupon (qui buggerait sur l'annuel).
    const { data: pendingRef } = await admin
      .from('referrals')
      .select('id')
      .eq('filleul_entity_id', entity.actor_id)
      .eq('status', 'attributed')
      .eq('filleul_gift_granted', false)
      .maybeSingle()
    // Un seul essai par enseigne (Uriel, 19/10/2026) : un client Stripe qui a déjà eu un
    // abonnement, quel qu'en soit l'état, se réabonne sans essai. Stripe fait foi, pas notre base.
    const earlier = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 1 })
    const trialDays = earlier.data.length > 0 ? 0 : pendingRef ? 30 : 14

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: PRICES[body.formule === 'conquerant' ? 'conquerant' : 'eclaireur'], quantity: 1 }],
      subscription_data: {
        ...(trialDays > 0 && { trial_period_days: trialDays }),
        metadata: { entity_actor_id: entity.actor_id, paid_by_user: user.id },
      },
      automatic_tax: { enabled: true },
      // ⚠️ tax_id_collection EXIGE customer_update[name]='auto' pour un Customer existant
      // (sinon Stripe renvoie 500). Le champ nom au Checkout est pré-rempli avec la raison
      // sociale déjà posée par syncCustomerBilling → elle est conservée si l'utilisateur confirme.
      customer_update: { name: 'auto', address: 'auto' },
      // Un Français en franchise de TVA n'a pas de numéro : on ne l'exige que d'une entreprise étrangère.
      tax_id_collection: { enabled: true, required: abroad ? 'if_supported' : 'never' },
      // Programme Founder Friends (v0.7.174) : autorise la saisie d'un code promo
      // au Checkout (ex: RUNE-2026 = 100% off pendant 2 mois). CB requise quand même.
      allow_promotion_codes: true,
      success_url: `${appUrl}/pro?statut=succes&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/pro`,
      metadata: { entity_actor_id: entity.actor_id, paid_by_user: user.id },
    })

    return json({ url: session.url })
  } catch (err) {
    console.error('[checkout-session] internal error', err)
    return json({ error: 'internal_error' }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
