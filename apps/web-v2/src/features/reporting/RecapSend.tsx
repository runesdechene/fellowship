/**
 * QUOI     — le bouton « Envoyer » du récap (« Renvoyer » si le mois est déjà parti) et sa
 *            confirmation, l'adresse écrite en toutes lettres.
 * POURQUOI — c'est le propriétaire qui fait partir l'e-mail, après l'avoir relu (Uriel, 01/12/2026).
 * ATTENTION — un e-mail parti ne se rattrape pas : rien ne part sans la confirmation, et le serveur
 *            refuse si l'adresse a changé entre-temps.
 */
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDayMonth } from '@/lib/dates'
import { SettingRow } from '@/features/settings/SettingRow'
import type { Recap } from './useRecap'

interface Props {
  recap: Recap
  /** Un mois en cours n'a pas tous ses versements : il ne s'envoie pas. */
  finished: boolean
  onSend: (to: string) => Promise<string | null>
}

export function RecapSend({ recap, finished, onSend }: Props) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const { destinataire, envoi } = recap
  const label = envoi ? 'Renvoyer' : 'Envoyer'
  // Un deuxième exemplaire se dit avant de partir.
  const again =
    envoi && recap.versLeComptable
      ? ` Ce mois est déjà parti le ${formatDayMonth(new Date(envoi.le))} : il le recevrait une deuxième fois.`
      : ''

  async function send(to: string) {
    setBusy(true)
    const failure = await onSend(to)
    setBusy(false)
    setProblem(failure)
    if (!failure) {
      setAsking(false)
      setSentTo(to)
    }
  }

  return (
    <SettingRow
      title={sentTo ? `Parti à ${sentTo}` : `${label} cet e-mail`}
      note={
        !finished
          ? 'Ce mois n’est pas terminé.'
          : envoi
            ? `Parti à ${envoi.a}.`
            : recap.versLeComptable
              ? 'Ce mois n’est pas encore parti à ton expert-comptable.'
              : 'Sans adresse d’expert-comptable, il part à toi : c’est un essai.'
      }
    >
      <Button
        variant="action"
        disabled={!finished || !destinataire}
        onClick={() => setAsking(true)}
      >
        {label}
      </Button>
      {asking && destinataire && (
        <ConfirmDialog
          title={`${label} le récap ?`}
          text={`Il part maintenant à ${destinataire}, avec ses pièces jointes.${again}`}
          confirmLabel={label}
          busy={busy}
          problem={problem}
          onConfirm={() => void send(destinataire)}
          onClose={() => setAsking(false)}
        />
      )}
    </SettingRow>
  )
}
