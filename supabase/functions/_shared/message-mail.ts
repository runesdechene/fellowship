// message-mail : composer l'e-mail d'un message resté non lu (texte et HTML).
// Pur, sans Deno : testé par vitest depuis la V2 (apps/web-v2/src/lib/message-mail.test.ts).
// Spec : docs/superpowers/specs/2026-12-02-notifications-messages-design.md.

import { escape } from './update-mail.ts'

export function composeMessageEmail(o: {
  authorName: string
  /** Le titre d'un groupe ou d'un sujet ; null : une conversation à deux. */
  title: string | null
  /** Les messages en attente depuis le dernier passage. */
  unread: number
  url: string
}) {
  const said = o.title
    ? `${o.authorName} a écrit dans « ${o.title} »`
    : `${o.authorName} t’a écrit sur Fellowship`
  const subject = (o.unread > 1 ? `${said} (+${String(o.unread - 1)})` : said).replace(/[\r\n]+/g, ' ')
  const hint = 'Pour ne plus en recevoir de cette conversation, mets-la en sourdine dans Fellowship.'
  const text = `${subject}\n\nOuvrir la conversation : ${o.url}\n\n—\n${hint}`
  const html =
    `<h1 style="font-family:Georgia,serif;font-weight:400;font-size:26px">${escape(subject)}</h1>` +
    `<p><a href="${escape(o.url)}" style="display:inline-block;padding:10px 16px;border-radius:10px;` +
    `background:#1f1d1b;color:#ffffff;text-decoration:none">Ouvrir la conversation</a></p>` +
    `<p style="color:#8a857f;font-size:12px">— <br>${escape(hint)}</p>`
  return { subject, text, html }
}
