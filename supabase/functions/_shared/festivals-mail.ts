// festivals-mail : composer l'e-mail du mardi (texte et HTML) : les arrivées et le réseau en chiffres et
// en visages, puis les festivals ajoutés dans la semaine.
// Maquette validée par Uriel le 12/12/2026 : une pile d'affiches, chacune dans la couleur, le dessin
// et la police de sa catégorie ; la vraie affiche remplace le dessin. En gratuit, les festivals que
// l'Explorer cache (au-delà de 6 mois) ne donnent que leur dessin et leur mois. Gmail ignore nos
// polices : chacune a son repli. Les dessins sont publiés par scripts/images-email.mjs.
// Pur, sans Deno : testé par vitest depuis la V2 (apps/web-v2/src/lib/festivals-mail.test.ts).

import { formatDateSpan, monthName, monthsAhead, parseSqlDate } from '../send-push/phrases/dates.ts'
import { FREE_MONTHS, lastOpenMonth } from '../send-push/phrases/explorer.ts'
import { posterCategory } from './category-slug.ts'
import { posterThumb } from './poster-thumb.ts'
import { escape } from './update-mail.ts'

export interface NewFestival {
  name: string
  city: string | null
  start_date: string
  end_date: string
  slug: string
  tags: string[] | null
  image_url: string | null
}

export interface Person {
  name: string
  avatar: string | null
}

const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Instrument+Serif' +
  '&family=Cormorant:wght@600;700&family=Syne:wght@800&family=Unbounded:wght@700&family=Caprasimo' +
  '&family=Bagel+Fat+One&family=Grenze+Gotisch:wght@900&display=swap'
const SANS = 'Inter,Arial,sans-serif'

// `scale` : ces polices n'ont pas toutes la même largeur à taille égale.
const FONTS = {
  cormorant: { css: "700 {size}/1.06 'Cormorant',Georgia,serif", scale: 1.12 },
  'cormorant-light': { css: "600 {size}/1.06 'Cormorant',Georgia,serif", scale: 1.12 },
  syne: { css: "800 {size}/1.06 'Syne',Arial,sans-serif", scale: 0.82 },
  unbounded: { css: "700 {size}/1.06 'Unbounded',Arial,sans-serif", scale: 0.72 },
  caprasimo: { css: "400 {size}/1.06 'Caprasimo',Georgia,serif", scale: 0.95 },
  bagel: { css: "400 {size}/1.06 'Bagel Fat One',Arial,sans-serif", scale: 1 },
  gothic: { css: "900 {size}/1.06 'Grenze Gotisch',Georgia,serif", scale: 1.15 },
}

/** [fond, encre, police] : la palette des affiches par défaut de 2-semantic.css (un test les compare). */
export const COVERS: Record<string, [string, string, keyof typeof FONTS]> = {
  'fete-medievale': ['#6e2417', '#f6e7cf', 'cormorant'],
  fantastique: ['#241c3d', '#e9d39a', 'cormorant-light'],
  geek: ['#1f3b6b', '#fff', 'unbounded'],
  'convention-jeu': ['#1e4d52', '#e9d39a', 'bagel'],
  'festival-musique': ['#2f6f63', '#fff4dc', 'bagel'],
  'festival-metal': ['#1a1918', '#e9e4da', 'gothic'],
  foire: ['#b8322a', '#f6e7cf', 'caprasimo'],
  marche: ['#f3e4cc', '#1f3d2b', 'syne'],
  salon: ['#3b1f4a', '#f6e7cf', 'unbounded'],
  litteraire: ['#3b2a22', '#e9dcc6', 'cormorant-light'],
  historique: ['#23313d', '#efe3cc', 'cormorant'],
  exposition: ['#5e7461', '#f6e7cf', 'cormorant'],
  tatouage: ['#e9dcc6', '#1d1412', 'syne'],
  'marche-noel': ['#163f33', '#f6e7cf', 'caprasimo'],
  'marche-createurs': ['#f2c9be', '#8a2e1e', 'bagel'],
  brocante: ['#1e4d52', '#f6e7cf', 'cormorant'],
  culturel: ['#2a1a1f', '#f6e7cf', 'cormorant'],
  terroir: ['#4a5a2a', '#f6e7cf', 'caprasimo'],
  outdoor: ['#2f5d73', '#f6e7cf', 'unbounded'],
  gastronomique: ['#e3a85f', '#3b2a22', 'cormorant'],
  autre: ['#964623', '#f6e7cf', 'bagel'],
}

