/**
 * QUOI     — tests de supabase/functions/_shared/festivals-mail.ts : l'e-mail du mardi.
 * POURQUOI — le fichier est pur (sans Deno) : on le teste ici, avec le reste.
 * ATTENTION — environnement Node (la palette se lit dans le CSS, sur le disque) :
 * @vitest-environment node
 */
/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import {
  COVERS,
  composeFestivalsEmail,
} from '../../../../supabase/functions/_shared/festivals-mail'

const festival = {
  name: 'Foire <A>',
  city: 'Brignoles',
  start_date: '2027-07-03',
  end_date: '2027-07-05',
  slug: 'foire-a-2027',
  tags: ['Médiéval'],
  image_url: null,
}
const base = {
  network: [],
  festivals: [festival, { ...festival, name: 'Foire B', city: null }],
  appUrl: 'https://flw.sh',
  imagesUrl: 'https://x.supabase.co/email',
  unsubscribeUrl: 'https://x.supabase.co/functions/v1/prospect-unsubscribe?t=abc',
}
const withPoster = (image_url: string) =>
  composeFestivalsEmail({ ...base, festivals: [{ ...festival, image_url }] }).html

it('annonce le nombre, en lettres puis en chiffres', () => {
  const subject = (count: number) =>
    composeFestivalsEmail({ ...base, festivals: Array.from({ length: count }, () => festival) })
      .subject
  expect(subject(1)).toBe('Un nouveau festival cette semaine')
  expect(subject(3)).toBe('Trois nouveaux festivals cette semaine')
  expect(subject(15)).toBe('15 nouveaux festivals cette semaine')
})

it('donne la ville, les dates et la fiche de chaque festival', () => {
  const mail = composeFestivalsEmail(base)
  expect(mail.text).toContain(
    'Foire <A>\nBrignoles, du 3 au 5 juillet 2027\nhttps://flw.sh/evenements/foire-a-2027',
  )
  expect(mail.text).toContain('Foire B\ndu 3 au 5 juillet 2027')
  expect(mail.html).toContain('href="https://flw.sh/evenements/foire-a-2027"')
  expect(mail.html).toContain('Foire &lt;A&gt;')
})

it('s’ouvre sur le réseau quand il a bougé', () => {
  const people = [
    { name: 'Tib', avatar: 'https://exemple.fr/tib.jpg', kind: 'going' as const },
    ...['Ana', 'Bob', 'Cléo', 'Dan'].map((name) => ({
      name,
      avatar: null,
      kind: 'interested' as const,
    })),
  ]
  const network = [{ ...festival, name: 'Yggdrasil', people }]
  const mail = composeFestivalsEmail({ ...base, network })
  expect(mail.subject).toBe('Ton réseau bouge cette semaine')
  expect(mail.text).toContain('Tib y va. Ana, Bob et 2 autres s’y intéressent.')
  expect(mail.html).toContain('src="https://exemple.fr/tib.jpg"')
  expect(mail.html).toContain('Deux nouveaux festivals</h2>')
  // Une semaine sans nouveau festival : le réseau seul.
  expect(composeFestivalsEmail({ ...base, network, festivals: [] }).html).not.toContain('<h2')
})

it('échappe le nom d’un membre', () => {
  const people = [{ name: '<b>X', avatar: 'javascript:alert(1)', kind: 'applied' as const }]
  const { html } = composeFestivalsEmail({ ...base, network: [{ ...festival, people }] })
  expect(html).toContain('&lt;b&gt;X')
  expect(html).not.toContain('javascript:')
})

it('montre la vraie affiche, sinon le dessin de la catégorie', () => {
  expect(composeFestivalsEmail(base).html).toContain('/email/fete-medievale.png"')
  const html = withPoster('https://exemple.fr/affiche.jpg')
  expect(html).toContain("url('https://exemple.fr/affiche.jpg')")
  expect(html).not.toContain('fete-medievale.png')
})

it('une adresse d’affiche piégée ne sort pas de son attribut', () => {
  const html = withPoster('https://exemple.fr/a\');color:red"><script>')
  expect(html).not.toContain('<script>')
  expect(html).not.toContain("a')")
  expect(withPoster('javascript:alert(1)')).toContain('fete-medievale.png')
})

it('porte le lien de désinscription, en texte et en HTML', () => {
  const mail = composeFestivalsEmail(base)
  expect(mail.text).toContain(base.unsubscribeUrl)
  expect(mail.html).toContain(`href="${base.unsubscribeUrl}"`)
})

it('garde la palette des affiches par défaut du site', () => {
  const read = (file: string) => readFileSync(new URL(`../styles/${file}`, import.meta.url), 'utf8')
  const primitives = read('1-primitives.css')
  const covers = [
    ...read('2-semantic.css').matchAll(
      /\[data-category='([\w-]+)'\] \{\s*--cover-bg: var\((--[\w-]+)\);\s*--cover-ink: var\((--[\w-]+)\);\s*--cover-type: var\(--poster-type-([\w-]+)\)/g,
    ),
  ].map(([, slug, background, ink, font]) => {
    const value = (name = '') => primitives.split(`${name}: `)[1]?.split(';')[0]
    return [slug, [value(background), value(ink), font]]
  })
  expect(Object.fromEntries(covers)).toEqual(COVERS)
})
