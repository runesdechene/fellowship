/**
 * QUOI     — le fond de la carte d'un arrivant : la bannière de sa vitrine, sinon la couleur de
 *            son avatar.
 * POURQUOI — Uriel, 01/12/2026 : des arrivées toutes orange se ressemblaient.
 * ATTENTION — c'est un décor : une lecture ratée, une image illisible, et la carte garde sa
 *            couleur de repos. `crossOrigin` se pose AVANT `src`, sinon le canevas est illisible.
 */
import { useEffect, useState } from 'react'
import { tintOf } from '@/lib/image-tint'
import { posterThumb } from '@/lib/poster-thumb'
import { supabase } from '@/lib/supabase'

/** Quelques centaines de points suffisent à donner la teinte. */
const SAMPLE = 24

export interface ArrivalLook {
  banner: { url: string; position: number } | null
  tint: string | null
}

function readTint(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onerror = () => resolve(null)
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = SAMPLE
        const context = canvas.getContext('2d')
        context?.drawImage(image, 0, 0, SAMPLE, SAMPLE)
        resolve(context ? tintOf(context.getImageData(0, 0, SAMPLE, SAMPLE).data) : null)
      } catch {
        resolve(null)
      }
    }
    image.src = posterThumb(url, SAMPLE * 2)
  })
}

async function loadLook(actorId: string, avatarUrl: string | null): Promise<ArrivalLook> {
  const { data } = await supabase
    .from('entities')
    .select('banner_url, banner_position')
    .eq('actor_id', actorId)
    .maybeSingle()
  if (data?.banner_url) {
    return { banner: { url: data.banner_url, position: data.banner_position }, tint: null }
  }
  return { banner: null, tint: avatarUrl ? await readTint(avatarUrl) : null }
}

export function useArrivalLook(actorId: string, avatarUrl: string | null): ArrivalLook {
  const [look, setLook] = useState<ArrivalLook>({ banner: null, tint: null })

  useEffect(() => {
    let cancelled = false
    async function run() {
      const next = await loadLook(actorId, avatarUrl)
      if (cancelled) return
      setLook(next)
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [actorId, avatarUrl])

  return look
}
