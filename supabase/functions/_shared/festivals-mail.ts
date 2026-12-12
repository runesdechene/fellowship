// festivals-mail : composer l'e-mail du mardi, les festivals arrivés dans la semaine (texte et HTML).
// Maquette validée par Uriel le 12/12/2026 : une pile d'affiches, chacune dans la couleur, le dessin
// et la police de sa catégorie ; la vraie affiche remplace le dessin. Gmail ignore nos polices :
// chacune a son repli. Les dessins sont publiés par scripts/images-email.mjs.
// Pur, sans Deno : testé par vitest depuis la V2 (apps/web-v2/src/lib/festivals-mail.test.ts).

import { formatDateSpan, parseSqlDate } from '../send-push/phrases/dates.ts'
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

/** La vraie affiche, prête pour un `url('…')` ; null si l'adresse n'en est pas une. */
function posterUrl(imageUrl: string | null): string | null {
  if (!imageUrl?.startsWith('https://') || !URL.canParse(imageUrl)) return null
  const url = new URL(posterThumb(imageUrl, 420, 80)).href
  return escape(url.replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`))
}

/** Un nom long, ou un mot long, s'écrit plus petit. */
function titleFont(name: string, font: keyof typeof FONTS): string {
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length))
  const size = Math.min(name.length > 26 ? 30 : 38, (38 * 11) / Math.max(11, longest))
  const { css, scale } = FONTS[font]
  return css.replace('{size}', `${String(Math.round(size * scale))}px`)
}

export function composeFestivalsEmail(o: {
  festivals: NewFestival[]
  appUrl: string
  imagesUrl: string
  unsubscribeUrl: string
}) {
  const count = o.festivals.length
  const subject =
    `${NUMBERS[count - 1] ?? String(count)} ` +
    `${count === 1 ? 'nouveau festival' : 'nouveaux festivals'} cette semaine`
  const explore = `${o.appUrl}/explorer`
  const lines = o.festivals.map((festival) => {
    const span = formatDateSpan(parseSqlDate(festival.start_date), parseSqlDate(festival.end_date))
    return {
      festival,
      dates: `${span} ${festival.start_date.slice(0, 4)}`,
      url: `${o.appUrl}/evenements/${festival.slug}`,
    }
  })

  const text =
    `${subject}\n\n` +
    lines
      .map(({ festival, dates, url }) =>
        [festival.name, festival.city ? `${festival.city}, ${dates}` : dates, url].join('\n'),
      )
      .join('\n\n') +
    `\n\nVoir tous les festivals : ${explore}\n\n—\n` +
    `Tu ne veux plus recevoir ces e-mails ? Se désinscrire : ${o.unsubscribeUrl}`

  const bands = lines.map(({ festival, dates, url }) => {
    const category = posterCategory(festival.tags)
    const [background, ink, font] = COVERS[category] ?? COVERS.autre!
    const poster = posterUrl(festival.image_url)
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
    `<tr><td style="padding:0 0 28px"><h1 style="margin:0;color:#1f1d1b;letter-spacing:-.01em;` +
    `font:400 46px/1.02 'Instrument Serif',Georgia,serif">${escape(subject)}</h1></td></tr>` +
    bands.join('') +
    `<tr><td style="padding:22px 0 0"><a href="${escape(explore)}" style="display:inline-block;` +
    `padding:14px 22px;border-radius:12px;background:#1f1d1b;color:#ffffff;text-decoration:none;` +
    `font:600 15px/1.3 ${SANS}">Voir tous les festivals</a></td></tr>` +
    `<tr><td style="padding:44px 0 0;color:#6f6b66;font:400 13px/1.6 ${SANS}">` +
    `Tu reçois cet e-mail le mardi, quand de nouveaux festivals arrivent sur Fellowship.<br>` +
    `<a href="${escape(o.unsubscribeUrl)}" style="color:#6f6b66">Se désinscrire</a></td></tr>` +
    `</table></td></tr></table></body></html>`
  return { subject, text, html }
}
