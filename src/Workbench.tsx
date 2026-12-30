// Step 5.3 — a desk with gentle pointer movement. The origin is on its surface.
// X goes right, Y goes up, Z comes toward the visitor.
import { useEffect, useMemo } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { DeskCamera, initialView } from './DeskCamera'

const name = 'TOUFIC HADDAD'
const program = 'Electrical Engineering and Computer Technology'
const school = 'University of Ottawa'

// Paint the surfaces once, locally, without downloading textures.
type Paint = (ctx: CanvasRenderingContext2D, width: number, height: number) => void

function useSurface(width: number, height: number, paint: Paint) {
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
function randomSource() {
  let state = 125
  return () => {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 4294967296
  }
}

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

function paintWood(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rand = randomSource()
  ctx.fillStyle = '#bf8c61'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 7500; i++) {
    const y = rand()*h
    const x = rand()*w - 800
    ctx.strokeStyle = rand() < .5 ? '#63371625' : '#ffddab40'
    ctx.lineWidth = .25 + rand()*1.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x+260, y+8*Math.sin(y*.04), x+470, y-8*Math.cos(y*.02), x+800, y+rand()*2)
    ctx.stroke()
  }
  const shade = ctx.createLinearGradient(0, 0, 0, h)
  shade.addColorStop(0, '#2c140dd9')
  shade.addColorStop(.16, '#2c140d17')
  shade.addColorStop(1, '#ffffff0a')
  ctx.fillStyle = shade
  ctx.fillRect(0,0,w,h)
}

function paintMat(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#224047'
  ctx.fillRect(0, 0, w, h)
  // Grid lines and fine ruler ticks.
  for (let x = 20; x <= w-20; x += 40) {
    ctx.fillStyle = (x-20)%200 ? '#daead937' : '#daead97a'
    ctx.fillRect(x,20,1.6,h-40)
  }
  for (let y = 20; y <= h-20; y += 40) {
    ctx.fillStyle = (y-20)%200 ? '#daead937' : '#daead97a'
    ctx.fillRect(20,y,w-40,1.6)
  }
  ctx.fillStyle = '#ece9d6aa'
  for (let x = 20; x <= w-20; x+=4) {
    const n = (x-20)%40 === 0 ? 15 : (x-20)%20 === 0 ? 10 : 5
    ctx.fillRect(x,h-20,1.2,n)
  }
}

// The lettering is a transparent wall decal. Its relief is painted into the texture.
function paintSign(ctx: CanvasRenderingContext2D, w: number) {
  function line(text: string, size: number, y: number, maxWidth: number) {
    ctx.font = 'bold ' + size + 'px Arial, sans-serif'
    const width = Math.min(ctx.measureText(text).width, maxWidth)
    ctx.shadowColor = '#110c08f0'
    ctx.shadowOffsetX = 12
    ctx.shadowOffsetY = 19
    ctx.shadowBlur = 18
    ctx.fillStyle = '#161410'
    ctx.fillText(text, 30, y, width)
    ctx.shadowColor = 'transparent'
    for (let i = Math.ceil(size/24); i > 0; i--) {
      ctx.fillStyle = '#967c65'
      ctx.fillText(text, 30+i*.7, y+i, width)
    }
    const face = ctx.createLinearGradient(0,y-size,0,y)
    face.addColorStop(0, '#fffaf0')
    face.addColorStop(1, '#e7d4bf')
    ctx.fillStyle = face
    ctx.fillText(text, 30, y, width)
  }
  line(name, 252, 224, w-80)
  line(program, 74, 354, w-95)
  line(school, 74, 450, w-95)
}

function Bench() {
  const wood = useSurface(2048,1024,paintWood)
  const mat = useSurface(1640,840,paintMat)
  return (
    <group>
      <mesh position={[0,-.22,.12]} receiveShadow>
        <boxGeometry args={[32,.44,5.04]} />
        <meshStandardMaterial map={wood} roughness={.68} />
      </mesh>
      <mesh position={[-.28,.012,.36]} receiveShadow>
        <boxGeometry args={[7.8,.024,4]} />
        <meshStandardMaterial color="#112627" />
      </mesh>
      <mesh position={[-.28,.025,.36]} rotation={[-Math.PI/2,0,0]} receiveShadow>
        <planeGeometry args={[7.8,4]} />
        <meshStandardMaterial map={mat} roughness={.83} />
      </mesh>
    </group>
  )
}

