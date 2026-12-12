// festivals-email : le mardi, à chaque exposant, les arrivées et son réseau en chiffres, puis les festivals
// ajoutés dans la semaine. Sans festival ajouté ni réseau qui bouge, rien ne part.
// Appelée par pg_cron (festivals_lancer_email), avec l'en-tête X-Push-Secret (le secret de
// send-push). Avec { test: "<adresse>" }, l'e-mail ne part qu'à cette personne,
// et son réseau est lu sur 14 jours : une semaine calme ne montrerait pas le bloc.
// Les destinataires et la désinscription sont ceux des Nouveautés (users.updates_email_off).
//
// Auth : verify_jwt = false (config.toml) — le secret d'en-tête remplace le JWT.

import { APP_URL } from '../_shared/app-url.ts'
import { composeFestivalsEmail, type NewFestival, type Person } from '../_shared/festivals-mail.ts'
import { getSupabaseAdmin } from '../_shared/supabase-admin.ts'
import { chunks } from '../_shared/update-mail.ts'
import { todayIso } from '../send-push/phrases/dates.ts'

const SECRET = Deno.env.get('PUSH_TRIGGER_SECRET') ?? ''
// equipe.flw.sh : le seul domaine que la clé Resend a le droit d'envoyer (flw.sh renvoie 403, 02/11/2026).
const FROM = '"Fellowship" <nouveautes@equipe.flw.sh>'
// La limite de l'envoi groupé de Resend.
const LOT = 100
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  if (!SECRET || req.headers.get('x-push-secret') !== SECRET) {
    return new Response('Unauthorized', { status: 401 })
  }
  // Un corps illisible n'est pas un envoi à tous.
  const body = (await req.json().catch(() => null)) as { test?: string | null } | null
  if (!body) return new Response('Bad request', { status: 400 })

  const db = getSupabaseAdmin()
  const today = todayIso()
  const { data: festivals, error } = await db
    .from('events')
    .select('name, city, start_date, end_date, slug, tags, image_url')
    .eq('is_private', false)
    .gte('created_at', daysAgo(7))
    .gte('end_date', today)
    .order('start_date')
    .order('id')
  if (error) return failed('lecture des festivals', error.message)

  const since = daysAgo(body.test ? 14 : 7)
  const { data: arrivals, error: arrivalsError } = await db
    .from('entities')
    .select('name:brand_name, avatar:avatar_url')
    .eq('type', 'exposant')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .order('actor_id')
  if (arrivalsError) return failed('lecture des arrivées', arrivalsError.message)
  const arrived = (arrivals as Person[]).filter(({ name }) => name?.trim())

  const { data: moves, error: movesError } = await db.rpc('email_reseau', { p_since: since })
  if (movesError) return failed('lecture du réseau', movesError.message)
  const networks = new Map(
    (moves as { token: string; pro: boolean; dates: number; people: Person[] }[]).map((row) => [row.token, row]),
  )

  const { data: people, error: peopleError } = await db.rpc('app_update_email_recipients')
  if (peopleError) return failed('lecture des destinataires', peopleError.message)
  const everyone = people as { email: string; token: string }[]
  const recipients = everyone.filter(({ email, token }) =>
    (!body.test || email === body.test) && (festivals.length > 0 || (networks.get(token)?.dates ?? 0) > 0))

  let sent = 0
  for (const [index, lot] of chunks(recipients, LOT).entries()) {
    const emails = lot.map(({ email, token }) => {
      const unsubscribeUrl =
        `${Deno.env.get('SUPABASE_URL')}/functions/v1/prospect-unsubscribe?t=${token}`
      const { pro, dates, people } = networks.get(token) ?? { pro: false, dates: 0, people: [] }
      const mail = composeFestivalsEmail({
        arrived, network: { people, dates }, festivals: festivals as NewFestival[], pro, today: new Date(),
        appUrl: APP_URL, unsubscribeUrl,
        imagesUrl: `${Deno.env.get('SUPABASE_URL')}/storage/v1/object/public/app-updates/email`,
      })
      return {
        from: FROM, to: [email], ...mail,
        subject: body.test ? `[Test] ${mail.subject}` : mail.subject,
        headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      }
    })
    const response = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
        'Content-Type': 'application/json',
        // Un second appel le même jour n'envoie pas deux fois ; un test se rejoue.
        ...(body.test ? {} : { 'Idempotency-Key': `festivals-${today}-${index}` }),
      },
      body: JSON.stringify(emails),
    })
    // Un lot refusé se lit dans les journaux et n'est jamais renvoyé : mieux vaut un manque qu'un doublon.
    if (response.ok) sent += lot.length
    else console.error('[festivals-email] lot', index, response.status, await response.text())
  }
  return Response.json({ sent, recipients: recipients.length })
})

function failed(step: string, message: string) {
  console.error('[festivals-email]', step, message)
  return new Response('error', { status: 500 })
}
