/**
 * QUOI     — le bouton « Envoyer » du récap, sa confirmation (l'adresse écrite en toutes lettres) et
 *            la trace du dernier envoi à l'expert-comptable.
 * POURQUOI — c'est le propriétaire qui fait partir l'e-mail, après l'avoir relu (Uriel, 01/12/2026).
 * ATTENTION — un e-mail parti ne se rattrape pas : rien ne part sans la confirmation, et le serveur
 *            refuse si l'adresse a changé entre-temps.
 */
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDayMonth, formatMonthLabel, parseSqlDate } from '@/lib/dates'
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
  const { destinataire, dernierEnvoi } = recap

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

  const last = dernierEnvoi
    ? `Dernier envoi au comptable : ${formatMonthLabel(parseSqlDate(`${dernierEnvoi.mois}-01`))}, le ${formatDayMonth(new Date(dernierEnvoi.le))}, à ${dernierEnvoi.a}.`
    : 'Rien n’est encore parti à ton expert-comptable.'

  return (
    <SettingRow
      title={sentTo ? `Parti à ${sentTo}` : 'Envoyer cet e-mail'}
      note={
        !finished
          ? 'Ce mois n’est pas terminé.'
          : recap.versLeComptable
            ? last
            : `Sans adresse d’expert-comptable, il part à toi : c’est un essai. ${last}`
      }
    >
      <Button
        variant="action"
        disabled={!finished || !destinataire}
        onClick={() => setAsking(true)}
      >
        Envoyer
      </Button>
      {asking && destinataire && (
        <ConfirmDialog
          title="Envoyer le récap ?"
          text={`Il part maintenant à ${destinataire}, avec ses pièces jointes.`}
          confirmLabel="Envoyer"
          busy={busy}
          problem={problem}
          onConfirm={() => void send(destinataire)}
          onClose={() => setAsking(false)}
        />
      )}
    </SettingRow>
  )
}
