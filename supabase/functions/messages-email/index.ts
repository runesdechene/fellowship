// messages-email : l'e-mail d'un message resté non lu, à ceux dont le push est éteint.
// Appelée toutes les 5 minutes par pg_cron (messages_lancer_emails), avec l'en-tête X-Push-Secret
// (le même secret que send-push). Elle lit messages_a_envoyer() : les membres qui ont des messages
// non lus depuis 15 minutes et n'ont pas déjà reçu d'e-mail depuis leur dernière lecture.
//
// Qui reçoit l'e-mail : chaque personne du membre (la personne elle-même, ou chaque membre de
// l'enseigne) qui n'a AUCUN appareil enregistré, ou qui a coupé la ligne « messages » du téléphone.
// emailed_at est posé après un essai, réussi ou non (au plus un essai par série) ; un envoi
// raté se lit dans les journaux, il ne se rejoue pas.
//
// Auth : verify_jwt = false (config.toml) — le secret d'en-tête remplace le JWT.
// Spec : docs/superpowers/specs/2026-12-02-notifications-messages-design.md.

import { APP_URL } from '../_shared/app-url.ts'
import { composeMessageEmail } from '../_shared/message-mail.ts'
import { getSupabaseAdmin } from '../_shared/supabase-admin.ts'

const SECRET = Deno.env.get('PUSH_TRIGGER_SECRET') ?? ''
// equipe.flw.sh : le seul domaine que la clé Resend a le droit d'envoyer (flw.sh renvoie 403, 02/11/2026).
const FROM = '"Fellowship" <messages@equipe.flw.sh>'

const db = getSupabaseAdmin()

// La personne, ou les membres de l'enseigne.
async function peopleOf(actorId: string): Promise<string[]> {
  const { data: actor } = await db.from('actors').select('kind').eq('id', actorId).maybeSingle()
  if (actor?.kind === 'person') return [actorId]
  const { data: members } = await db
    .from('memberships')
    .select('user_actor_id')
    .eq('entity_actor_id', actorId)
  return (members ?? []).map((row) => row.user_actor_id as string)
}

// Cette personne n'est pas prévenue sur un téléphone : pas d'appareil, ou la ligne coupée.
async function withoutPush(person: string): Promise<boolean> {
  const { data: user } = await db.from('users').select('push_muted').eq('actor_id', person).maybeSingle()
  if (!user || (user.push_muted as string[]).includes('messages')) return true
  const { count } = await db
    .from('push_subscriptions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', person)
  return (count ?? 0) === 0
}

async function send(to: string, mail: { subject: string; text: string; html: string }): Promise<boolean> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [to], ...mail }),
  })
  if (!response.ok) console.error('[messages-email] envoi raté', response.status, await response.text())
  return response.ok
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  if (!SECRET || req.headers.get('x-push-secret') !== SECRET) {
    return new Response('Unauthorized', { status: 401 })
  }

  // Daté d'AVANT la lecture des non-lus : un membre qui lit pendant l'envoi garde alors
  // emailed_at < last_read_at, et son prochain message pourra l'envoyer.
  const startedAt = new Date().toISOString()
  const { data: waiting, error } = await db.rpc('messages_a_envoyer')
  if (error) {
    console.error('[messages-email] lecture ratée', error.message)
    return new Response('error', { status: 500 })
  }

  for (const row of waiting ?? []) {
    const url = `${APP_URL}/messages/${row.conversation_id}?compte=${row.member_actor}`
    const mail = composeMessageEmail({
      authorName: row.author_name,
      title: row.title,
      unread: row.unread,
      url,
    })
    // Au plus un essai par série : un envoi raté (adresse refusée, limite de débit) se lit dans les
    // journaux, il ne renvoie pas toutes les 5 minutes l'e-mail aux autres membres de l'enseigne.
    try {
      for (const person of await peopleOf(row.member_actor)) {
        if (!(await withoutPush(person))) continue
        const { data } = await db.auth.admin.getUserById(person)
        const address = data.user?.email
        if (address) await send(address, mail)
      }
    } catch (failure) {
      console.error('[messages-email] ligne ratée', row.conversation_id, (failure as Error).message)
    }
    const { error: writeError } = await db
      .from('conversation_members')
      .update({ emailed_at: startedAt })
      .eq('conversation_id', row.conversation_id)
      .eq('actor_id', row.member_actor)
    if (writeError) console.error('[messages-email] emailed_at non posé', writeError.message)
  }
  return new Response('ok')
})
