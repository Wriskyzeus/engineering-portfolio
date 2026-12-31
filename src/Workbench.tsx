// The origin is on the workbench surface.
// X goes right, Y goes up, Z comes toward the visitor.
import { useMemo, useRef } from 'react'
import { useSurface, randomSource } from './surfaces'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { DeskCamera, initialView } from './DeskCamera'
import Lamp from './Lamp'
import Bench from './Bench'
import Nameplate from './Nameplate'
import { DisplayControls, ProjectModels, deskLayout, type DisplayRefs } from "./ProjectDisplay"
import type { Controls } from "./projects"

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
  // Choose once at mount to avoid reallocating shadow buffers on resize.
  const resolution = useRef(window.innerWidth < 800 ? 1024 : 1536).current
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
      castShadow shadow-mapSize={[resolution,resolution]} shadow-bias={-.0002} shadow-normalBias={.009}
      shadow-radius={5 * resolution / 1536} shadow-intensity={.68}
      onUpdate={light => light.shadow.camera.updateProjectionMatrix()}
      shadow-camera-far={25} shadow-camera-left={-8} shadow-camera-right={5}
      shadow-camera-bottom={-4} shadow-camera-top={6} />
  </>
}

function Room({ refs }: { refs: DisplayRefs }) {
  const sign = useRef<THREE.Group>(null)
  const point = useMemo(() => new THREE.Vector3(), [])
  const invalidate = useThree(state => state.invalidate)
  const reduceMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), [])
  const { width, height } = useThree(s => s.size)
  const aspect = width / Math.max(height, 1)
  const wall = useSurface(3072,1024,paintWall)
  // Give the lamp and sign more room on wide displays. Leave space for navigation.
  const extraWidth = THREE.MathUtils.clamp(aspect - 1.78, 0, 1.5)
  const signOffset = -.36 * THREE.MathUtils.smoothstep(aspect, 1.35, 1.6) - extraWidth * 1.08
  const signWidth = Math.min(5.64 + extraWidth * .48, 5.14 * aspect)
  // At short heights the folded Menu button can cover the right of the
  // name. Keep the full sign below it when their horizontal spans meet.
  const compact = width < 960 || height < 480
  const rightEdge = width / 2 + (signOffset + signWidth * .48) * height / 6
  const clearance = compact && rightEdge > width - 136
    ? Math.max(0, 70 - height * .07) * 6 / Math.max(height, 1)
    : 0
  const { lampX, lampScale, lampZ } = deskLayout(width, height)
  // Follow the sign with a native keyboard-accessible button, including parallax.
  useFrame(({ camera }, dt) => {
    const obj = sign.current
    const button = refs.root.current?.querySelector<HTMLElement>('.sign-link')
    if (!obj || !button || !width || !height) return
    const target = refs.hover.current === 'name' && !reduceMotion.matches ? 1.055 : 1
    const scale = THREE.MathUtils.damp(obj.scale.x, target, 13, Math.min(dt, .05))
    if (Math.abs(target - scale) > .0001) {
      obj.scale.setScalar(scale)
      invalidate()
    } else obj.scale.setScalar(target)
    camera.updateMatrixWorld()
    const {x,y,z} = obj.position
    point.set(x, y, z + .12).project(camera)
    const w = signWidth * .94 * 2.696 * height / (13.8 - z - .12)
    button.style.left = ((1 + point.x) * width / 2) + 'px'
    button.style.top = ((1 - point.y) * height / 2 - w * .106) + 'px'
    button.style.width = w * 1.04 + 'px'
    button.style.height = Math.max(42, w * .181) + 'px'
  })
  return (
    <>
      <mesh position={[0,3.5,-2.4]} receiveShadow>
        <planeGeometry args={[32,8]} />
        <meshStandardMaterial map={wall} roughness={1} />
      </mesh>
      <group ref={sign} position={[signOffset, 2.38 + signWidth / 38 - clearance, -2.395]}>
        <Nameplate width={signWidth * .94} />
      </group>
      <Bench />
      <group position={[lampX,.025,lampZ]} scale={lampScale}>
        <Lamp scale={lampScale} />
      </group>
    </>
  )
}

export default function Workbench(controls: Controls) {
  const refs=useMemo<DisplayRefs>(()=>({root:{current:null},hover:{current:null},redraw:{current:null}}),[])
  return (
    <>
    <Canvas shadows={{ type: THREE.PCFShadowMap }} frameloop="demand" dpr={[1,1.75]}
      camera={initialView} gl={{antialias:true}}>
      <Daylight />
      <Room refs={refs} />
      <ProjectModels current={controls.current} ready={controls.ready} refs={refs}/>
    </Canvas>
    <DisplayControls {...controls} refs={refs}/>
    </>
  )
}
