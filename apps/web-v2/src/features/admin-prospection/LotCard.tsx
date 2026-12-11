/**
 * QUOI     — « Le lot du jour » : les premiers mails préparés par le Prospecteur, le texte une fois,
 *            une case par exposant, et l'envoi des cochés.
 * POURQUOI — Uriel valide le lot ici chaque matin (11/12/2026). Chaque mail part par prospect-send,
 *            sous son nom, et son brouillon s'efface une fois parti. Le modèle se change ligne par
 *            ligne : « Démarchage » par défaut, « Connaissance » pour qui Uriel connaît.
 * ATTENTION — l'envoi est un à un et s'arrête à la première erreur : un mail parti n'est jamais
 *            renvoyé, puisque son brouillon est déjà effacé.
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { sendProspectEmail } from '@/lib/admin-functions'
import { fillTemplate, templateBody, templateValues } from '@/lib/prospect-template'
import { lotFlag, toneOf } from '@/lib/prospection'
import { must, supabase } from '@/lib/supabase'
import type { Draft, LotTemplate } from './useProspection'

interface LotCardProps {
  drafts: Draft[]
  templates: LotTemplate[]
  onChange: () => void
}

export function LotCard({ drafts, templates, onChange }: LotCardProps) {
  const [off, setOff] = useState<ReadonlySet<string>>(new Set())
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const chosen = drafts.filter((d) => !off.has(d.id))
  const first = drafts[0]

  function toggle(id: string) {
    setOff((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function send() {
    setSending(true)
    setError(null)
    try {
      for (const draft of chosen) {
        await sendProspectEmail({
          prospectId: draft.prospect_id,
          templateId: draft.template_id,
          subject: draft.subject,
          body: draft.body,
        })
        must(await supabase.from('prospect_brouillons').delete().eq('id', draft.id))
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Un mail n’est pas parti')
    }
    setSending(false)
    onChange()
  }

  // Le brouillon est réécrit avec l'autre modèle, rempli pour ce prospect.
  async function retemplate(draft: Draft, template: LotTemplate) {
    const values = templateValues(draft)
    const { error: failure } = await supabase
      .from('prospect_brouillons')
      .update({
        template_id: template.id,
        subject: fillTemplate(template.subject, values),
        body: fillTemplate(templateBody(template, draft.gender), values),
      })
      .eq('id', draft.id)
    if (failure) setError(failure.message)
    else onChange()
  }

  if (!first) {
    return (
      <p className="prospection-lot__empty">
        Aucun mail en attente. Le Prospecteur prépare le prochain lot demain matin.
      </p>
    )
  }

  return (
    <div className="admin-card prospection-lot">
      <button
        type="button"
        className="prospection-lot__text-toggle"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
        }}
      >
        <span>
          <strong>Objet : {first.subject}</strong>
          <span className="prospection-lot__hint"> le texte, rempli pour chacun</span>
        </span>
        <span className="prospection-lot__hint">{open ? 'Masquer le texte' : 'Voir le texte'}</span>
      </button>
      {open && <p className="prospection-lot__text">{first.body}</p>}

      <ul className="prospection-lot__rows">
        {drafts.map((draft) => {
          const flag = lotFlag(draft.email, draft.name)
          const checked = !off.has(draft.id)
          return (
            <li key={draft.id} className="prospection-lot__row" data-off={!checked || undefined}>
              <label className="prospection-lot__check">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={sending}
                  onChange={() => {
                    toggle(draft.id)
                  }}
                  aria-label={`Envoyer à ${draft.name ?? draft.brand ?? 'ce prospect'}`}
                />
              </label>
              <Avatar
                name={draft.name ?? draft.brand}
                className={`prospection-avatar avatar--tone-${toneOf(draft.brand ?? draft.name ?? '')}`}
              />
              <span className="prospection-lot__who">
                <Link to={`/admin/prospects/${draft.prospect_id}`} className="prospection-name">
                  {draft.name ?? '—'}
                </Link>{' '}
                <span className="prospection-soft">{draft.brand}</span>
                {flag && <span className="prospection-lot__flag">{flag}</span>}
              </span>
              <span className="prospection-lot__email">{draft.email}</span>
              <Select
                label={`Modèle pour ${draft.name ?? draft.brand ?? 'ce prospect'}`}
                value={draft.template_id ?? ''}
                options={templates.map((t) => ({
                  value: t.id,
                  label: t.name.replace(/^Premier contact - /, ''),
                }))}
                disabled={sending}
                onChange={(id) => {
                  const template = templates.find((t) => t.id === id)
                  if (template) void retemplate(draft, template)
                }}
              />
              <Button
                variant="bare"
                aria-expanded={preview === draft.id}
                onClick={() => {
                  setPreview(preview === draft.id ? null : draft.id)
                }}
              >
                Aperçu
              </Button>
              {preview === draft.id && (
                <p className="prospection-lot__text prospection-lot__preview">
                  <strong>Objet : {draft.subject}</strong>
                  {'\n\n'}
                  {draft.body}
                </p>
              )}
              <span className="prospection-soft">{draft.source}</span>
            </li>
          )
        })}
      </ul>

      <div className="prospection-lot__foot">
        <span className="prospection-soft">
          {error ??
            `${String(chosen.length)} sur ${String(drafts.length)} cochés. Décoche ceux qui ne doivent pas partir.`}
        </span>
        <Button
          variant="action"
          disabled={sending || chosen.length === 0}
          onClick={() => {
            void send()
          }}
        >
          {sending ? 'Envoi en cours…' : `Envoyer les ${String(chosen.length)} mails`}
        </Button>
      </div>
    </div>
  )
}
