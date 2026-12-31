import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { subtitleFont } from './subtitleFont'

const subtitle = 'Electrical Engineering & Computer Technology · uOttawa'

// Draw the faces at a cap height of 100. Round the outline as well as the
// cross-section, so even the ends of the T and I catch a continuous highlight.
type Point = [number, number]
type Stroke = Point | [number, number, number, number, number, number]
function outline(x: number, y: number, ...strokes: Stroke[]) {
  const path = new THREE.Shape()
  path.moveTo(x, y)
  for (const stroke of strokes) {
    if (stroke.length === 2) path.lineTo(...stroke)
    else path.bezierCurveTo(...stroke)
  }
  path.closePath()
  return path
}

function rounded(radius: number, ...points: Point[]) {
  const path = new THREE.Shape()
  const corners = points.map(([x, y]) => new THREE.Vector2(x, y))
  corners.forEach((corner, i) => {
    const towards = (offset: number) => {
      const other = corners[(i + offset + corners.length) % corners.length]
      return corner.clone().lerp(other, Math.min(.48, radius / corner.distanceTo(other)))
    }
    const start = towards(-1)
    const end = towards(1)
    if (!i) path.moveTo(start.x, start.y)
    else path.lineTo(start.x, start.y)
    path.quadraticCurveTo(corner.x, corner.y, end.x, end.y)
  })
  path.closePath()
  return path
}

function wordmark() {
  const letters: THREE.Shape[] = []
  let pen = 0
  function add(face: THREE.Shape, advance: number, hole?: THREE.Path) {
    const shift = (point: THREE.Vector2) => point.setX(point.x + pen)
    const shape = new THREE.Shape(face.getPoints(8).map(shift))
    if (hole) shape.holes.push(new THREE.Path(hole.getPoints(8).map(shift)))
    letters.push(shape)
    pen += advance
  }
  // TOUFIC
  add(rounded(6,[0,100],[84,100],[84,82],[52,82],[52,0],[32,0],[32,82],[0,82]), 96)
  add(outline(48,101, [84,101,96,86,96,50], [96,14,84,-1,48,-1],
    [12,-1,0,14,0,50], [0,86,12,101,48,101]), 119,
    outline(48,83, [26,83,20,75,20,50], [20,25,26,17,48,17],
      [70,17,76,25,76,50], [76,75,70,83,48,83]))
  add(outline(0,94, [0,100,0,100,6,100],[14,100],[20,100,20,100,20,94],
    [20,40],[20,22,25,17,44,17],[63,17,68,22,68,40],[68,94],
    [68,100,68,100,74,100],[82,100],[88,100,88,100,88,94],[88,40],
    [88,9,79,-1,44,-1],[9,-1,0,9,0,40]), 113)
  add(rounded(6,[0,100],[71,100],[71,82],[20,82],[20,58],[64,58],[64,41],[20,41],[20,0],[0,0]), 92)
  add(rounded(6,[0,100],[20,100],[20,0],[0,0]), 44)
  add(outline(90,73,[87,93,74,101,45,101],[12,101,0,87,0,50],[0,13,12,-1,45,-1],
    [74,-1,87,7,90,27],[91,32,90,33,85,33],[77,33],[72,33,72,33,70,28],
    [67,20,61,17,45,17],[26,17,20,24,20,50],[20,76,26,83,45,83],
    [61,83,67,80,70,72],[72,67,72,67,77,67],[85,67],[90,67,91,68,90,73]), 151)

  // HADDAD
  add(rounded(6,[0,100],[20,100],[20,60],[67,60],[67,100],[87,100],[87,0],
    [67,0],[67,42],[20,42],[20,0],[0,0]), 111)
  function a() {
    add(rounded(7,[0,0],[34,100],[65,100],[99,0],[77,0],[70,22],[29,22],[22,0]),123,
      rounded(7,[32,37],[67,37],[55,84],[44,84]))
  }
  function d(advance: number) {
    add(outline(0,94,[0,100,0,100,6,100],[43,100],[80,100,90,86,90,50],
      [90,14,80,0,43,0],[6,0],[0,0,0,0,0,6]),advance,
      outline(20,76,[20,24],[20,18,20,18,26,18],[42,18],[64,18,70,25,70,50],
        [70,75,64,82,42,82],[26,82],[20,82,20,82,20,76]))
  }
  a()
  d(119)
  d(115)
  a()
  d(0)
  return letters
}