// A pivoting task lamp with paired arms and brass hinge pins.
function Lamp() {
  const cable = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,.05,0), new THREE.Vector3(-.7,.029,.25),
    new THREE.Vector3(-1.3,.028,.1), new THREE.Vector3(-2,.028,.7),
  ]), [])
  return (
    <group>
      <mesh>
        <tubeGeometry args={[cable,24,.019,8,false]} />
        <meshStandardMaterial color="#211d1c" />
      </mesh>
      <mesh position={[0,.067,0]} castShadow>
        <cylinderGeometry args={[.36,.47,.13,48]} />
        <meshStandardMaterial color="#292a2c" metalness={.34} />
      </mesh>
      <mesh position={[0,.044,0]}>
        <cylinderGeometry args={[.46,.46,.023,48]} />
        <meshStandardMaterial color="#c6955f" metalness={.4} />
      </mesh>
      {[0,1].map(i => (
        <group key={i} position={[-.34,.845+i*1.33,0]} rotation={[0,0,i ? -.472 : .472]}>
          {[-.08,.08].map(x => (
            <mesh key={x} position={[x,0,0]} castShadow>
              <boxGeometry args={[.056,1.5,.088]} />
              <meshStandardMaterial color="#343536" metalness={.35} roughness={.45} />
            </mesh>
          ))}
          <mesh position={[0,-.22,0]}>
            <cylinderGeometry args={[.024,.024,.86,12]} />
            <meshStandardMaterial color="#978770" metalness={.45} />
          </mesh>
        </group>
      ))}
      {[0,1,2].map(i => (
        <group key={i} position={[i === 1 ? -.68 : 0,.18+i*1.33,0]} rotation={[Math.PI/2,0,0]}>
          <mesh castShadow>
            <cylinderGeometry args={[.133,.133,.16,32]} />
            <meshStandardMaterial color="#27282b" />
          </mesh>
          <mesh position={[0,.085,0]}>
            <cylinderGeometry args={[.067,.067,.025,24]} />
            <meshStandardMaterial color="#d7a568" metalness={.36} />
          </mesh>
        </group>
      ))}
      <group position={[0,2.84,.07]} rotation={[-.35,0,.62]}>
        <mesh position={[0,-.16,0]} castShadow>
          <cylinderGeometry args={[.115,.13,.32,32]} />
          <meshStandardMaterial color="#28292b" />
        </mesh>
        <mesh position={[0,-.45,0]} castShadow>
          <cylinderGeometry args={[.16,.46,.42,48]} />
          <meshStandardMaterial color="#363638" roughness={.4} metalness={.28} />
        </mesh>
        <mesh position={[0,-.663,0]}>
          <cylinderGeometry args={[.445,.445,.012,48]} />
          <meshBasicMaterial color="#ffedbf" toneMapped={false} />
        </mesh>
        <mesh position={[0,-.66,0]} rotation={[Math.PI/2,0,0]}>
          <torusGeometry args={[.454,.014,8,48]} />
          <meshStandardMaterial color="#d6b381" />
        </mesh>
        <pointLight position={[0,-.86,0]} intensity={5} distance={5} color="#ffd799" />
      </group>
    </group>
  )
}

function Room() {
  const aspect = useThree(s => s.size.width / Math.max(s.size.height, 1))
  const wall = useSurface(3072,1024,paintWall)
  const sign = useSurface(2048,512,paintSign)
  // Give the lamp and sign more room on wide displays. Leave space for navigation.
  const extraWidth = THREE.MathUtils.clamp(aspect - 1.78, 0, 1.5)
  const signOffset = -.42 * THREE.MathUtils.smoothstep(aspect, 1.5, 1.78) - extraWidth * 1.08
  const lampX = -Math.min(4.02 + extraWidth * 2.24, 2.21 * aspect)
  const signWidth = Math.min(5.92 + extraWidth * .48, 5.32 * aspect)
  const lampScale = THREE.MathUtils.lerp(Math.min(.62, aspect * .81), 1, THREE.MathUtils.smoothstep(aspect, 1.57, 1.76))
  return (
    <>
      <hemisphereLight intensity={1.45} color="#fff5ee" groundColor="#ba9979" />
      <directionalLight position={[-4,6,3]} intensity={2.05} color="#fff0dd"
        castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.00025}
        shadow-camera-left={-6} shadow-camera-right={6}
        shadow-camera-bottom={-5} shadow-camera-top={5} />
      <mesh position={[0,3.5,-2.4]}>
        <planeGeometry args={[32,8]} />
        <meshBasicMaterial map={wall} toneMapped={false} />
      </mesh>
      <mesh position={[signOffset,2.38,-2.38]}>
        <planeGeometry args={[signWidth, signWidth/4]} />
        <meshBasicMaterial map={sign} transparent toneMapped={false} />
      </mesh>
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
    </main>
  )
}
