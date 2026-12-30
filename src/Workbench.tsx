// The origin is on the workbench surface.
// X goes right, Y goes up, Z comes toward the visitor.
import { useRef } from 'react'
import { useSurface, randomSource } from './surfaces'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { DeskCamera, initialView } from './DeskCamera'
import PortfolioMenu from './PortfolioMenu'
import Lamp from './Lamp'
import Bench from './Bench'
import Nameplate from './Nameplate'

const program = 'Electrical Engineering and Computer Technology'
const school = 'University of Ottawa'

function paintWall(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#363944')
  bg.addColorStop(.83, '#242931')
  bg.addColorStop(1, '#101317')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  const glow = ctx.createRadialGradient(w*.34, h*.58, 0, w*.34, h*.58, w*.31)
  glow.addColorStop(0, '#ffdcac44')
  glow.addColorStop(.45, '#f7d5b220')
  glow.addColorStop(1, '#fff4e000')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)
  // A band of angled daylight.
  const sun = ctx.createLinearGradient(w*.30, h*.52, w*.42, h*.14)
  for (const [distance, alpha] of [[0,0],[.08,.2],[.29,.24],[.34,.04],[.39,.16],[.65,.02],[.8,0]]) {
    sun.addColorStop(distance, 'rgba(255,223,190,' + alpha + ')')
  }
  ctx.fillStyle = sun
  ctx.fillRect(0, 0, w, h)
  const pixels = ctx.getImageData(0, 0, w, h)
  const rand = randomSource()
  for (let p = 0; p < pixels.data.length; p += 4) {
    const grain = (rand() - .5) * 12
    for (let c = 0; c < 3; c++) pixels.data[p+c] += grain
  }
  ctx.putImageData(pixels, 0, 0)
}

function Daylight() {
  const sun = useRef<THREE.DirectionalLight>(null)
  function followView(x: number, y: number) {
    // Keep the window to the left. Move the light source, so highlights
    // and cast shadows respond together while the lamp stays on its stand.
    sun.current?.position.set(-3.3 + 2.55*x, 4.8 + 1.2*y, 6.4)
  }
  return <>
    <DeskCamera onMove={followView} />
    <hemisphereLight intensity={1.05} color="#dbeaff" groundColor="#b99478" />
    <directionalLight ref={sun} position={[-3.3,4.8,6.4]} intensity={2.2} color="#fff1df"
      castShadow shadow-mapSize={[1536,1536]} shadow-bias={-.0002}
      shadow-radius={5} shadow-intensity={.68}
      onUpdate={light => light.shadow.camera.updateProjectionMatrix()}
      shadow-camera-far={25} shadow-camera-left={-8} shadow-camera-right={5}
      shadow-camera-bottom={-4} shadow-camera-top={6} />
  </>
}

function Room() {
  const aspect = useThree(s => s.size.width / Math.max(s.size.height, 1))
  const wall = useSurface(3072,1024,paintWall)
  // Give the lamp and sign more room on wide displays. Leave space for navigation.
  const extraWidth = THREE.MathUtils.clamp(aspect - 1.78, 0, 1.5)
  const signOffset = -.36 * THREE.MathUtils.smoothstep(aspect, 1.35, 1.6) - extraWidth * 1.08
  const signWidth = Math.min(5.64 + extraWidth * .48, 5.14 * aspect)
  const lampScale = THREE.MathUtils.lerp(Math.min(.62, aspect * .81), 1, THREE.MathUtils.smoothstep(aspect, 1.57, 1.76))
  // Reserve space for the elbow, even on narrow screens.
  const leftLimit = 2.62 * aspect - .86 * lampScale
  const lampX = -Math.min(4.02 + extraWidth * 2.24, 2.21 * aspect, leftLimit)
  return (
    <>
      <mesh position={[0,3.5,-2.4]} receiveShadow>
        <planeGeometry args={[32,8]} />
        <meshStandardMaterial map={wall} roughness={1} />
      </mesh>
      <group position={[signOffset, 2.38 + signWidth / 38, -2.395]}>
        <Nameplate width={signWidth * .94} />
      </group>
      <Bench />
      <group position={[lampX,.025,-1.28]} scale={lampScale}>
        <Lamp scale={lampScale} />
      </group>
    </>
  )
}

export default function Workbench() {
  return (
    <main style={{ height: '100dvh', background: '#1c1d20', color: 'white' }}>
      <h1 className="sr-only">Toufic Haddad</h1>
      <p className="sr-only">{program} · {school}</p>
      <Canvas shadows={{ type: THREE.PCFShadowMap }} frameloop="demand" dpr={[1,1.75]}
        camera={initialView}
        gl={{antialias:true}} fallback={<p>Toufic Haddad · {program} · {school}</p>}>
        <Daylight />
        <Room />
      </Canvas>
      <PortfolioMenu />
    </main>
  )
}