// Soft ambient occlusion fills the gap behind each letter. Daylight casts the moving shadow.
// Build it once, independent of screen resolution and the scene shadow map.
function contact(letters: THREE.Shape[], width: number, center: number, small: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = small ? 144 : 384
  const ctx = canvas.getContext('2d')!
  const scale = canvas.width / (width * 1.12)
  const path = new Path2D()
  for (const shape of letters) {
    for (const ring of [shape, ...shape.holes]) {
      ring.getPoints().forEach(({x, y}, i) => {
        const u = canvas.width / 2 + (x - center) * scale
        const v = canvas.height / 2 - (y - (small ? 35 : 50)) * scale
        if (!i) path.moveTo(u, v)
        else path.lineTo(u, v)
      })
      path.closePath()
    }
  }
  ctx.fillStyle = '#180d07'
  for (const [blur, x, y, opacity] of small ? [[10,0,2,.45]] : [[16,0,0,.39],[7,0,3,.32]]) {
    ctx.save()
    ctx.translate(x * scale, y * scale)
    ctx.globalAlpha = opacity
    ctx.filter = 'blur(' + blur * scale + 'px)'
    ctx.fill(path, 'evenodd')
    ctx.restore()
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

function buildLine(small: boolean) {
  const letters = small ? subtitleFont.generateShapes(subtitle, 100) : wordmark()
  const bevel = small ? 1.3 : 3.9
  const depth = small ? 10 : 35
  const solid = new THREE.ExtrudeGeometry(letters, {
    depth, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: small ? 2 : 4, curveSegments: small ? 2 : 6,
  })
  solid.computeBoundingBox()
  const { min, max } = solid.boundingBox!
  const center = (min.x + max.x) / 2
  const width = max.x - min.x - 2 * bevel
  const position = solid.getAttribute('position')
  const colors = new Float32Array(position.count * 3)
  const cream = new THREE.Color('#ffead3')
  const gold = new THREE.Color('#715340')
  const tint = new THREE.Color()
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i) + bevel
    const y = position.getY(i)
    // The backs sit at z=0. The faces project straight out from the wall.
    position.setZ(i, z)
    tint.lerpColors(gold, cream, THREE.MathUtils.smoothstep(z, small ? 0 : 6, depth + bevel))
    tint.multiplyScalar((.81 + .004 * y) * (.68 + .32 * Math.min(1,z / (small ? 6 : 14))))
    tint.toArray(colors, i * 3)
  }
  solid.computeVertexNormals()
  const geometry = small ? solid : toCreasedNormals(solid, Math.PI / 3)
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.translate(-center, 0, 0)
  const shadow = contact(letters, width, center, small)
  return { geometry, shadow, width }
}

function SignLine({ width, small = false }: { width: number; small?: boolean }) {
  const line = useMemo(() => buildLine(small), [small])
  useEffect(() => () => {
    line.geometry.dispose()
    line.shadow.dispose()
  }, [line])
  const shadowWidth = line.width * 1.12
  // Lift just the solid letters. Keep the soft shadow on the wall.
  const gap = small ? 12 : 14
  return (
    <group scale={width / line.width}>
      <mesh geometry={line.geometry} position={[0, 0, gap]} castShadow>
        <meshStandardMaterial vertexColors roughness={.4} metalness={.04} />
      </mesh>
      <mesh position={[0, small ? 35 : 50, -.3]}>
        <planeGeometry args={[shadowWidth, shadowWidth * line.shadow.image.height / line.shadow.image.width]} />
        <meshBasicMaterial map={line.shadow} transparent toneMapped={false} depthWrite={false}/>
      </mesh>
    </group>
  )
}

export default function Nameplate({ width }: { width: number }) {
  return <>
    <SignLine width={width} />
    <group position={[0, -width * .054, 0]}>
      <SignLine width={width * .94} small />
    </group>
  </>
}
