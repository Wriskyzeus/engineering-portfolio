import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { randomSource, useSurface } from './surfaces'

type Brush = CanvasRenderingContext2D

// Build long, irregular fibres along the board. Nearby fibres bend together
// around knots. The pattern is seeded so it never swims when the view moves.
function walnut(ctx: Brush, w: number, h: number) {
  const rand = randomSource()
  const pixels = ctx.createImageData(w,h)
  const grain = new Float32Array(h * 3)
  for (let i = 0; i < grain.length; i++) {
    const band = 6*Math.sin(i*.039) + 5*Math.sin(i*.089) + 3*Math.sin(i*.155)
    const pore = Math.max(0, Math.cos(i*.41 + 2*Math.sin(i*.035)))
    grain[i] = band - 18*pore**5 + 17*(rand()-.5)
  }
  const drift = Float32Array.from({length:w}, (_,x) => 7*Math.sin(x*.007) + 2*Math.sin(.019*x))
  const knots = [[.19,.17],[.86,.68],[.46,.9],[.73,.084]]
  for (let y=0; y<h; y++) {
    const t = y/h
    const phase = 1.2*Math.sin(y*.018)
    const slope = Math.sin(y*.013)
    const occlusion = 1 - .59*Math.exp(-t*30)
    const edge = 1 - .24*THREE.MathUtils.smoothstep(t,.91,.99)
    const near = knots.filter(([,v]) => Math.abs(t-v)<.15)
    for (let x=0; x<w; x++) {
      let offset = slope*drift[x] + 9*Math.sin(.004*x + phase)
      let burl = 0
      for (const [u,v] of near) {
        const dx = (x-w*u)/92, dy = (y-h*v)/22
        const r = dx*dx + dy*dy
        if (r > 36) continue
        offset -= dy*18*Math.exp(-r*.27)
        burl += 38*Math.exp(-r*3) + 9*Math.cos(8*r)*Math.exp(-r*.85)
      }
      const row = h + y + offset + rand()*.85
      const i = Math.floor(row)
      const g = grain[i] + (grain[i+1]-grain[i])*(row-i)
      const shade = g - burl + 11*(rand()-.5) + 4*Math.sin(x*.014+y*.073)
      const k = (x+y*w)*4
      pixels.data[k] = (171 + shade)*occlusion*edge
      pixels.data[k+1] = (113 + shade*.82)*occlusion*edge
      pixels.data[k+2] = (76 + shade*.63)*occlusion*edge
      pixels.data[k+3] = 255
    }
  }
  ctx.putImageData(pixels,0,0)
}

function cuttingMat(ctx: Brush, w: number, h: number) {
  const rand = randomSource()
  ctx.fillStyle = '#163b41'
  ctx.fillRect(0,0,w,h)
  const cell = 60
  const cols = 40, rows = 20
  const right = cols*cell, bottom = rows*cell
  ctx.translate((w-right)/2,(h-bottom)/2)
  function line(x: number,y: number,x2: number,y2: number, weight: number, alpha: number) {
    ctx.strokeStyle = 'rgba(209,231,216,'+alpha+')'
    ctx.lineWidth = weight
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x2,y2)
    ctx.stroke()
  }
  // Fine grid, heavier five-unit divisions and registration crosses.
  for (let col=0; col<=cols; col++) {
    const x = col*cell
    line(x,0,x,bottom,col%5 ? 1.45 : 2.1,col%5 ? .23 : .44)
  }
  for (let row=0; row<=rows; row++) {
    const y = row*cell
    line(0,y,right,y,row%5 ? 1.45 : 2.1,row%5 ? .23 : .44)
    if (row%5 || !row || row===rows) continue
    for (let x=cell*5; x<right; x+=cell*5) {
      line(x-10,y,x+10,y,3,.72)
      line(x,y-10,x,y+10,3,.72)
    }
  }

  ctx.fillStyle = '#e0ebd5cb'
  ctx.font = 'bold 25px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Read both scales from the front left. Only label major divisions.
  for (let i=0; i<=cols*10; i++) {
    const x = i*cell/10
    const len = i%10===0 ? 17 : i%5===0 ? 11 : 6
    if (i%50===0) {
      ctx.fillText(String(i/10),x,bottom+21)
      ctx.fillText(String(i/10),x,-20)
    } else if (Math.min(i%50,50-i%50)>2) {
      line(x,bottom,x,bottom+len,1.7,.64)
      line(x,0,x,-len,1.7,.64)
    }
    if (i>rows*10) continue
    const y = bottom-x
    if (i%50===0) {
      ctx.fillText(String(i/10),-25,y)
      ctx.fillText(String(i/10),right+25,y)
    } else {
      line(0,y,-len,y,1.7,.64)
      line(right,y,right+len,y,1.7,.64)
    }
  }

  // Short angle guides stay clear of the workspace in the middle.
  ctx.save()
  ctx.translate(0,bottom)
  ctx.font = 'bold 22px monospace'
  ctx.fillStyle = '#d1e7d88c'
  for (const degrees of [30,45,60]) {
    ctx.save()
    ctx.rotate(-degrees*Math.PI/180)
    ctx.setLineDash([11,7])
    line(0,0,cell*8,0,1.8,.36)
    ctx.fillText(degrees+'°',cell*8.55,0)
    ctx.restore()
  }
  ctx.restore()

  // Subtle slicing marks and a fine stipple break up the vinyl finish.
  for (let i=0; i<110; i++) {
    const x=rand()*right, y=rand()*bottom
    line(x,y,x+(rand()-.5)*420,y+(rand()-.5)*310,1.2,rand()*.09)
  }
  const pixels = ctx.getImageData(0,0,w,h)
  for (let i=0; i<pixels.data.length; i+=4) {
    const noise = 14*(rand()-.5)
    for (let c=0; c<3; c++) pixels.data[i+c] += noise
  }
  ctx.putImageData(pixels,0,0)
}

