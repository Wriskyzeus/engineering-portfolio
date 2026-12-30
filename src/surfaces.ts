import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

// Paint the surfaces once, locally, without downloading textures.
type Paint = (ctx: CanvasRenderingContext2D, width: number, height: number) => void

export function useSurface(width: number, height: number, paint: Paint) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    paint(canvas.getContext('2d')!, width, height)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 4
    return map
  }, [width, height, paint])
  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

// A repeatable grain pattern keeps the surfaces stable across reloads.
export function randomSource() {
  let state = 125
  return () => {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 4294967296
  }
}
