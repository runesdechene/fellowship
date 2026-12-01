/**
 * QUOI     — un champ d'adresse e-mail, enregistrée en quittant le champ (ou par Entrée) ; vide, elle
 *            s'efface. Une adresse mal formée ne s'enregistre pas.
 * POURQUOI — les Réglages et la page Récap saisissent les adresses du reporting de la même façon.
 */
import { useState } from 'react'

/** Une adresse e-mail, enregistrée en quittant le champ ; vide, elle s'efface. */
export function EmailSetting({
  label,
  value,
  placeholder,
  onSave,
}: {
  label: string
  value: string | null
  placeholder: string
  onSave: (next: string | null) => void
}) {
  const [draft, setDraft] = useState(value ?? '')
  const clean = draft.trim()
  const invalid = clean !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)
  return (
    <input
      type="email"
      aria-label={label}
      className="setting-input"
      value={draft}
      placeholder={placeholder}
      aria-invalid={invalid}
      onChange={(event) => setDraft(event.target.value)}
      // Entrée enregistre aussi : on quitte le champ.
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      onBlur={() => {
        if (!invalid && clean !== (value ?? '')) onSave(clean === '' ? null : clean)
      }}
    />
  )
}