const width = 7.8, depth = 4
function contact(ctx: Brush, w: number, h: number) {
  ctx.shadowColor = '#190f09dc'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 3
  ctx.fillStyle = '#190f09'
  ctx.beginPath()
  ctx.roundRect(15,15,w-30,h-30,13)
  ctx.fill()
}

function buildBench() {
  const slab = new RoundedBoxGeometry(32,.44,5.04,4,.058)
  // Wrap a single grain pattern continuously over the rounded front edge.
  const pos = slab.getAttribute('position')
  const uv = slab.getAttribute('uv')
  for (let i=0; i<pos.count; i++) {
    uv.setXY(i,.5+pos.getX(i)/12,1-(pos.getZ(i)+2.52+.22-pos.getY(i))/5.6)
  }
  const outline = new THREE.Shape()
  const x=width/2, y=depth/2, r=.09
  outline.moveTo(-x+r,-y)
  outline.lineTo(x-r,-y)
  outline.quadraticCurveTo(x,-y,x,-y+r)
  outline.lineTo(x,y-r)
  outline.quadraticCurveTo(x,y,x-r,y)
  outline.lineTo(-x+r,y)
  outline.quadraticCurveTo(-x,y,-x,y-r)
  outline.lineTo(-x,-y+r)
  outline.quadraticCurveTo(-x,-y,-x+r,-y)
  const mat = new THREE.ExtrudeGeometry(outline, {
    depth:.015, bevelThickness:.005, bevelSize:.005, bevelSegments:3, curveSegments:6,
  })
  const face = mat.getAttribute('position')
  const coords = mat.getAttribute('uv')
  for (let i=0; i<face.count; i++) {
    coords.setXY(i,face.getX(i)/width+.5,face.getY(i)/depth+.5)
  }
  return { slab, mat }
}

export default function Bench() {
  const wood = useSurface(2048,960,walnut)
  wood.wrapS = THREE.MirroredRepeatWrapping
  const print = useSurface(2496,1280,cuttingMat)
  const shadow = useSurface(810,430,contact)
  const {slab,mat} = useMemo(buildBench,[])
  useEffect(() => () => { slab.dispose(); mat.dispose() },[slab,mat])
  return <>
    <mesh geometry={slab} position={[0,-.22,.12]} receiveShadow>
      <meshStandardMaterial map={wood} roughness={.58} bumpMap={wood} bumpScale={.004} />
    </mesh>
    <group position={[-.28,0,.36]} rotation={[-Math.PI/2,0,0]}>
      <mesh position={[0,0,.001]}>
        <planeGeometry args={[8.1,4.3]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={mat} position={[0,0,.005]} receiveShadow>
        <meshStandardMaterial attach="material-0" map={print} roughness={.88} />
        <meshStandardMaterial attach="material-1" color="#102e31" roughness={.74} />
      </mesh>
    </group>
  </>
}
