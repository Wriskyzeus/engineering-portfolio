// The origin is on the workbench surface.
// X goes right, Y goes up, Z comes toward the visitor.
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
  bg.addColorStop(0, '#383737')
  bg.addColorStop(.83, '#242729')
  bg.addColorStop(1, '#111315')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  const glow = ctx.createRadialGradient(w*.34, h*.58, 0, w*.34, h*.58, w*.31)
  glow.addColorStop(0, '#ffdcac70')
  glow.addColorStop(.45, '#f7d5b22a')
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
      <hemisphereLight intensity={1.45} color="#fff5ee" groundColor="#ba9979" />
      {/* Fit the shadow depth range to the room. */}
      <directionalLight position={[-4,6,3]} intensity={2.05} color="#fff0dd"
        castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.00025}
        onUpdate={light => light.shadow.camera.updateProjectionMatrix()}
        shadow-camera-far={22} shadow-camera-left={-6} shadow-camera-right={6}
        shadow-camera-bottom={-5} shadow-camera-top={5} />
      <mesh position={[0,3.5,-2.4]}>
        <planeGeometry args={[32,8]} />
        <meshBasicMaterial map={wall} toneMapped={false} />
      </mesh>
      <group position={[signOffset, 2.38 + signWidth / 38, -2.395]}>
        <Nameplate width={signWidth * .94} />
      </group>
      <Bench />
      <group position={[lampX,.025,-1.28]} scale={lampScale}>
        <Lamp />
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
        <DeskCamera />
        <Room />
      </Canvas>
      <PortfolioMenu />
    </main>
  )
}
