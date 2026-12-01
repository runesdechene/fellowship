/**
 * QUOI     — la page Récap (`/reporting/recap?mois=`) : l'e-mail des versements à l'expert-comptable,
 *            tel qu'il part — destinataire, objet, pièces jointes, le texte mot pour mot, et le bouton
 *            « Envoyer ».
 * POURQUOI — maquette 2814:467 (10/11/2026) ; envoi à la main demandé le 01/12/2026. Le mois vit dans
 *            l'adresse ; par défaut, le dernier mois terminé.
 */
import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { DraftInput } from '@/components/ui/DraftInput'
import { formatMonthLabel, monthKey, monthName } from '@/lib/dates'
import { parseMonthKey } from '@/lib/reporting'
import { SettingRow, SettingSection } from '@/features/settings/SettingRow'
import { EmailSetting } from './EmailSetting'
import { RecapFile } from './RecapFile'
import { RecapSend } from './RecapSend'
import { RecapStatus } from './RecapStatus'
import { useRecap } from './useRecap'

export function RecapPage({ entityId }: { entityId: string }) {
  const [search] = useSearchParams()
  const today = new Date()
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  const month = parseMonthKey(search.get('mois')) ?? lastMonth
  const { recap, error, saveText, saveAccountant, send } = useRecap(entityId, monthKey(month))
  const [textProblem, setTextProblem] = useState<string | null>(null)
  const previous = new Date(month.getFullYear(), month.getMonth() - 1, 1)
  const next = new Date(month.getFullYear(), month.getMonth() + 1, 1)
  const name = monthName(month)

  return (
    <div className="admin-page reporting-settings">
      <header className="reporting__head">
        <div className="admin-home__head">
          <h1 className="admin-home__title">
            {/^[aeiou]/.test(name) ? `Récap d’${name}` : `Récap de ${name}`}
          </h1>
          <p className="admin-page__lede">
            Les versements du mois pour ton expert-comptable, mot pour mot.
          </p>
        </div>
        {recap && <RecapStatus sent={recap.envoi} finished={month < thisMonth} />}
        <nav className="reporting-recap__months" aria-label="Mois">
          <Link className="reporting__month-link" to={`?mois=${monthKey(previous)}`}>
            <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
            {formatMonthLabel(previous)}
          </Link>
          {next <= thisMonth && (
            <Link className="reporting__month-link" to={`?mois=${monthKey(next)}`}>
              {formatMonthLabel(next)}
              <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
          )}
        </nav>
      </header>
      {error && <p className="admin-page__error">{error}</p>}

      {recap && (
        <div className="reporting-recap__sections">
          <div className="reporting-settings__sections">
            <SettingSection title="L’envoi">
              <SettingRow
                title="À"
                note={
                  recap.versLeComptable
                    ? 'L’adresse de ton expert-comptable, la même que dans les Réglages.'
                    : `Écris l’adresse de ton expert-comptable. Vide, l’essai part à ${recap.destinataire ?? 'ton adresse d’alerte'}.`
                }
              >
                <EmailSetting
                  key={recap.versLeComptable ? recap.destinataire : ''}
                  label="Adresse de l’expert-comptable"
                  value={recap.versLeComptable ? recap.destinataire : null}
                  placeholder="expert@cabinet.fr"
                  onSave={(email) => void saveAccountant(email).then(setTextProblem)}
                />
              </SettingRow>
              <SettingRow title="Objet">{recap.sujet}</SettingRow>
              <SettingRow title="Pièces jointes">
                <span className="reporting-recap__files">
                  {recap.pieces.map((piece) => (
                    <span key={piece.nom}>{piece.nom}</span>
                  ))}
                </span>
              </SettingRow>
              <RecapSend
                key={monthKey(month)}
                recap={recap}
                finished={month < thisMonth}
                onSend={send}
              />
              {textProblem && <p className="admin-page__error">{textProblem}</p>}
            </SettingSection>

            <SettingSection
              title="Introduction"
              note="Le début du message, gardé d’un mois sur l’autre. Vide : « Bonjour, »."
            >
              <DraftInput
                multiline
                className="draft-input--box reporting-recap__note"
                label="Introduction"
                placeholder="Bonjour,"
                value={recap.intro ?? ''}
                onSave={(intro) => void saveText({ intro }).then(setTextProblem)}
              />
            </SettingSection>

            <SettingSection
              title="Ajout d’info"
              note="Une précision pour ce mois, ajoutée au message sous la liste des versements."
            >
              <DraftInput
                multiline
                className="draft-input--box reporting-recap__note"
                label="Ajout d’info"
                placeholder="Ex. : un versement attendu arrive le mois suivant."
                value={recap.note ?? ''}
                onSave={(note) => void saveText({ note }).then(setTextProblem)}
              />
            </SettingSection>

            <SettingSection
              title="Conclusion"
              note="La fin du message, gardée d’un mois sur l’autre."
            >
              <DraftInput
                multiline
                className="draft-input--box reporting-recap__note"
                label="Conclusion"
                placeholder="Ex. : Bonne journée !"
                value={recap.conclusion ?? ''}
                onSave={(conclusion) => void saveText({ conclusion }).then(setTextProblem)}
              />
            </SettingSection>

            <SettingSection title="Le message" note="Le texte exact de l’e-mail.">
              <p className="reporting-recap__body">{recap.texte}</p>
            </SettingSection>
          </div>

          {/* Les tableaux prennent toute la largeur : 13 colonnes ne tiennent pas dans celle des réglages. */}
          {recap.pieces.map((piece) => (
            <RecapFile key={piece.nom} name={piece.nom} csv={piece.csv} />
          ))}
        </div>
      )}
    </div>
  )
}