const NUMBERS = [
  'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix', 'Onze', 'Douze',
  'Treize', 'Quatorze',
]

/** Une image déposée par un membre, prête pour un attribut ou un `url('…')` ; null si l'adresse n'en est pas une. */
function imageAt(imageUrl: string | null, width: number): string | null {
  if (!imageUrl?.startsWith('https://') || !URL.canParse(imageUrl)) return null
  const url = new URL(posterThumb(imageUrl, width, 80)).href
  return escape(url.replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`))
}

/** Un nom long, ou un mot long, s'écrit plus petit. */
function titleFont(name: string, font: keyof typeof FONTS): string {
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length))
  const size = Math.min(name.length > 26 ? 30 : 38, (38 * 11) / Math.max(11, longest))
  const { css, scale } = FONTS[font]
  return css.replace('{size}', `${String(Math.round(size * scale))}px`)
}

const ROUND =
  'display:inline-block;width:52px;height:52px;border-radius:26px;vertical-align:top;' +
  'margin:0 5px 5px 0;text-align:center'
// Les fonds des initiales, pris dans la palette des affiches.
const TINTS = ['fete-medievale', 'geek', 'festival-musique', 'autre', 'salon', 'terroir', 'outdoor']

function face({ name, avatar }: Person): string {
  const image = imageAt(avatar, 156)
  if (image) {
    return `<img src="${image}" width="52" height="52" alt="${escape(name)}" style="${ROUND};object-fit:cover">`
  }
  const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0)
  const [background, ink] = COVERS[TINTS[sum % TINTS.length]!]!
  return (
    `<span style="${ROUND};background:${background};color:${ink};` +
    `font:400 27px/52px 'Instrument Serif',Georgia,serif">${escape([...name][0]?.toUpperCase() ?? '')}</span>`
  )
}

/** Six ronds au plus, les photos d'abord ; une photo déjà montrée (`shown`) passe à la fin. */
function faces(people: Person[], shown: Person[] = []): string {
  const rank = (person: Person) =>
    !person.avatar ? 1 : shown.some(({ avatar }) => avatar === person.avatar) ? 2 : 0
  const sorted = [...people].sort((a, b) => rank(a) - rank(b))
  if (sorted.length <= 6) return sorted.map(face).join('')
  return (
    sorted.slice(0, 5).map(face).join('') +
    `<span style="${ROUND};background:#f2f0ec;color:#1f1d1b;font:600 16px/52px ${SANS}">` +
    `+${String(sorted.length - 5)}</span>`
  )
}

const plural = (count: number, one: string, many: string) => `${String(count)} ${count === 1 ? one : many}`

function heading(level: 1 | 2, title: string): string {
  return (
    `<h${String(level)} style="margin:0;color:#1f1d1b;letter-spacing:-.01em;` +
    `font:400 42px/1.02 'Instrument Serif',Georgia,serif">${escape(title)}</h${String(level)}>`
  )
}

function button(label: string, url: string, background: string): string {
  return (
    `<a href="${escape(url)}" style="display:inline-block;padding:14px 22px;border-radius:12px;` +
    `background:${background};color:#ffffff;text-decoration:none;font:600 15px/1.3 ${SANS}">${label}</a>`
  )
}

