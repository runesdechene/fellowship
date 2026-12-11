/**
 * QUOI     — charge la page Prospection : les réponses qui attendent, le lot du jour préparé par le
 *            Prospecteur, les relances, les réponses à ranger et ce qu'il reste à contacter.
 * POURQUOI — la page du matin dit tout d'un coup (Uriel, 11/12/2026) ; `reload` relance après un envoi.
 */
import { useCallback, useEffect, useState } from 'react'
import { addDays } from '@/lib/dates'
import { fillDraft } from '@/lib/prospect-template'
import { awaitingReply, progressOf } from '@/lib/prospection'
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
  retouche_le: string | null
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
  prospect_id: string
  dernier_envoi: string | null
}

export interface Sent extends Who {
  id: string
  prospect_id: string
  at: string
  delivery: string | null
  template: string | null
  etat: string | null
}

export interface Prospection {
  replies: Reply[]
  drafts: Draft[]
  templates: LotTemplate[]
  relances: Relance[]
  recent: Sent[]
  progress: ReturnType<typeof progressOf>
  unclassified: number
}

async function loadProspection(): Promise<Prospection> {
  const [messages, drafts, templates, suivi, recent, unclassified] = await Promise.all([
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
        'id, prospect_id, template_id, subject, body, retouche_le, prospects(name, brand, email, source, activity, city, gender)',
      )
      .order('created_at')
      .order('id'),
    supabase
      .from('prospect_templates')
      .select('id, name, subject, body, body_feminine')
      .eq('kind', 'premier_contact')
      .is('archived_at', null)
      .order('name'),
    // shortcut: tous les prospects d'un coup (quelques centaines) ; une RPC qui compte au-delà de 1 000.
    supabase
      .from('prospect_suivi')
      .select('prospect_id, name, brand, envois, dernier_envoi, etat')
      .order('dernier_envoi')
      .order('prospect_id'),
    supabase
      .from('prospect_messages')
      .select(
        'id, prospect_id, created_at, sent_at, delivery, prospect_templates(name), prospects!prospect_messages_prospect_id_fkey(name, brand)',
      )
      .eq('direction', 'out')
      .not('prospect_id', 'is', null)
      .gte('created_at', addDays(new Date(), -7).toISOString())
      .order('created_at', { ascending: false })
      .order('id', { ascending: false }),
    supabase.rpc('admin_prospects_non_classes'),
  ])
  const live = must(templates)
  const states = must(suivi)
  const etatOf = new Map(states.map((row) => [row.prospect_id, row.etat]))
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
    drafts: must(drafts).map(({ prospects, ...d }) => {
      const prospect = {
        name: prospects.name ?? null,
        brand: prospects.brand ?? null,
        email: prospects.email ?? null,
        source: prospects.source ?? null,
        activity: prospects.activity ?? null,
        city: prospects.city ?? null,
        gender: prospects.gender ?? null,
      }
      // Un brouillon intact suit la version actuelle de son modèle ; retouché, il garde son texte.
      const template = live.find((t) => t.id === d.template_id)
      const text = !d.retouche_le && template ? fillDraft(template, prospect) : d
      return { ...d, ...prospect, subject: text.subject, body: text.body }
    }),
    templates: live,
    relances: states.flatMap((row) =>
      row.etat === 'a_relancer' && row.prospect_id
        ? [{ ...row, prospect_id: row.prospect_id }]
        : [],
    ),
    recent: must(recent).flatMap((m) =>
      m.prospect_id
        ? [
            {
              id: m.id,
              prospect_id: m.prospect_id,
              at: m.sent_at ?? m.created_at,
              delivery: m.delivery,
              template: m.prospect_templates?.name ?? null,
              etat: etatOf.get(m.prospect_id) ?? null,
              name: m.prospects?.name ?? null,
              brand: m.prospects?.brand ?? null,
            },
          ]
        : [],
    ),
    progress: progressOf(states),
    unclassified: must(unclassified).length,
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
