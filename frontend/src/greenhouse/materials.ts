import { useEffect, useMemo } from 'react'
import * as T from 'three'

export function randomizer(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function surface(kind: 'wood' | 'soil' | 'concrete') {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const random = randomizer(429)
  ctx.fillStyle = { wood: '#99704a', soil: '#67503a', concrete: '#b0aba0' }[kind]
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 12500; i++) {
    const x = random() * 256
    const y = random() * 256
    ctx.fillStyle = random() < 0.5 ? '#ffffff16' : '#160b0270'
    if (kind === 'wood') ctx.fillRect(x, y, 9 + random() * 95, 0.3 + random() * 0.8)
    else {
      const size = kind === 'soil' ? 1 + random() * 4 : 0.4 + random() * 1.5
      ctx.fillRect(x, y, size, size * 0.64)
    }
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function useSurfaces() {
  const maps = useMemo(() => ({ wood: surface('wood'), soil: surface('soil'), concrete: surface('concrete') }), [])
  useEffect(() => () => Object.values(maps).forEach((map) => map.dispose()), [maps])
  return maps
}
