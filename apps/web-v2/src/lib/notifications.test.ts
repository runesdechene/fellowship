/**
 * QUOI     — tests de lib/notifications.ts : une phrase et un lien par type, et le groupement par jour.
 * POURQUOI — la cloche n'affiche que ce qu'elle sait dire ; un type inconnu ne casse rien.
 */
import { describe, expect, it } from 'vitest'
import {
  KNOWN_TYPES,
  groupByDay,
  notificationPhrase,
  notificationView,
  pictureOf,
  withAccount,
  countLabel,
  unseenCount,
  type NotificationRow,
  type NotificationView,
} from './notifications'

const row = (type: string, data: Record<string, unknown>, created_at = '2026-10-09T10:00:00Z') =>
  ({ id: 'n1', actor_id: 'a1', type, data, read: false, created_at }) satisfies NotificationRow

const event = { event_id: 'e1', event_name: 'Arbor Pagan Fest' }

/** La phrase telle qu'on la lit, ses mots en gras entre ** . */
const said = (view: NotificationView | null) =>
  view?.text.map((part) => (typeof part === 'string' ? part : `**${part.strong}**`)).join('')

describe('notificationView', () => {
  it('une question sur un festival où tu vas', () => {
    const view = notificationView(
      row('thread_question', {
        ...event,
        actor_name: 'Marion',
        actor_avatar_url: 'a.png',
        thread_title: 'L’électricité est fournie ?',
      }),
    )
    expect(said(view)).toBe(
      '**Marion** pose une question sur Arbor Pagan Fest : « L’électricité est fournie ? »',
    )
    expect(view?.href).toBe('/evenements/e1#discussions')
    expect(view?.icon).toBe('question')
  })

  it('une réponse à ta question', () => {
    const view = notificationView(row('thread_reply', { ...event, actor_name: 'Lucas' }))
    expect(said(view)).toBe('**Lucas** a répondu à ta question sur Arbor Pagan Fest')
    expect(view?.href).toBe('/evenements/e1#discussions')
  })

  it('ta réponse choisie', () => {
    const view = notificationView(row('best_reply', event))
    expect(said(view)).toBe('**Arbor Pagan Fest** : ta réponse a été choisie')
  })

  it('une réponse à ton avis, un ami inscrit, une mise à jour, un abonné', () => {
    expect(said(notificationView(row('review_reply', { ...event, actor_name: 'Lina' })))).toBe(
      '**Lina** a répondu à ton avis sur Arbor Pagan Fest',
    )
    expect(said(notificationView(row('friend_going', { ...event, actor_name: 'Gautier' })))).toBe(
      '**Gautier** s’est inscrit à Arbor Pagan Fest, où tu vas aussi.',
    )
    expect(said(notificationView(row('event_updated', event)))).toBe(
      '**Arbor Pagan Fest** a été mis à jour.',
    )
    expect(said(notificationView(row('new_follower', { actor_name: 'Les Bijoux d’Ysée' })))).toBe(
      '**Les Bijoux d’Ysée** suit maintenant ta vitrine.',
    )
    const mention = notificationView(
      row('mention', { actor_name: 'Lia Céramique', conversation_id: 'c1', mot: 'Covoit’ ?' }),
    )
    expect(said(mention)).toBe('**Lia Céramique** t’a mentionné dans un sujet : « Covoit’ ? »')
    expect(mention?.href).toBe('/?discussion=c1')
  })

  it('un nouveau message : à deux ou dans un groupe, et jamais dans la cloche', () => {
    const data = { actor_name: 'Lia Céramique', conversation_id: 'c1' }
    const direct = notificationView(row('new_message', { ...data, title: null }))
    expect(said(direct)).toBe('**Lia Céramique** t’a écrit.')
    expect(direct?.href).toBe('/messages/c1')
    expect(said(notificationView(row('new_message', { ...data, title: 'Covoit’' })))).toBe(
      '**Lia Céramique** a écrit dans « Covoit’ ».',
    )
    expect(KNOWN_TYPES).not.toContain('new_message')
  })

  it('un type inconnu, ou un nom manquant, n’est pas affiché', () => {
    expect(notificationView(row('friend_note', event))).toBeNull()
    expect(notificationView(row('thread_reply', { event_id: 'e1' }))).toBeNull()
  })
})

