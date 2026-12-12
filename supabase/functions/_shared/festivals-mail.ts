// festivals-mail : composer l'e-mail du mardi, les festivals arrivés dans la semaine (texte et HTML).
// Pur, sans Deno : testé par vitest depuis la V2 (apps/web-v2/src/lib/festivals-mail.test.ts).

import { formatDateSpan, parseSqlDate } from '../send-push/phrases/dates.ts'
import { escape } from './update-mail.ts'

export interface NewFestival {
  name: string
  city: string | null
  start_date: string
  end_date: string
  slug: string
}

export function composeFestivalsEmail(o: {
  festivals: NewFestival[]
  appUrl: string
  unsubscribeUrl: string
}) {
  const count = o.festivals.length
  const subject =
    count === 1
      ? '1 nouveau festival cette semaine sur Fellowship'
      : `${String(count)} nouveaux festivals cette semaine sur Fellowship`
  const lines = o.festivals.map((festival) => {
    const span = formatDateSpan(parseSqlDate(festival.start_date), parseSqlDate(festival.end_date))
    const dates = `${span} ${festival.start_date.slice(0, 4)}`
    return {
      name: festival.name,
      where: festival.city ? `${festival.city}, ${dates}` : dates,
      url: `${o.appUrl}/evenements/${festival.slug}`,
    }
  })
  const intro = 'Voici ce qui est arrivé dans l’agenda ces sept derniers jours.'
  const explore = `${o.appUrl}/explorer`
  const text =
    `${subject}\n\n${intro}\n\n` +
    lines.map((line) => `${line.name}\n${line.where}\n${line.url}`).join('\n\n') +
    `\n\nVoir tous les festivals : ${explore}\n\n—\n` +
    `Tu ne veux plus recevoir ces e-mails ? Se désinscrire : ${o.unsubscribeUrl}`
  const html =
    `<h1 style="font-family:Georgia,serif;font-weight:400;font-size:30px">${escape(subject)}</h1>` +
    `<p>${intro}</p>` +
    lines
      .map(
        (line) =>
          `<p><a href="${escape(line.url)}" style="color:#1f1d1b;font-weight:bold">${escape(line.name)}</a>` +
          `<br>${escape(line.where)}</p>`,
      )
      .join('') +
    `<p><a href="${escape(explore)}" style="display:inline-block;padding:10px 16px;border-radius:10px;` +
    `background:#1f1d1b;color:#ffffff;text-decoration:none">Voir tous les festivals</a></p>` +
    `<p style="color:#8a857f;font-size:12px">— <br>Tu ne veux plus recevoir ces e-mails ? ` +
    `<a href="${escape(o.unsubscribeUrl)}">Se désinscrire</a></p>`
  return { subject, text, html }
}
