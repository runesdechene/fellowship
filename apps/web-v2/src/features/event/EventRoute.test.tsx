/**
 * QUOI     — passer d'une fiche à une autre par son identifiant mène à la seconde.
 * POURQUOI — « Donner mon avis sur 2026 », depuis la fiche 2027, ramenait à l'avis de 2027 : la
 *            réponse de la première fiche servait pour la seconde (Uriel, 12/12/2026).
 */
import { act, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import { EventRoute } from './EventRoute'
import { useEventKey } from './useEventKey'

const SLUGS: Record<string, string> = { 'foire-2027': 'id-2027', 'foire-2026': 'id-2026' }

vi.mock('@/lib/supabase', () => ({
  must: ({ data }: { data: unknown }) => data,
  supabase: {
    from: () => ({
      select: () => ({
        eq: (_: string, slug: string) => ({
          maybeSingle: () =>
            Promise.resolve({ data: SLUGS[slug] ? { id: SLUGS[slug] } : null, error: null }),
        }),
      }),
    }),
    rpc: (_: string, { p_slug }: { p_slug: string }) =>
      Promise.resolve({ data: p_slug === 'id-2026' ? 'foire-2026' : null, error: null }),
  },
}))

function Here() {
  return <p>{`${useEventKey().id} ${useLocation().pathname}`}</p>
}

test('d’une fiche à l’édition précédente', async () => {
  render(
    <MemoryRouter initialEntries={['/evenements/foire-2027']}>
      <Routes>
        <Route
          path="/evenements/:slug"
          element={
            <EventRoute>
              <Link to="/evenements/id-2026/avis">Donner mon avis sur 2026</Link>
            </EventRoute>
          }
        />
        <Route
          path="/evenements/:slug/avis"
          element={
            <EventRoute>
              <Here />
            </EventRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
  const link = await screen.findByText('Donner mon avis sur 2026')
  act(() => {
    link.click()
  })
  expect(await screen.findByText('id-2026 /evenements/foire-2026/avis')).toBeTruthy()
})
