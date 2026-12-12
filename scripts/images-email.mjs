/**
 * QUOI     — publie les images des e-mails : le dessin de chaque catégorie et le logo, en PNG.
 * POURQUOI — les messageries n'affichent pas le SVG. Les sources restent les SVG des affiches par
 *            défaut ; à relancer quand un dessin change.
 *
 *   node --env-file=.env scripts/images-email.mjs
 */
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'

const path = (relative) => fileURLToPath(new URL(`../apps/web-v2/${relative}`, import.meta.url))
const { storage } = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

async function publish(name, image) {
  const { error } = await storage
    .from('app-updates')
    .upload(`email/${name}.png`, await image.png().toBuffer(), { contentType: 'image/png', upsert: true })
  if (error) throw error
}

await publish('logo', sharp(path('public/logo.png')).resize({ width: 420 }))
const motifs = readdirSync(path('src/assets/posters')).filter((file) => file.endsWith('.svg'))
for (const file of motifs) {
  const drawing = sharp(path(`src/assets/posters/${file}`), { density: 300 })
  await publish(file.replace('.svg', ''), drawing.resize(280, 280, { fit: 'contain', background: '#0000' }))
}
process.stdout.write(`${motifs.length + 1} images publiées\n`)