export function composeFestivalsEmail(o: {
  /** Les exposants arrivés dans la semaine. */
  arrived: Person[]
  /** Le réseau de la personne : qui a bougé, et vers combien de festivals. */
  network: { people: Person[]; dates: number }
  festivals: NewFestival[]
  pro: boolean
  today: Date
  appUrl: string
  imagesUrl: string
  unsubscribeUrl: string
}) {
  const count = o.festivals.length
  const fresh =
    `${NUMBERS[count - 1] ?? String(count)} ` +
    (count === 1 ? 'nouveau festival' : 'nouveaux festivals')
  const moved = o.network.dates > 0
  const subject = moved ? 'Ton réseau bouge cette semaine' : `${fresh} cette semaine`
  const explore = `${o.appUrl}/festivals`
  const community = `${o.appUrl}/communaute`
  const limit = monthsAhead(o.today, FREE_MONTHS)
  const isOpen = (festival: NewFestival) => o.pro || parseSqlDate(festival.start_date) < limit
  const hidden = o.festivals.filter((festival) => !isOpen(festival))

  // Les espaces insécables évitent un mot seul à la ligne sur téléphone.
  const arrivals = plural(o.arrived.length, 'exposant est arrivé', 'exposants sont arrivés') + ' cette\u00a0semaine'
  const inSight = `Ton réseau a ${plural(o.network.dates, 'festival', 'festivals')} en\u00a0vue`
  const added = plural(count, 'festival ajouté', 'festivals ajoutés')
  const teaser =
    plural(hidden.length, 'festival t’attend', 'festivals t’attendent') +
    ` après\u00a0${monthName(lastOpenMonth(o.today, FREE_MONTHS))}`
  const teaserEnd = ` pour ${hidden.length === 1 ? 'le' : 'les'} voir et candidater avant les\u00a0autres.`

  const line = (festival: NewFestival) => {
    const span = formatDateSpan(parseSqlDate(festival.start_date), parseSqlDate(festival.end_date))
    const dates = `${span} ${festival.start_date.slice(0, 4)}`
    return {
      festival,
      dates,
      where: festival.city ? `${festival.city}, ${dates}` : dates,
      url: `${o.appUrl}/evenements/${festival.slug}`,
    }
  }
  const lines = o.festivals.filter(isOpen).map(line)

  const text =
    [
      subject,
      ...(o.arrived.length > 0 ? [arrivals] : []),
      ...(moved ? [inSight] : []),
      ...(o.arrived.length > 0 || moved ? [`Voir la communauté : ${community}`] : []),
      ...(count > 0 ? [added] : []),
      ...lines.map(({ festival, where, url }) => [festival.name, where, url].join('\n')),
      ...(hidden.length > 0
        ? [`${teaser}. Passe en formule Éclaireur${teaserEnd}\n${o.appUrl}/pro`]
        : []),
    ].join('\n\n') +
    `\n\nVoir tous les festivals : ${explore}\n\n—\n` +
    `Tu ne veux plus recevoir ces e-mails ? Se désinscrire : ${o.unsubscribeUrl}`

  // Le premier titre de l'e-mail est un h1, les suivants des h2.
  let level: 1 | 2 = 1
  const title = (words: string) => {
    const html = heading(level, words)
    level = 2
    return html
  }
  const summary = (row: string, words: string) =>
    `<tr><td style="padding:0 0 34px"><a href="${escape(community)}" style="display:block;color:#1f1d1b;` +
    `text-decoration:none">${row}<div style="padding:7px 0 0">${title(words)}</div></a></td></tr>`
  const summaries =
    (o.arrived.length > 0 ? summary(faces(o.arrived), arrivals) : '') +
    (moved ? summary(faces(o.network.people, o.arrived), inSight) : '') +
    (o.arrived.length > 0 || moved
      ? `<tr><td style="padding:0 0 58px">` +
        `${button(moved ? 'Voir mon réseau' : 'Voir la communauté', community, '#1f1d1b')}</td></tr>`
      : '')

  // Deux vignettes au plus : trois ne tiennent pas sur un téléphone.
  const tiles = hidden.slice(0, 2).map((festival) => {
    const category = posterCategory(festival.tags)
    const [background, ink] = COVERS[category] ?? COVERS.autre!
    return (
      `<td width="112" style="width:112px;padding:0 8px 0 0"><table role="presentation" width="104" ` +
      `cellpadding="0" cellspacing="0" bgcolor="${background}" style="background:${background};border-radius:10px">` +
      `<tr><td align="center" style="padding:16px 0 8px"><img src="${escape(o.imagesUrl)}/${category}.png" ` +
      `width="68" alt="" style="display:block;border:0"></td></tr><tr><td align="center" ` +
      `style="padding:0 4px 13px;color:${ink};font:500 14px/1.3 ${SANS}">` +
      `${monthName(parseSqlDate(festival.start_date))}</td></tr></table></td>`
    )
  })
  const teaserRow =
    hidden.length === 0
      ? ''
      : `<tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" ` +
        `cellspacing="0" bgcolor="#f2f0ec" style="background:#f2f0ec;border-radius:14px"><tr>` +
        `<td style="padding:24px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>` +
        `${tiles.join('')}</tr></table><div style="padding:20px 0 0;color:#1f1d1b;` +
        `font:400 32px/1.08 'Instrument Serif',Georgia,serif">${teaser}</div>` +
        `<div style="padding:8px 0 20px;color:#5c5853;font:400 15px/1.5 ${SANS}">Passe en ` +
        `<b style="font-weight:600;color:#1f1d1b">formule Éclaireur</b>${teaserEnd}</div>` +
        button('Découvrir l’Éclaireur', `${o.appUrl}/pro`, '#964623 linear-gradient(90deg,#964623,#cf9251)') +
        `</td></tr></table></td></tr>`

  const bands = lines.map(({ festival, dates, url }) => {
    const category = posterCategory(festival.tags)
    const [background, ink, font] = COVERS[category] ?? COVERS.autre!
    const poster = imageAt(festival.image_url, 420)
    const href = escape(url)
    const picture = poster
      ? `<td width="36%" background="${poster}" style="width:36%;height:210px;` +
        `background:${background} url('${poster}') top center/cover no-repeat">` +
        `<a href="${href}" style="display:block;height:210px;font-size:0">&nbsp;</a></td>`
      : `<td width="36%" align="center" valign="middle" style="width:36%;height:210px">` +
        `<a href="${href}"><img src="${escape(o.imagesUrl)}/${category}.png" width="136" alt="" ` +
        `style="width:74%;max-width:136px;display:block;margin:0 auto;border:0"></a></td>`
    const city = festival.city ? `${escape(festival.city)}<br>` : ''
    return (
      `<tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" ` +
      `cellspacing="0" bgcolor="${background}" style="background:${background};border-radius:14px;` +
      `overflow:hidden;border-collapse:separate"><tr>${picture}` +
      `<td valign="middle" style="padding:24px 24px 24px ${poster ? '24px' : '6px'}">` +
      `<a href="${href}" style="display:block;color:${ink};text-decoration:none">` +
      `<span style="display:block;font:${titleFont(festival.name, font)}">${escape(festival.name)}</span>` +
      `<span style="display:block;padding-top:14px;font:500 15px/1.45 ${SANS}">${city}${dates}</span>` +
      `</a></td></tr></table></td></tr>`
    )
  })

  const html =
    `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light">` +
    `<title>${escape(subject)}</title><link rel="stylesheet" href="${escape(FONTS_URL)}"></head>` +
    `<body style="margin:0;background:#ffffff"><table role="presentation" width="100%" cellpadding="0" ` +
    `cellspacing="0"><tr><td align="center" style="padding:32px 14px 40px">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" ` +
    `style="max-width:600px;text-align:left">` +
    `<tr><td style="padding:0 0 34px"><a href="${escape(o.appUrl)}"><img src="${escape(o.imagesUrl)}/logo.png" ` +
    `width="138" alt="Fellowship" style="display:block;border:0"></a></td></tr>` +
    summaries +
    (count > 0 ? `<tr><td style="padding:0 0 22px">${title(added)}</td></tr>` : '') +
    bands.join('') +
    teaserRow +
    `<tr><td style="padding:22px 0 0"><a href="${escape(explore)}" style="color:#1f1d1b;` +
    `font:600 15px/1.3 ${SANS}">Voir tous les festivals</a></td></tr>` +
    `<tr><td style="padding:44px 0 0;color:#6f6b66;font:400 13px/1.6 ${SANS}">` +
    `Tu reçois cet e-mail le mardi, quand il y a du nouveau sur Fellowship.<br>` +
    `<a href="${escape(o.unsubscribeUrl)}" style="color:#6f6b66">Se désinscrire</a></td></tr>` +
    `</table></td></tr></table></body></html>`
  return { subject, text, html }
}
