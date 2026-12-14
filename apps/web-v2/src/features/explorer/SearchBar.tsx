/**
 * QUOI     — la barre de recherche de l'Explorer : Rechercher (un festival, une ville, un
 *            exposant), le bouton Filtres et la loupe ronde. Les filtres (Où et son rayon, Quand,
 *            « Pas encore dans mon calendrier ») s'ouvrent dans une modale.
 * POURQUOI — la recherche vit dans l'adresse (?q, ?ou, ?rayon, ?quand, ?libre) : le retour du
 *            navigateur ramène la recherche d'avant, un lien se partage. Maquette Explorer validée
 *            le 14/12/2026 : une recherche simple, les filtres à part.
 * ATTENTION — un formulaire natif : Entrée lance la recherche, sans code maison. Les filtres sont
 *            un <dialog> : modale centrée sur ordinateur, feuille qui monte du bas sur téléphone
 *            (maquette 2786:233), mêmes champs. Le rayon est une frise native de 0 à 500 km.
 */
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import {
  PAST_CHOICE,
  RAYON_MAX,
  RAYON_STEP,
  filterSummary,
  quandChoices,
  type Horizon,
} from '@/lib/explorer'

interface SearchBarProps {
  q: string
  ou: string
  /** En km ; 0 : le lieu seul. */
  rayon: number
  quand: string | null
  /** « Pas encore dans mon calendrier ». */
  libre: boolean
  onSearch: (next: { q: string; ou: string; rayon: number; quand: string; libre: boolean }) => void
  /** Le choix le plus large suit l'horizon : 3 mois sans compte, 6 en gratuit (lib/explorer.ts). */
  horizon: Horizon
  /** Arrivé par la loupe de la barre du haut : « Rechercher » prend le clavier. */
  focus?: boolean
}

export function SearchBar({
  q,
  ou,
  rayon,
  quand,
  libre,
  onSearch,
  horizon,
  focus,
}: SearchBarProps) {
  // « Passés » au bout : le passé n'a pas d'horizon, même en gratuit.
  const choices = [...quandChoices(horizon, quand, new Date()), PAST_CHOICE]
  const [words, setWords] = useState(q)
  const [place, setPlace] = useState(ou)
  const [around, setAround] = useState(rayon)
  const [free, setFree] = useState(libre)
  const filters = useRef<HTMLDialogElement>(null)
  const activeFilters = (ou ? 1 : 0) + (quand ? 1 : 0) + (libre ? 1 : 0)

  const [when, setWhen] = useState(
    choices.some((option) => option.value === quand) ? (quand ?? '') : (choices[0]?.value ?? ''),
  )

  function submit(event: FormEvent) {
    event.preventDefault()
    filters.current?.close()
    onSearch({ q: words.trim(), ou: place.trim(), rayon: around, quand: when, libre: free })
  }

  return (
    <form className="search-bar" role="search" onSubmit={submit}>
      <label className="search-bar__field search-bar__field--words">
        <Search className="search-bar__icon" size={16} strokeWidth={2} />
        <span className="search-bar__body">
          <span className="search-bar__label">Rechercher</span>
          <input
            className="search-bar__input"
            value={words}
            autoFocus={focus}
            placeholder="Un festival, une ville, un exposant…"
            onChange={(change) => {
              setWords(change.target.value)
            }}
          />
          {/* Sur téléphone, à la place de l'indication : ce que les filtres cherchent. */}
          <span className="search-bar__summary" aria-hidden>
            {filterSummary(ou, rayon, quand, horizon)}
          </span>
        </span>
        {words && (
          <button
            type="button"
            className="search-bar__clear"
            aria-label="Effacer la recherche"
            onClick={() => {
              setWords('')
              onSearch({ q: '', ou: place.trim(), rayon: around, quand: when, libre: free })
            }}
          >
            <X size={12} strokeWidth={2.2} />
          </button>
        )}
      </label>
      <dialog
        ref={filters}
        className="search-bar__filters"
        aria-label="Filtres"
        onClick={(event) => {
          if (event.target === event.currentTarget) filters.current?.close()
        }}
      >
        {/* `showModal` donne le focus au premier élément focalisable : la feuille le prend, plutôt
            que « Effacer » encadré à l'ouverture. */}
        <div className="search-bar__sheet" tabIndex={-1}>
          <span className="search-bar__grab" aria-hidden />
          <div className="search-bar__sheet-head">
            <h2>Filtres</h2>
            <button
              type="button"
              onClick={() => {
                setPlace('')
                setAround(0)
                setWhen(choices[0]?.value ?? '')
                setFree(false)
              }}
            >
              Effacer
            </button>
          </div>
          <div className="search-bar__field search-bar__field--where">
            <label className="search-bar__body">
              <span className="search-bar__label">
                Où{around > 0 && <span className="search-bar__around"> · {around} km</span>}
              </span>
              <input
                className="search-bar__input"
                value={place}
                placeholder="Toute la France"
                onChange={(change) => {
                  setPlace(change.target.value)
                }}
              />
            </label>
            {(place || around > 0) && (
              <button
                type="button"
                className="search-bar__clear"
                aria-label="Effacer le lieu et le rayon"
                onClick={() => {
                  setPlace('')
                  setAround(0)
                  onSearch({ q: words.trim(), ou: '', rayon: 0, quand: when, libre: free })
                }}
              >
                <X size={12} strokeWidth={2.2} />
              </button>
            )}
            <div className="search-bar__around-panel">
              <div className="search-bar__around-head">
                <span>Rayon autour du lieu</span>
                <strong>{around > 0 ? `${around} km` : 'Le lieu seul'}</strong>
              </div>
              <input
                type="range"
                className="search-bar__range"
                aria-label="Rayon autour du lieu, en km"
                min={0}
                max={RAYON_MAX}
                step={RAYON_STEP}
                value={around}
                onChange={(change) => {
                  setAround(Number(change.target.value))
                }}
              />
              <span className="search-bar__range-ends" aria-hidden>
                <span>0</span>
                <span>{RAYON_MAX} km</span>
              </span>
            </div>
          </div>
          <label className="search-bar__field search-bar__field--when">
            <span className="search-bar__body">
              <span className="search-bar__label">Quand</span>
              <select
                className="search-bar__input search-bar__select"
                value={when}
                onChange={(change) => {
                  setWhen(change.target.value)
                }}
              >
                {choices.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="search-bar__chevron" size={14} strokeWidth={2} aria-hidden />
            </span>
          </label>
          <label className="search-bar__libre">
            <input
              type="checkbox"
              checked={free}
              onChange={(change) => {
                setFree(change.target.checked)
              }}
            />
            Pas encore dans mon calendrier
          </label>
          <button type="submit" className="search-bar__see">
            Voir les festivals
          </button>
        </div>
      </dialog>
      <button
        type="button"
        className="search-bar__filters-button"
        aria-label={activeFilters ? `Filtres, ${String(activeFilters)} actifs` : 'Filtres'}
        onClick={() => {
          filters.current?.showModal()
        }}
      >
        <SlidersHorizontal size={18} strokeWidth={1.75} />
        {activeFilters > 0 && <span className="search-bar__count">{activeFilters}</span>}
      </button>
      <button type="submit" className="search-bar__submit" aria-label="Lancer la recherche">
        <Search size={16} strokeWidth={2.2} />
      </button>
    </form>
  )
}
