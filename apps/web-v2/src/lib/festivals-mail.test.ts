/**
 * QUOI     — tests de supabase/functions/_shared/festivals-mail.ts : l'e-mail du mardi.
 * POURQUOI — le fichier est pur (sans Deno) : on le teste ici, avec le reste.
 */
import { expect, it } from 'vitest'
import { composeFestivalsEmail } from '../../../../supabase/functions/_shared/festivals-mail'

const festival = {
  name: 'Foire <A>',
  city: 'Brignoles',
  start_date: '2027-07-03',
  end_date: '2027-07-05',
  slug: 'foire-a-2027',
}
const base = {
  festivals: [festival, { ...festival, name: 'Foire B', city: null }],
  appUrl: 'https://flw.sh',
  unsubscribeUrl: 'https://x.supabase.co/functions/v1/prospect-unsubscribe?t=abc',
}

it('annonce le nombre, au singulier comme au pluriel', () => {
  expect(composeFestivalsEmail(base).subject).toBe(
    '2 nouveaux festivals cette semaine sur Fellowship',
  )
  expect(composeFestivalsEmail({ ...base, festivals: [festival] }).subject).toBe(
    '1 nouveau festival cette semaine sur Fellowship',
  )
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

it('porte le lien de désinscription, en texte et en HTML', () => {
  const mail = composeFestivalsEmail(base)
  expect(mail.text).toContain(base.unsubscribeUrl)
  expect(mail.html).toContain(`href="${base.unsubscribeUrl}"`)
})
