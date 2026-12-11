/**
 * QUOI     — charge la page Prospection : les réponses qui attendent, le lot du jour préparé par le
 *            Prospecteur, les relances, les réponses à ranger et ce qu'il reste à contacter.
 * POURQUOI — la page du matin dit tout d'un coup (Uriel, 11/12/2026) ; `reload` relance après un envoi.
 */
import { useCallback, useEffect, useState } from 'react'
import { awaitingReply } from '@/lib/prospection'
import { must, supabase } from '@/lib/supabase'

interface Who {
  name: string | null
  brand: string | null
}

export interface Reply extends Who {
  prospect_id: string
  body_text: string
  at: string
}

export interface Draft extends Who {
  id: string
  prospect_id: string
  template_id: string | null
  subject: string
  body: string
  email: string | null
  source: string | null
  activity: string | null
  city: string | null
  gender: string | null
}

export interface LotTemplate {
  id: string
  name: string
  subject: string
  body: string
  body_feminine: string | null
}

export interface Relance extends Who {
  id: string
  contacted_on: string | null
}

export interface Prospection {
  replies: Reply[]
  drafts: Draft[]
  templates: LotTemplate[]
  relances: Relance[]
  unclassified: number
  left: number
}

async function loadProspection(): Promise<Prospection> {
  const [messages, drafts, templates, relances, unclassified, left] = await Promise.all([
    // shortcut: les 500 derniers messages suffisent à trouver les réponses en attente ; une RPC au-delà.
    supabase
      .from('prospect_messages')
      .select(
        'prospect_id, direction, body_text, created_at, prospects!prospect_messages_prospect_id_fkey(name, brand)',
      )
      .not('prospect_id', 'is', null)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(500),
    supabase
      .from('prospect_brouillons')
      .select(
        'id, prospect_id, template_id, subject, body, prospects(name, brand, email, source, activity, city, gender)',
      )
      .order('created_at')
      .order('id'),
    supabase
      .from('prospect_templates')
      .select('id, name, subject, body, body_feminine')
      .eq('kind', 'premier_contact')
      .is('archived_at', null)
      .order('name'),
    supabase
      .from('prospects')
      .select('id, name, brand, contacted_on')
      .eq('a_relancer', true)
      .order('contacted_on', { nullsFirst: true })
      .order('id'),
    supabase.rpc('admin_prospects_non_classes'),
    supabase
      .from('prospects')
      .select('id', { count: 'exact', head: true })
      .not('email', 'is', null)
      .is('contacted_on', null)
      .is('unsubscribed_at', null)
      .is('user_id', null),
  ])
  if (left.error) throw new Error(left.error.message)
  const waiting = awaitingReply(
    must(messages).flatMap((m) => (m.prospect_id ? [{ ...m, prospect_id: m.prospect_id }] : [])),
  )
  return {
    replies: waiting.map((m) => ({
      prospect_id: m.prospect_id,
      body_text: m.body_text,
      at: m.created_at,
      name: m.prospects?.name ?? null,
      brand: m.prospects?.brand ?? null,
    })),
    drafts: must(drafts).map(({ prospects, ...d }) => ({
      ...d,
      name: prospects.name ?? null,
      brand: prospects.brand ?? null,
      email: prospects.email ?? null,
      source: prospects.source ?? null,
      activity: prospects.activity ?? null,
      city: prospects.city ?? null,
      gender: prospects.gender ?? null,
    })),
    templates: must(templates),
    relances: must(relances),
    unclassified: must(unclassified).length,
    left: left.count ?? 0,
  }
}

export function useProspection() {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<{ data: Prospection | null; error: string | null }>({
    data: null,
    error: null,
  })
  useEffect(() => {
    let cancelled = false
    async function run() {
      try {
        const data = await loadProspection()
        if (cancelled) return
        setState({ data, error: null })
      } catch (error) {
        if (cancelled) return
        setState({
          data: null,
          error: error instanceof Error ? error.message : 'Chargement impossible',
        })
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [version])
  const reload = useCallback(() => {
    setVersion((v) => v + 1)
  }, [])
  return { ...state, reload }
}