describe('pictureOf', () => {
  it('ce qu’une personne a fait montre son visage, l’avatar noté à l’envoi en attendant', () => {
    expect(pictureOf('friend_going', { ...event, actor_id: 'p1', actor_name: 'Gautier' })).toEqual({
      kind: 'avatar',
      id: 'p1',
      name: 'Gautier',
      url: null,
    })
    expect(
      pictureOf('new_follower', { actor_id: 'p2', actor_name: 'Ysée', actor_avatar_url: 'y.png' }),
    ).toEqual({ kind: 'avatar', id: 'p2', name: 'Ysée', url: 'y.png' })
  })

  it('ce qui arrive à une date montre son affiche', () => {
    expect(pictureOf('event_updated', event)).toEqual({
      kind: 'poster',
      id: 'e1',
      name: 'Arbor Pagan Fest',
      url: null,
    })
  })

  it('le récapitulatif, ou une personne sans identifiant, garde l’icône', () => {
    expect(pictureOf('weekly_new_events', { count: 3 })).toBeNull()
    expect(pictureOf('friend_going', { ...event, actor_name: 'Gautier' })).toBeNull()
  })
})

describe('groupByDay', () => {
  const now = new Date(2026, 9, 9, 0, 30) // vendredi 9 octobre, 0 h 30
  const at = (date: Date) => {
    const view = notificationView(row('event_updated', event, date.toISOString()))
    if (!view) throw new Error('vue attendue')
    return view
  }

  it('aujourd’hui, cette semaine, plus tôt — sans groupe vide', () => {
    const groups = groupByDay(
      [at(new Date(2026, 9, 9, 0, 10)), at(new Date(2026, 9, 8, 23, 0)), at(new Date(2026, 8, 29))],
      now,
    )
    expect(groups.map((group) => [group.label, group.items.length])).toEqual([
      ['Aujourd’hui', 1],
      ['Cette semaine', 1],
      ['Plus tôt', 1],
    ])
  })

  it('omet un groupe vide', () => {
    expect(groupByDay([at(new Date(2026, 9, 9, 0, 10))], now).map((group) => group.label)).toEqual([
      'Aujourd’hui',
    ])
  })
})

describe('new_edition', () => {
  const edition = {
    event_id: 'e2',
    event_name: 'Les Aventuriales',
    start_date: '2027-09-24',
    end_date: '2027-09-26',
    previous_event_id: 'e1',
    previous_year: 2026,
  }
  it('annonce le retour du festival et rappelle l’année passée', () => {
    const view = notificationView(row('new_edition', edition))
    expect(view?.eyebrow).toBe('Nouvelle édition')
    expect(said(view)).toBe(
      '**Les Aventuriales** revient du 24 au 26 septembre 2027. Tu y étais en 2026.',
    )
    expect(view?.href).toBe('/evenements/e2')
    expect(view?.action).toEqual({ kind: 'mark', eventId: 'e2' })
    expect(view?.ownerId).toBe('a1')
  })
  it('sans dates, elle n’est pas affichée', () => {
    expect(notificationView(row('new_edition', { ...edition, start_date: undefined }))).toBeNull()
  })
})

describe('KNOWN_TYPES', () => {
  it('liste exactement les types que la cloche sait dire — la requête ne lit qu’eux', () => {
    const full = {
      ...event,
      actor_name: 'X',
      thread_title: 'Q',
      start_date: '2027-09-24',
      end_date: '2027-09-26',
      previous_year: 2026,
      deadline: '2026-10-14',
      days_left: 3,
      city: 'Lyon',
      count: 2,
      names: ['Foire de Brignoles', 'Play Azur Festival'],
      reason: { kind: 'near' },
      title: 'La nouvelle Fellowship est là',
      conversation_id: 'c1',
    }
    for (const type of KNOWN_TYPES) expect(notificationView(row(type, full))).not.toBeNull()
    expect(KNOWN_TYPES).toContain('thread_question')
    expect(KNOWN_TYPES).toEqual(
      expect.arrayContaining(['deadline_reminder', 'friend_added_event', 'weekly_new_events']),
    )
    expect(KNOWN_TYPES).not.toContain('friend_note')
  })
})

