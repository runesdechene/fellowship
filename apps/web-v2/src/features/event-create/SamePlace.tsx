/**
 * QUOI     — « Même lieu que l'édition 2026 » : coché, il remplit l'adresse, la ville et le
 *            département avec ceux de l'édition précédente.
 * POURQUOI — un festival revient souvent au même endroit : inutile de le ressaisir. Les dates, elles,
 *            changent toujours : elles ne sont pas reprises.
 * ATTENTION — la case n'est pas un état à part : elle est cochée quand les champs disent le même
 *            lieu. Les retoucher à la main la décoche donc toute seule.
 */
import { useEffect, useState } from 'react'
import { Toggle } from '@/components/ui/Field'
import { parseSqlDate } from '@/lib/dates'
import { supabase } from '@/lib/supabase'
import { EMPTY_PLACE, isSamePlace, type EventDraft, type Place } from './useEventDraft'

interface Edition {
  id: string
  year: number
  place: Place
}

function useEdition(id: string): Edition | null {
  const [edition, setEdition] = useState<Edition | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      // Une aide à la saisie, comme les doublons : si elle échoue, la case ne s'affiche pas.
      const { data } = await supabase
        .from('events')
        .select('address, city, department, latitude, longitude, geo_precision, start_date')
        .eq('id', id)
        .maybeSingle()
      if (cancelled || !data) return
      const precision = data.geo_precision
      setEdition({
        id,
        year: parseSqlDate(data.start_date).getFullYear(),
        place: {
          address: data.address ?? '',
          city: data.city,
          department: data.department,
          latitude: data.latitude,
          longitude: data.longitude,
          geoPrecision: precision === 'precise' || precision === 'city' ? precision : '',
        },
      })
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [id])

  return edition?.id === id ? edition : null
}

export function SamePlace({
  draft,
  patch,
}: {
  draft: EventDraft
  patch: (fields: Partial<EventDraft>) => void
}) {
  const edition = useEdition(draft.previousEditionId)
  if (!edition) return null
  const checked = isSamePlace(draft, edition.place)
  return (
    <div className="same-place">
      <Toggle
        checked={checked}
        onChange={(value) => patch(value ? edition.place : EMPTY_PLACE)}
        title={`Même lieu que l’édition ${String(edition.year)}`}
        note={[edition.place.address, edition.place.city].filter(Boolean).join(', ')}
      />
    </div>
  )
}
