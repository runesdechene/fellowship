/**
 * QUOI     — le parcours de création d'un événement (/evenements/nouveau), en quatre étapes, avec
 *            l'aperçu de la fiche à côté.
 * POURQUOI — créer une date sans quitter l'app : l'affiche part dans le stockage, l'événement est
 *            créé, et le créateur y est inscrit en « intéressé » (décision d'août 2026).
 * ATTENTION — l'affiche n'est pas dans le brouillon : un fichier ne survit pas au rechargement,
 *            seul le texte est gardé (useEventDraft).
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTransitionNavigate, useViewTransition } from '@/lib/navigation'
import { ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/lib/auth'
import { locateCity } from '@/lib/geocode'
import { PosterError, uploadPoster } from '@/lib/poster-upload'
import { textToHtml } from '@/lib/rich-text'
import { supabase } from '@/lib/supabase'
import { CreateBar } from './CreateBar'
import { EventPreview } from './EventPreview'
import { useSimilarEvents } from './useSimilarEvents'
import { useTags } from './useTags'
import { blockingReason, firstBlockedStep, STEPS, useEventDraft } from './useEventDraft'
import { DuplicateList } from './DuplicateList'
import { StepDetails, StepIdentity, StepPlace, StepTags } from './Steps'
import { eventPath } from '@/lib/event-path'

/** Le dépôt public des affiches. */

/** Le temps que la question « on efface ? » reste posée avant de se retirer. */
const CONFIRM_MS = 6000

