import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils } from 'three'

// Keep the camera level. A longer lens lets us see the desktop and the
// top surfaces of the letters without making the wall converge overhead.
const height = 5.35
const distance = 13.8
const wallZ = -2.4
const deskLine = .565 // fraction of the viewport down to the back of the desk
export const initialView = {
  position: [0, height, distance] as [number, number, number],
  fov: 21, near: .1, far: 40,
}

// Travel in scene units from the centre to each edge of the preview.
const horizontal = .56
const vertical = .21
const response = 6

export function DeskCamera({ onMove }: { onMove: (x: number, y: number) => void }) {
  const canvas = useThree(state => state.gl.domElement)
  const invalidate = useThree(state => state.invalidate)
  const target = useRef({ x: 0, y: 0 })
  const snap = useRef(true)

  useEffect(() => {
    const area = canvas.closest<HTMLElement>('.portfolio') ?? canvas
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    function centre() {
      target.current.x = 0
      target.current.y = 0
      snap.current = reduced.matches || document.hidden
      invalidate()
    }

    function follow(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || reduced.matches || event.buttons) return
      const box = canvas.getBoundingClientRect()
      if (!box.width || !box.height) return
      // Convert screen coordinates to a range of -1 to +1 around the centre.
      target.current.x = MathUtils.clamp(2 * (event.clientX - box.left) / box.width - 1, -1, 1)
      target.current.y = MathUtils.clamp(1 - 2 * (event.clientY - box.top) / box.height, -1, 1)
      invalidate()
    }

    area.addEventListener('pointermove', follow)
    area.addEventListener('pointerleave', centre)
    area.addEventListener('pointercancel', centre)
    window.addEventListener('blur', centre)
    window.addEventListener('resize', centre)
    document.addEventListener('visibilitychange', centre)
    reduced.addEventListener('change', centre)
    return () => {
      area.removeEventListener('pointermove', follow)
      area.removeEventListener('pointerleave', centre)
      area.removeEventListener('pointercancel', centre)
      window.removeEventListener('blur', centre)
      window.removeEventListener('resize', centre)
      document.removeEventListener('visibilitychange', centre)
      reduced.removeEventListener('change', centre)
    }
  }, [canvas, invalidate])

  useFrame(({ camera, size }, delta) => {
    // Ease into position. Limit the time step after an idle period to avoid jumps.
    const dt = Math.min(delta, 1 / 20)
    const scale = Math.min(1, size.width / Math.max(1, size.height))
    const x = horizontal * scale * target.current.x
    const y = height + vertical * scale * target.current.y
    const pos = camera.position
    if (snap.current || Math.abs(pos.x - x) + Math.abs(pos.y - y) < .0005) {
      pos.set(x, y, distance)
      snap.current = false
    } else {
      pos.x = MathUtils.damp(pos.x, x, response, dt)
      pos.y = MathUtils.damp(pos.y, y, response, dt)
      // With frameloop="demand", stop requesting frames once the camera settles.
      invalidate()
    }
    // Share the eased motion, including reduced-motion and pointer-leave resets.
    onMove(pos.x / horizontal, (pos.y - height) / vertical)
    if (!('isPerspectiveCamera' in camera) || !size.width || !size.height) return

    // Shift the lens instead of tilting or turning the camera. The desk centre
    // stays fixed as the eye moves, so closer objects move more than the wall.
    camera.rotation.set(0, 0, 0)
    const focalPx = size.height / (2 * Math.tan(MathUtils.degToRad(camera.fov) / 2))
    const framing = (.5 - deskLine) * size.height + height * focalPx / (distance - wallZ)
    const shiftX = -pos.x * focalPx / distance
    const shiftY = framing + (pos.y - height) * focalPx / distance
    camera.setViewOffset(size.width, size.height, shiftX, shiftY, size.width, size.height)
  })
  return null
}