describe('les alertes planifiées', () => {
  it('le rappel de clôture', () => {
    const view = notificationView(
      row('deadline_reminder', { ...event, deadline: '2026-10-14', days_left: 7 }),
    )
    expect(said(view)).toBe(
      'Plus que **7 jours** pour candidater à **Arbor Pagan Fest** — clôture le 14 octobre.',
    )
    expect(view?.href).toBe('/evenements/e1')
    expect(view?.icon).toBe('deadline')
  })

  it('le rappel, la veille', () => {
    const view = notificationView(
      row('deadline_reminder', { ...event, deadline: '2026-10-14', days_left: 1 }),
    )
    expect(said(view)).toBe(
      'Plus que **1 jour** pour candidater à **Arbor Pagan Fest** — clôture le 14 octobre.',
    )
  })

  it('le rappel, le dernier jour', () => {
    const view = notificationView(
      row('deadline_reminder', { ...event, deadline: '2026-10-14', days_left: 0 }),
    )
    expect(said(view)).toBe('**Dernier jour** pour candidater à **Arbor Pagan Fest**.')
  })

  it('un rappel sans date limite ne s’affiche pas', () => {
    expect(notificationView(row('deadline_reminder', { ...event, days_left: 3 }))).toBeNull()
  })

  it('un ami a ajouté une date', () => {
    const view = notificationView(
      row('friend_added_event', {
        ...event,
        actor_name: 'Gautier',
        city: 'Lyon',
        start_date: '2027-07-03',
        end_date: '2027-07-05',
      }),
    )
    expect(said(view)).toBe(
      '**Gautier** a ajouté **Arbor Pagan Fest**, à Lyon du 3 au 5 juillet 2027.',
    )
    expect(view?.href).toBe('/evenements/e1')
    expect(view?.icon).toBe('friend')
  })

  it('un ami a ajouté une date sans ville', () => {
    const view = notificationView(
      row('friend_added_event', {
        ...event,
        actor_name: 'Gautier',
        city: null,
        start_date: '2027-07-03',
        end_date: '2027-07-05',
      }),
    )
    expect(said(view)).toBe('**Gautier** a ajouté **Arbor Pagan Fest**, du 3 au 5 juillet 2027.')
  })

  it('le récapitulatif de la semaine', () => {
    const view = notificationView(row('weekly_new_events', { count: 38 }))
    expect(said(view)).toBe('**38 nouveaux événements** sur Fellowship cette semaine.')
    expect(view?.href).toBe('/festivals')
    expect(view?.icon).toBe('explore')
  })

  it('le récapitulatif au singulier', () => {
    const view = notificationView(row('weekly_new_events', { count: 1 }))
    expect(said(view)).toBe('**1 nouvel événement** sur Fellowship cette semaine.')
  })

  it('un festival du jour mène à sa fiche', () => {
    const view = notificationView(
      row('daily_new_events', { count: 1, names: ['Foire de Brignoles'], event_id: 'e1' }),
    )
    expect(said(view)).toBe('**Foire de Brignoles** vient d’arriver sur Fellowship.')
    expect(view?.href).toBe('/evenements/e1')
  })

  it.each([
    [2, '**Foire A** et **Foire B** viennent d’arriver sur Fellowship.'],
    [3, '**Foire A**, **Foire B** et 1 autre festival viennent d’arriver sur Fellowship.'],
    [5, '**Foire A**, **Foire B** et 3 autres festivals viennent d’arriver sur Fellowship.'],
  ])('%i festivals du jour mènent à Explorer', (count, phrase) => {
    const view = notificationView(
      row('daily_new_events', { count, names: ['Foire A', 'Foire B'], event_id: 'e1' }),
    )
    expect(said(view)).toBe(phrase)
    expect(view?.href).toBe('/festivals')
  })

  it.each([
    [
      1,
      1,
      '**Foire A** vient d’arriver sur Fellowship. 1 autre festival t’attend après mai.',
      '/evenements/e1',
    ],
    [
      2,
      3,
      '**Foire A** et **Foire B** viennent d’arriver sur Fellowship. 3 autres festivals t’attendent après mai.',
      '/festivals',
    ],
    [
      0,
      1,
      '**1 nouveau festival** t’attend après mai. Passe en **formule Éclaireur** pour le voir.',
      '/pro',
    ],
    [
      0,
      2,
      '**2 nouveaux festivals** t’attendent après mai. Passe en **formule Éclaireur** pour les voir.',
      '/pro',
    ],
  ])('en gratuit, %i festivals ouverts et %i au-delà des 6 mois', (count, later, phrase, href) => {
    const names = ['Foire A', 'Foire B'].slice(0, count)
    const event_id = count > 0 ? 'e1' : null
    const view = notificationView(
      row('daily_new_events', { count, names, event_id, later, after: '2027-05-01' }),
    )
    expect(said(view)).toBe(phrase)
    expect(view?.href).toBe(href)
  })

  it('des festivals du jour sans nom ne s’affichent pas', () => {
    expect(notificationView(row('daily_new_events', { count: 2 }))).toBeNull()
  })

  it('un récapitulatif sans nombre ne s’affiche pas', () => {
    expect(notificationView(row('weekly_new_events', {}))).toBeNull()
  })
})