export function CreateEvent() {
  const go = useTransitionNavigate()
  const navigate = useNavigate()
  const { actor, person } = useAuth()
  const { draft, update, patch, toggleTag, clear, status } = useEventDraft()
  const tags = useTags()

  const [step, setStep] = useState(0)
  // La plus loin des étapes atteintes : la barre ne rouvre que celles-là.
  const [reached, setReached] = useState(0)
  const [poster, setPoster] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showBlocker, setShowBlocker] = useState(false)
  const [askingDiscard, setAskingDiscard] = useState(false)

  // L'aperçu de l'affiche vient du navigateur, avant tout envoi. L'URL objet
  // doit être révoquée, sinon le fichier reste en mémoire.
  const posterUrl = useMemo(() => (poster ? URL.createObjectURL(poster) : null), [poster])
  useEffect(() => {
    if (!posterUrl) return
    return () => URL.revokeObjectURL(posterUrl)
  }, [posterUrl])

  const blocker = blockingReason(draft, step)
  const similar = useSimilarEvents(draft.name, step === 0 && !draft.isPrivate)

  // On peut retoucher le nom sans perdre l'édition précédente. Le lien ne tombe que si ce festival
  // ne ressemble plus au nouveau nom : il partirait vers un autre sans que rien ne le montre.
  const lostEdition =
    similar.upToDate &&
    draft.previousEditionId !== '' &&
    !similar.rows.some((event) => event.id === draft.previousEditionId)
  useEffect(() => {
    if (lostEdition) patch({ previousEditionId: '' })
  }, [lostEdition, patch])

  // Le sens de la marche décide de quel côté l'ancienne étape sort et de quel
  // côté la nouvelle arrive.
  const transition = useViewTransition()

  const goNext = useCallback(() => {
    if (blocker) {
      setShowBlocker(true)
      return
    }
    setShowBlocker(false)
    const next = Math.min(step + 1, STEPS.length - 1)
    transition('step-next', () => {
      setStep(next)
      setReached((current) => Math.max(current, next))
    })
  }, [blocker, step, transition])

  const goBack = useCallback(() => {
    setShowBlocker(false)
    transition('step-back', () => setStep((current) => Math.max(current - 1, 0)))
  }, [transition])

  // La question ne reste pas posée indéfiniment : sans réponse elle se
  // retire, plutôt que d'attendre un clic distrait des heures plus tard.
  useEffect(() => {
    if (!askingDiscard) return
    const timer = setTimeout(() => setAskingDiscard(false), CONFIRM_MS)
    return () => clearTimeout(timer)
  }, [askingDiscard])

  /**
   * Abandonner le brouillon vide l'atelier sans le quitter : c'est le seul
   * moyen de repartir d'une fiche vierge, puisque la saisie est conservée
   * d'une visite à l'autre. Partir, lui, se fait par la barre du haut.
   */
  const discardDraft = useCallback(() => {
    setAskingDiscard(false)
    setShowBlocker(false)
    setError(null)
    setPoster(null)
    clear()
    setReached(0)
    transition('step-back', () => setStep(0))
  }, [clear, transition])

  async function submit() {
    if (!actor) return
    const blocked = firstBlockedStep(draft)
    if (blocked !== null) {
      setShowBlocker(true)
      transition('step-back', () => setStep(blocked))
      return
    }
    setSaving(true)
    setError(null)

    // Le formulaire ne demande pas le pays : sans lui, la base pose la France. Une édition suivante
    // reprend donc celui de la précédente (Arbor Pagan Fest 2027, suisse, était partie en France).
    let country: string | undefined
    if (draft.previousEditionId) {
      const previous = await supabase
        .from('events')
        .select('country')
        .eq('id', draft.previousEditionId)
        .maybeSingle()
      if (previous.error) {
        setSaving(false)
        setError("L'événement n'a pas pu être créé. " + previous.error.message)
        return
      }
      country = previous.data?.country
    }

    let imageUrl: string | null = null
    if (poster) {
      try {
        imageUrl = await uploadPoster(poster)
      } catch (failure) {
        setSaving(false)
        setError(
          failure instanceof PosterError && failure.reason === 'unusable'
            ? 'Cette affiche ne peut pas être utilisée. Choisis-en une autre, ou crée la date sans elle.'
            : "L'affiche n'a pas pu être envoyée. Réessaie, ou crée l'événement sans elle.",
        )
        return
      }
    }

    // Sans adresse choisie, la date prend la position de sa ville ; une BAN qui ne répond pas
    // n'empêche jamais la création : la date part alors sans position.
    const located = draft.geoPrecision ? null : await locateCity(draft.city, draft.department)

    const { data: created, error: insertError } = await supabase
      .from('events')
      .insert({
        name: draft.name.trim(),
        city: draft.city.trim(),
        department: draft.department.trim(),
        country,
        start_date: draft.startDate,
        // La base exige une date de fin : un événement d'un jour finit le jour même.
        end_date: draft.endDate || draft.startDate,
        address: draft.address.trim() || null,
        description: textToHtml(draft.description),
        registration_deadline: draft.registrationDeadline || null,
        registration_url: draft.registrationUrl.trim() || null,
        external_url: draft.externalUrl.trim() || null,
        contact_email: draft.contactEmail.trim() || null,
        registration_note: draft.registrationNote.trim() || null,
        image_url: imageUrl,
        tags: draft.tags,
        is_private: draft.isPrivate,
        previous_edition_id: draft.previousEditionId || null,
        latitude: located?.latitude ?? draft.latitude,
        longitude: located?.longitude ?? draft.longitude,
        geo_precision: located ? 'city' : draft.geoPrecision || null,
        created_by_actor: actor.id,
        acted_by_user_id: person?.actor_id ?? null,
      })
      .select('id')
      .single()

    if (insertError) {
      setSaving(false)
      setError("L'événement n'a pas pu être créé. " + insertError.message)
      return
    }

    // Ajouter une date, c'est déjà la repérer. On la marque « intéressé » —
    // le cran sans engagement — pour qu'elle apparaisse tout de suite dans
    // « à venir » au lieu de disparaître. On n'écrit PAS « inscrit » : ça
    // voudrait dire que la demande est faite auprès de l'organisateur, ce
    // que l'app ne sait pas.
    await supabase.from('participations').insert({
      actor_id: actor.id,
      event_id: created.id,
      status: 'interesse',
      acted_by_user_id: person?.actor_id ?? null,
    })

    setSaving(false)

    // L'événement, lui, existe bel et bien : un échec ici ne bloque rien, et n'est pas
    // signalé. L'exposant pourra se marquer depuis la fiche.

    clear()
    go(eventPath(created.id))
  }

  const isLast = step === STEPS.length - 1

  return (
    <div className="create">
      <CreateBar
        step={step}
        reached={reached}
        draft={status}
        onStep={(target) => {
          setShowBlocker(false)
          transition(target < step ? 'step-back' : 'step-next', () => setStep(target))
        }}
        onQuit={() => {
          // Le brouillon reste : on revient d'où l'on venait, ou au tableau de bord.
          const fromApp = (window.history.state as { idx?: number } | null)?.idx
          if (fromApp && fromApp > 0) void navigate(-1)
          else go('/')
        }}
      />

      <div className="create__body">
        <div>
          <div className="create__step">
            <p className="create__over">
              Étape {step + 1} sur {STEPS.length}
            </p>
            {step === 0 && <StepIdentity draft={draft} update={update} />}
            {step === 0 && similar.rows.length > 0 && (
              <DuplicateList
                similar={similar.rows}
                previousEditionId={draft.previousEditionId}
                onPickEdition={patch}
              />
            )}
            {step === 1 && <StepPlace draft={draft} update={update} patch={patch} />}
            {step === 2 && <StepTags draft={draft} tags={tags} onToggle={toggleTag} />}
            {step === 3 && (
              <StepDetails draft={draft} update={update} poster={poster} onPoster={setPoster} />
            )}
          </div>

          <div className="create__actions">
            {status !== 'quiet' &&
              (askingDiscard ? (
                <span className="create__discard create__discard--asking">
                  Effacer le brouillon ?
                  <button type="button" className="create__discard-yes" onClick={discardDraft}>
                    Effacer
                  </button>
                  <button
                    type="button"
                    className="create__discard-no"
                    onClick={() => setAskingDiscard(false)}
                  >
                    Garder
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="create__discard"
                  onClick={() => setAskingDiscard(true)}
                >
                  Effacer le brouillon
                </button>
              ))}
            <span className="create__actions-end">
              {step > 0 && <Button onClick={goBack}>Retour</Button>}
              {isLast ? (
                <Button variant="action" onClick={() => void submit()} disabled={saving}>
                  {saving ? 'Création…' : 'Créer la date'}
                </Button>
              ) : (
                <Button variant="action" onClick={goNext}>
                  Continuer
                  <ArrowRight size={15} strokeWidth={2} />
                </Button>
              )}
            </span>
          </div>

          {showBlocker && blocker && <p className="create__blocker">{blocker}</p>}
          {error && <p className="create__blocker">{error}</p>}
        </div>

        <EventPreview draft={draft} posterUrl={posterUrl} />
      </div>
    </div>
  )
}
