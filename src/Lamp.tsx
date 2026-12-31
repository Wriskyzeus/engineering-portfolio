import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z)
const up = v(0, 1)
const neck = v(-.085, 2.76)
const aim = v(.61, -.65, .46).normalize()
const at = (distance: number) => neck.clone().addScaledVector(aim, distance)

// An indoor reflection map for the metal only. Broad windows and narrow strips
// keep the edges readable as the camera moves, without loading an HDR file.
export function studio() {
  const w = 256, h = 128
  const data = new Float32Array(w * h * 4)
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = i / w, y = j / h
      const strip = (cx: number, width: number, cy: number, height: number) =>
        Math.exp(-(((x - cx) / width) ** 4 + ((y - cy) / height) ** 4))
      const window = 3.8 * strip(.29,.048,.63,.22) + 2 * strip(.375,.012,.62,.25)
      const bounce = 1.6 * strip(.64,.038,.54,.26) + 2.2 * strip(.5,.28,.89,.065)
      const fill = .045 + .12 * y
      data.set([fill + window + bounce, fill + window * .9 + bounce,
        fill + window * .76 + bounce * 1.08, 1], 4 * (i + j * w))
    }
  }
  const map = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType)
  map.mapping = THREE.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}

function buildLamp() {
  const envMap = studio()
  const metal = (color: string, metalness: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap })
  const enamel = metal('#28292b', .38, .26)
  enamel.envMapIntensity = .62
  const steel = metal('#92918c', .87, .27)
  const brass = metal('#d5a15e', .83, .27)
  const rubber = new THREE.MeshStandardMaterial({ color: '#19191a', roughness: .85 })
  const lining = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const bulb = new THREE.MeshBasicMaterial({ color: '#fffef6', toneMapped: false })

  // Bake the fixed pose into one mesh per finish, including the fine hardware.
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>()
  function add(material: THREE.Material, geo: THREE.BufferGeometry, center = v(0,0), axis = up) {
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis.clone().normalize()))
    geo.translate(center.x, center.y, center.z)
    if (!batches.has(material)) batches.set(material, [])
    batches.get(material)!.push(geo.index ? geo.toNonIndexed() : geo)
  }
  function rod(m: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r: number, facets = 16) {
    add(m, new THREE.CylinderGeometry(r, r, a.distanceTo(b), facets),
      a.clone().lerp(b, .5), b.clone().sub(a))
  }
  function lathe(m: THREE.Material, profile: number[][], center = v(0,0), axis = up) {
    add(m, new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), 48), center, axis)
  }
  function wire(m: THREE.Material, points: THREE.Vector3[], radius: number, segments = 48) {
    add(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 6))
  }
  function bar(a: THREE.Vector3, b: THREE.Vector3, w: number, depth: number) {
    add(enamel, new RoundedBoxGeometry(w, a.distanceTo(b), depth, 2, .012),
      a.clone().lerp(b, .5), b.clone().sub(a))
  }

  // Weighted base, rolled rim, turntable, push switch and mains lead.
  rod(rubber, v(0,0), v(0,.035), .46, 64)
  lathe(enamel, [[.45,.021],[.483,.03],[.49,.045],[.49,.069],[.482,.083],
    [.441,.092],[.423,.11],[.415,.116],[.36,.129],[.23,.141],[0,.145]])
  rod(brass, v(0,.052), v(0,.062), .492, 64)
  rod(rubber, v(0,.137), v(0,.154), .163)
  rod(brass, v(0,.154), v(0,.179), .145)
  rod(enamel, v(0,.179), v(0,.26), .126)
  rod(brass, v(.25,.124,.12), v(.25,.147,.12), .052)
  rod(rubber, v(.25,.147,.12), v(.25,.176,.12), .038)
  wire(rubber, [v(-.43,.06), v(-.65,.024,.02), v(-.91,.018,.1),
    v(-1.46,.018,-.09), v(-2.05,.018,.14), v(-3.8,.018,.12)], .017)
  rod(rubber, v(-.44,.06), v(-.56,.044,.01), .034)

  // Both links share the same elbow pin. A tension spring spans the anchor
  // posts in the opening between each pair of rails.
  const foot = v(0,.278), elbow = v(-.635,1.485)
  function link(a: THREE.Vector3, b: THREE.Vector3, start: number, end: number) {
    const axis = b.clone().sub(a).normalize()
    const side = v(axis.y, -axis.x)
    const along = (t: number, s = 0, z = 0) =>
      a.clone().lerp(b,t).addScaledVector(side,s).add(v(0,0,z))
    for (const offset of [-.082,.082]) bar(along(.02,offset), along(.98,offset), .052,.084)
    for (const t of [start,end]) {
      rod(steel, along(t,-.095), along(t,.095), .017)
      rod(brass, along(t,0,-.02), along(t,0,.046), .024)
    }
    const coil = [along(start,0,.044), along(start+.039,0,.044)]
    const turns = 16
    for (let i = 0; i <= turns * 10; i++) {
      const t = i / (turns * 10)
      const angle = t * Math.PI * 2 * turns
      coil.push(along(start+.058 + (end-start-.116)*t, .039*Math.sin(angle), .005+.039*Math.cos(angle)))
    }
    coil.push(along(end-.039,0,.044), along(end,0,.044))
    wire(steel, coil, .009, turns * 9)
  }
  link(foot, elbow, .135, .67)
  link(elbow, neck, .135, .64)
  wire(rubber, [v(-.09,.16,-.04), v(-.25,.36,-.06), v(-.58,1.13,-.055),
    v(-.78,1.46,-.05), v(-.57,1.9,-.055), v(-.21,2.67,-.05),
    v(-.115,2.86,-.03), at(.11)], .014)

  // Stepped pivot discs with recessed slotted screws.
  for (const p of [foot, elbow, neck]) {
    const tip = (z: number) => p.clone().add(v(0,0,z))
    rod(enamel, tip(-.1), tip(.086), .138, 40)
    rod(brass, tip(.086), tip(.1), .105, 40)
    rod(enamel, tip(.1), tip(.114), .089, 40)
    rod(brass, tip(.114), tip(.146), .053)
    add(rubber, new THREE.BoxGeometry(.071,.011,.003).rotateZ(.66), tip(.146))
  }

  // The shade is open. Its cream interior curves back behind the globe.
  const rear = aim.clone().negate()
  rod(brass, at(.09), at(.215), .078)
  lathe(enamel, [[.165,-.41],[.15,-.368],[.145,-.34],[.145,-.208],
    [.141,-.188],[.125,-.177],[0,-.177]], neck, rear)
  rod(brass, at(.285), at(.302), .147, 48)
  rod(rubber, at(.335), at(.35), .148, 48)
  const profile = [[.49,-.852],[.489,-.831],[.473,-.795],[.43,-.716],
    [.37,-.618],[.295,-.518],[.222,-.446],[.18,-.415],[.16,-.399],[.13,-.39]]
  lathe(enamel, profile, neck, rear)
  // The point light sits outside the lip. Bake the warm falloff inside
  // the reflector separately so it never clips to a flat white disc.
  const inside = new THREE.LatheGeometry(
    profile.map(([r,y]) => new THREE.Vector2(r-.014,y)).reverse(), 64)
  const positions = inside.getAttribute('position')
  const colors = new Float32Array(positions.count * 3)
  const glow = new THREE.Color('#fff6d8'), edge = new THREE.Color('#ffc56b')
  const tint = new THREE.Color()
  for (let i = 0; i < positions.count; i++) {
    const t = THREE.MathUtils.smoothstep(-positions.getY(i), .58, .91)
    tint.lerpColors(glow, edge, t).toArray(colors, i * 3)
  }
  inside.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  add(lining, inside, neck, rear)
  add(brass, new THREE.TorusGeometry(.483,.013,8,56).rotateX(Math.PI/2), at(.852), rear)
  rod(bulb, at(.385), at(.526), .132)
  add(bulb, new THREE.SphereGeometry(.194,24,16).scale(1,1.19,1), at(.675), rear)

  const meshes = Array.from(batches, ([material, parts]) => {
    const geometry = mergeGeometries(parts)
    for (const part of parts) part.dispose()
    return { geometry, material }
  })
  return { meshes, envMap }
}

export default function Lamp({ scale }: { scale: number }) {
  const target = useMemo(() => new THREE.Object3D(), [])
  const lamp = useMemo(buildLamp, [])
  useEffect(() => () => {
    for (const { geometry, material } of lamp.meshes) {
      geometry.dispose()
      material.dispose()
    }
    lamp.envMap.dispose()
  }, [lamp])
  return <>
    {lamp.meshes.map(({ geometry, material }) =>
      <mesh key={material.uuid} geometry={geometry} material={material} castShadow />)}
    {/* Aim from inside the shade. Both points inherit the lamp transform.
        Compensate for inverse-square falloff when the mobile layout scales it. */}
    <primitive object={target} position={at(4)} />
    <spotLight position={at(.74)} target={target} angle={.86} penumbra={.93}
      intensity={46*scale*scale} distance={6.8*scale} decay={2} color="#ffcd88" />
    <pointLight position={at(1.05)} intensity={2.2*scale*scale} distance={4.5*scale} color="#ffce91" />
  </>
}
