/**
 * QUOI     — tests de supabase/functions/_shared/message-mail.ts : l'e-mail d'un message resté non lu.
 * POURQUOI — le fichier est pur (sans Deno) : on le teste ici, avec le reste.
 */
import { describe, expect, it } from 'vitest'
import { composeMessageEmail } from '../../../../supabase/functions/_shared/message-mail'

const base = { authorName: 'Lia', title: null, unread: 1, url: 'https://flw.sh/messages/c1' }

describe('composeMessageEmail', () => {
  it('une conversation à deux : « t’a écrit »', () => {
    expect(composeMessageEmail(base).subject).toBe('Lia t’a écrit sur Fellowship')
  })
  it('un groupe ou un sujet : le titre, entre guillemets', () => {
    expect(composeMessageEmail({ ...base, title: 'Covoit’' }).subject).toBe(
      'Lia a écrit dans « Covoit’ »',
    )
  })
  it('plusieurs messages en attente : le nombre des suivants', () => {
    expect(composeMessageEmail({ ...base, unread: 3 }).subject).toBe(
      'Lia t’a écrit sur Fellowship (+2)',
    )
  })
  it('mène à la conversation et dit comment la couper', () => {
    const mail = composeMessageEmail(base)
    expect(mail.text).toContain('https://flw.sh/messages/c1')
    expect(mail.html).toContain('href="https://flw.sh/messages/c1"')
    expect(mail.text).toContain('sourdine')
  })
  it('échappe un nom qui contient du HTML, sans toucher à l’objet', () => {
    const mail = composeMessageEmail({ ...base, authorName: '<b>Lia</b>' })
    expect(mail.html).not.toContain('<b>Lia</b>')
    expect(mail.html).toContain('&lt;b&gt;Lia&lt;/b&gt;')
    expect(mail.subject).toBe('<b>Lia</b> t’a écrit sur Fellowship')
  })
})
