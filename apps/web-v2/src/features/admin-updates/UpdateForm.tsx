/**
 * QUOI     — écrire ou corriger une mise à jour : version (préremplie avec la version servie),
 *            titre, texte, image, poids ; Aperçu, Enregistrer le brouillon et Publier.
 * POURQUOI — maquette 2373:65. Le poids décide de ce qui part : petite = notification et pastille ;
 *            grosse = en plus un e-mail à tous les comptes, annoncé avec leur nombre réel.
 * ATTENTION — en correction, le poids est figé et rien ne repart. Une grosse se confirme avant de
 *            partir, et le bouton se fige pendant l'envoi : jamais deux publications d'un clic.
 */
import { Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Field, Input, Textarea } from '@/components/ui/Field'
import type { UpdateWeight } from '@/lib/app-updates'
import { UpdateCard } from '@/features/updates/UpdateCard'
import {
  mailLine,
  publishUpdate,
  saveDraft,
  saveUpdate,
  sendTestEmail,
  sendUpdateEmail,
  uploadUpdateImage,
  type MailNotice,
  type PublishedUpdate,
  type SavedDraft,
  type UpdateDraft,
} from './useAdminUpdates'

const EMPTY: UpdateDraft = {
  version: __APP_VERSION__,
  title: '',
  body: '',
  imageUrl: null,
  weight: 'small',
}

const WEIGHTS: { key: UpdateWeight; title: string; detail: string }[] = [
  {
    key: 'small',
    title: 'Petite',
    detail: 'Notification sur les appareils et pastille sur la ligne de version.',
  },
  { key: 'big', title: 'Grosse', detail: 'La même chose, plus un e-mail à tous les comptes.' },
]

interface Props {
  editing: PublishedUpdate | null
  /** Le brouillon repris, s'il y en a un. */
  resumed: SavedDraft | null
  audience: number | null
  /** `notice` : ce qu'il faut savoir une fois la note publiée (un e-mail raté). */
  onDone: (notice?: MailNotice) => void
  /** Ce que dit un e-mail de test : le formulaire reste ouvert. */
  onNotice: (notice: MailNotice) => void
  /** Le brouillon vient d'être enregistré : le formulaire reste dessus. */
  onSaved: (draft: SavedDraft) => void
}