describe('suggestion', () => {
  const data = {
    event_id: 'e1',
    event_name: 'Fête des Remparts',
    city: 'Dinan',
    start_date: '2027-07-12',
    end_date: '2027-07-13',
    reason: { kind: 'similar', ref_name: 'Les Médiévales de Provins' },
  }
  it('dit le festival, la ville, les dates et la raison', () => {
    const said = notificationPhrase('suggestion', data)
    expect(said?.icon).toBe('suggestion')
    expect(said?.href).toBe('/evenements/e1')
    expect(said?.text).toEqual([
      { strong: 'Fête des Remparts' },
      ' à Dinan du 12 au 13 juillet pourrait t’intéresser : proche des Médiévales de Provins.',
    ])
  })
  it('sans ville, avec un ami', () => {
    const said = notificationPhrase('suggestion', {
      ...data,
      city: null,
      reason: { kind: 'friends', friend_name: 'Gautier', others: 0 },
    })
    expect(said?.text).toEqual([
      { strong: 'Fête des Remparts' },
      ' du 12 au 13 juillet pourrait t’intéresser : Gautier y va.',
    ])
  })
  it('une raison illisible n’affiche rien', () => {
    expect(notificationPhrase('suggestion', { ...data, reason: { kind: 'x' } })).toBeNull()
  })
})

describe('les Nouveautés', () => {
  const title = 'La nouvelle Fellowship est là'
  it('une mise à jour publiée mène à la page Nouveautés', () => {
    expect(notificationPhrase('app_update', { title, version: '3.0.0' })).toEqual({
      icon: 'update',
      text: ['Nouveauté : ', { strong: title }],
      href: '/nouveautes',
    })
  })
  it('une réponse à ton commentaire', () => {
    expect(notificationPhrase('app_update_reply', { title, actor_name: 'Gautier' })?.text).toEqual([
      { strong: 'Gautier' },
      ` a répondu à ton commentaire sur « ${title} »`,
    ])
  })
  it('un commentaire, pour les admins', () => {
    expect(
      notificationPhrase('app_update_comment', { title, actor_name: 'Gautier (Atelier)' })?.text,
    ).toEqual([{ strong: 'Gautier (Atelier)' }, ` a commenté « ${title} »`])
  })
  it('sans titre, rien n’est affiché', () => {
    expect(notificationPhrase('app_update', {})).toBeNull()
  })
})

describe('withAccount', () => {
  it('pose la casquette avant l’ancre, sans perdre les paramètres', () => {
    expect(withAccount('/evenements/e1#discussions', 'a1')).toBe(
      '/evenements/e1?compte=a1#discussions',
    )
    expect(withAccount('/festivals?vue=grille', 'a1')).toBe('/festivals?vue=grille&compte=a1')
  })
})

describe('unseenCount', () => {
  it('compte seulement ce qui est arrivé après la dernière ouverture', () => {
    const seen = new Date('2026-10-22T10:00:00Z')
    const dates = [new Date('2026-10-22T09:00:00Z'), new Date('2026-10-22T11:00:00Z')]
    expect(unseenCount(dates, seen)).toBe(1)
    expect(countLabel(12)).toBe('9+')
    expect(countLabel(3)).toBe('3')
  })
})