export function UpdateForm({ editing, resumed, audience, onDone, onNotice, onSaved }: Props) {
  const [draft, setDraft] = useState<UpdateDraft>(editing ?? resumed ?? EMPTY)
  const [preview, setPreview] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [mailing, setMailing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const ready = draft.version.trim() && draft.title.trim() && draft.body.trim()
  const set = (fields: Partial<UpdateDraft>) => setDraft((current) => ({ ...current, ...fields }))

  const mailable = editing?.weight === 'big' && editing.emailCount === null ? editing : null

  const publish = () => run(() => publishUpdate(draft, resumed?.id ?? null))

  async function keepDraft() {
    setBusy(true)
    setProblem(null)
    try {
      onSaved(await saveDraft(draft, resumed?.id ?? null))
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : 'L’enregistrement n’a pas abouti.')
    }
    setBusy(false)
  }

  /** Le test part de la note enregistrée, à l'admin seul. */
  async function test(id: string) {
    setBusy(true)
    onNotice(await sendTestEmail(id))
    setBusy(false)
  }

  /** `action` rend ce qu'il faudra savoir une fois la note partie (ou null). */
  async function run(action: () => Promise<MailNotice | null>) {
    setBusy(true)
    setProblem(null)
    try {
      const result = await action()
      setConfirming(false)
      setMailing(false)
      onDone(result ?? undefined)
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : 'L’enregistrement n’a pas abouti.')
    }
    setBusy(false)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!ready || busy) return
    if (editing)
      void run(async () => {
        await saveUpdate(editing.id, draft)
        return null
      })
    else if (draft.weight === 'big') setConfirming(true)
    else void publish()
  }

  async function addImage(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setProblem(null)
    try {
      set({ imageUrl: await uploadUpdateImage(file) })
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : 'L’image n’est pas partie.')
    }
    setBusy(false)
  }

  return (
    <form className="admin-update-form" onSubmit={submit}>
      <h2 className="admin-update-form__title">
        {editing ? 'Corriger la mise à jour' : resumed ? 'Brouillon' : 'Nouvelle mise à jour'}
      </h2>
      <div className="admin-update-form__row">
        <Field label="Version" required>
          <Input value={draft.version} onChange={(e) => set({ version: e.target.value })} />
        </Field>
        <Field label="Titre" required>
          <Input
            value={draft.title}
            maxLength={200}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Texte" required>
        <Textarea
          rows={8}
          value={draft.body}
          maxLength={10000}
          onChange={(e) => set({ body: e.target.value })}
        />
      </Field>
      {/* Pas de <Field> : son <label> renverrait un clic sur l'image au bouton « Retirer ». */}
      <div className="field">
        <span className="field__label">Image (facultative)</span>
        {draft.imageUrl ? (
          <span className="admin-update-form__image">
            <a
              href={draft.imageUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Voir l’image en grand"
            >
              <img src={draft.imageUrl} alt="" />
            </a>
            <Button type="button" onClick={() => set({ imageUrl: null })}>
              Retirer l’image
            </Button>
          </span>
        ) : (
          <input
            className="admin-update-form__drop"
            type="file"
            accept="image/*"
            aria-label="Image (facultative)"
            disabled={busy}
            onChange={(e) => void addImage(e.target.files?.[0])}
          />
        )}
      </div>
      <fieldset className="admin-update-form__weights" disabled={Boolean(editing)}>
        <legend>Poids de la mise à jour</legend>
        {WEIGHTS.map((weight) => (
          <label key={weight.key} className="admin-update-form__weight">
            <input
              type="radio"
              name="poids"
              checked={draft.weight === weight.key}
              onChange={() => set({ weight: weight.key })}
            />
            <span className="admin-update-form__weight-title">{weight.title}</span>
            <span className="admin-update-form__weight-detail">{weight.detail}</span>
          </label>
        ))}
      </fieldset>
      {problem && <p className="admin-page__error">{problem}</p>}
      <div className="admin-update-form__foot">
        <p className="admin-update-form__warning">
          {editing ? (
            'Corriger la note ne renvoie ni notification ni e-mail.'
          ) : draft.weight === 'big' ? (
            <>
              <Mail size={15} strokeWidth={1.8} />
              {mailLine(audience)} Corriger la note ensuite ne le renvoie pas.
            </>
          ) : null}
        </p>
        {/* Une grosse note publiée dont l'e-mail n'est pas parti : le relire, puis l'envoyer. */}
        {mailable && (
          <>
            <Button type="button" disabled={busy} onClick={() => void test(mailable.id)}>
              Envoyer un e-mail de test
            </Button>
            <Button type="button" disabled={busy} onClick={() => setMailing(true)}>
              Envoyer l’e-mail
            </Button>
          </>
        )}
        {!editing && (
          <Button
            type="button"
            disabled={busy || !draft.title.trim()}
            onClick={() => void keepDraft()}
          >
            Enregistrer le brouillon
          </Button>
        )}
        <Button type="button" onClick={() => setPreview((shown) => !shown)}>
          {preview ? 'Fermer l’aperçu' : 'Aperçu'}
        </Button>
        <Button type="submit" variant="action" disabled={!ready || busy}>
          {busy ? 'Un instant…' : editing ? 'Enregistrer' : 'Publier'}
        </Button>
      </div>
      {preview && (
        <div className="admin-update-form__preview">
          <UpdateCard
            note={{ ...draft, publishedAt: editing?.publishedAt ?? new Date().toISOString() }}
          />
        </div>
      )}
      {mailing && mailable && (
        <ConfirmDialog
          title={`Envoyer l’e-mail de « ${mailable.title} » ?`}
          text={`${mailLine(audience)} Il ne pourra pas être renvoyé.`}
          confirmLabel="Envoyer"
          busy={busy}
          problem={problem}
          onConfirm={() => void run(() => sendUpdateEmail(mailable.id))}
          onClose={() => setMailing(false)}
        />
      )}
      {confirming && (
        <ConfirmDialog
          title="Publier cette grosse mise à jour ?"
          text={`${mailLine(audience)} Il ne pourra pas être renvoyé.`}
          confirmLabel="Publier et envoyer"
          busy={busy}
          problem={problem}
          onConfirm={() => void publish()}
          onClose={() => setConfirming(false)}
        />
      )}
    </form>
  )
}
