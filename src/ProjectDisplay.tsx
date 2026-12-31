import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import { buildModels } from './Models'
import { carousel, links, neighbour, projects, type Controls, type ItemId } from './projects'
import './ProjectDisplay.css'

const labels = {rover:'SEEKR',cards:'Poker Bot',atom:'IBM Quantum',book:'Timeline',laptop:'GitHub'}
const ids = Object.keys(labels) as ItemId[]
const heights = {rover:1.21,cards:.96,atom:1.93,book:.28,laptop:1.54}
const widths = {rover:2.33,cards:1.43,atom:1.1,book:1.68,laptop:2.35}
const depths = {rover:.1,cards:.32,atom:.36,book:.1,laptop:-.92}
const anchors = {rover:1.04,cards:.69,atom:1.29,book:.24,laptop:1.34}

type Pose = { x:number; z:number; scale:number; yaw:number }
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

// Reserve the right rail's space. Convert a horizontal screen fraction to
// world X at each item's depth, keeping the front and rear objects aligned.
export function deskLayout(width:number,height:number) {
  width = Math.max(1,width)
  height = Math.max(1,height)
  const aspect = width/height
  const compact = width<960 || height<480
  const portrait = aspect<.89
  const space = compact ? 1 : aspect<=1.59 ? .765 : .799
  const span = Math.min(7.32,5.08*aspect*space)
  const unit = span/7.35
  const center = (space-1)*aspect/2
  // Keep the pivot on the left edge, with the arm behind the open lid.
  const lampScale = Math.min(aspect * .9, .696 + .303 * MathUtils.smoothstep(aspect, 1.32, 1.76))
  const lampZ = -1.82
  const lampX = Math.max(-.488 * aspect * (13.8-lampZ) / 2.696 + .8 * lampScale,
    (center - .46 * span / 5.08) * (13.8-lampZ) / 2.696)
  return {lampX, lampScale, lampZ, portrait, space, span, unit, center}
}

function arrange(width:number,height:number,current:Controls['current']) {
  const {portrait, space, span, unit, center} = deskLayout(width, height)
  const slot = (fraction:number,z:number,size:number,yaw:number):Pose => ({
    x:(center+(fraction-.5)*span/5.08)*(13.8-z)/2.696, z, scale:size*unit, yaw,
  })
  const positions:Record<ItemId,Pose> = {
    laptop:slot(.244,-.698,.785,.308),
    rover:slot(.548,.245,.988,-.245),
    cards:slot(.228,1.58,.88,-.11),
    book:slot(.835,1.516,1.016,-.275),
    atom:slot(.833,-1.159,1.01,-.12),
  }
  // Keep the keyboard clear of SEEKR in side-by-side desktop windows.
  // Only stack the items in rows on a tall phone.
  if(width/height<.68) {
    positions.laptop=slot(.301,-1.115,.887,.23)
    positions.atom=slot(.801,-1.124,1.18,-.1)
    positions.rover=slot(.519,.515,1.25,-.21)
    positions.cards=slot(.184,1.83,1.176,-.12)
    positions.book=slot(.814,1.77,1.13,-.31)
  }
  if(current) {
    positions.laptop=slot(-.26,-.632,.001,.65)
    positions.book=slot(1.38,1.12,.001,-.67)
    const hero = {rover:1.086,cards:1.536,atom:1.02}
    const side = {rover:.56,cards:.838,atom:.741}
    positions[current]=slot(.517,portrait ? .69 : .326,hero[current]*(portrait?1.26:1),current==='rover'?-.228:-.06)
    for(const step of [-1,1]){
      const item=neighbour(current,step)
      positions[item]=slot(.517+step*(portrait ? .328 : .333),portrait ? -1.24 : -.596,side[item],step*-.23)
    }
  }
  return {positions,center:space/2,span:span/5.08,portrait}
}

export type DisplayRefs = {
  root: RefObject<HTMLDivElement|null>
  hover: RefObject<ItemId|'name'|null>
  redraw: RefObject<(()=>void)|null>
}
export function ProjectModels({current,refs,ready}:Pick<Controls,'current'|'ready'> & {refs:DisplayRefs}) {
  const {width,height}=useThree(s=>s.size)
  const invalidate=useThree(s=>s.invalidate)
  const models=useMemo(buildModels,[])
  const layout=useMemo(()=>arrange(Math.max(width,1),Math.max(height,1),current),[width,height,current])
  const point=useMemo(()=>new Vector3(),[])
  const timeline=useRef({start:0,from:layout.positions,previous:current,enter:0})
  const values=useRef({rover:0,book:0,cards:0,atom:0,laptop:0})
  useEffect(()=>{
    refs.redraw.current=invalidate
    motion.addEventListener('change',invalidateScene)
    function invalidateScene(){invalidate()}
    ready(true)
    return ()=>{
      motion.removeEventListener('change',invalidateScene)
      refs.redraw.current=null
      ready(false)
      models.dispose()
    }
  },[models,ready,invalidate,refs])
  useLayoutEffect(()=>{
    const now=performance.now()
    const state=timeline.current
    const changed=state.previous!==current
    const from={...layout.positions}
    if(changed) for(const id of ids){
      const g=models.items[id].group
      from[id]={x:g.position.x,z:g.position.z,scale:g.scale.x,yaw:g.rotation.y}
    }
    const el=refs.root.current
    if(el) {
      el.style.setProperty('--cx',layout.center*100+'%')
      el.style.setProperty('--span',layout.span*height+'px')
    }
    timeline.current={start:changed?now:0,from,previous:current,enter:changed&&current?now:0}
    invalidate()
  },[layout,current,models,refs,height,invalidate])

  useFrame(({camera},dt)=>{
    const root=refs.root.current
    if(!root || !width || !height)return
    camera.updateMatrixWorld()
    const {start,from,enter}=timeline.current
    const now=performance.now()
    const reduced=motion.matches
    const t=reduced||!start?1:Math.min(1,(now-start)/730)
    const ease=t*t*(3-2*t)
    const pulse=enter && !reduced ? Math.min(1,(now-enter)/1190):1
    let moving=t<1||pulse<1
    for(const id of ids){
      const {group,animate}=models.items[id]
      const a=from[id],b=layout.positions[id]
      // A wrapping side model passes behind the centre instead of through it.
      const wrap=Math.abs(a.x-b.x)>layout.span*2.5 && a.scale>.01 && b.scale>.01
      const arc=wrap?Math.sin(pi*t):0
      const lerp=(x:number,y:number)=>MathUtils.lerp(x,y,ease)
      const scale=lerp(a.scale,b.scale)*(1-.65*arc)
      group.position.set(lerp(a.x,b.x),.026,lerp(a.z,b.z)-arc*1.18)
      group.rotation.y=lerp(a.yaw,b.yaw)
      group.scale.setScalar(scale)
      group.visible=scale>.005
      if(!group.visible) continue
      const hover=refs.hover.current===id
      const target=hover?1:0
      const value=MathUtils.damp(values.current[id],target,8,Math.min(dt,.05))
      const active=Math.abs(target-value)>.003 && !reduced
      values.current[id]=active?value:target
      if(active)moving=true
      if(animate) {
        const progress=current===id ? pulse : 1
        animate(reduced ? 0 : Math.max(values.current[id],Math.sin(pi*progress)), progress)
      }
      const label=root.querySelector<HTMLElement>('[data-object="'+id+'"]')
      if(!label)continue
      // Project the anchor into the same pixel coordinate system as the controls.
      const cameraPoint=(y:number,z=0)=>point.set(group.position.x,.026+y*scale,group.position.z+z*scale).project(camera)
      const x=(cameraPoint(0).x+1)*width/2
      const pixels=height*2.696*scale/(13.8-group.position.z)
      const base=(1-cameraPoint(0).y)*height/2
      const top=base-heights[id]*pixels
      const dot=(1-cameraPoint(anchors[id],depths[id]).y)*height/2
      const y=current ? top-MathUtils.clamp(height*(id==='rover' ? .091 : .064),24,94) : dot
      if(!current && id==='atom') label.style.setProperty('--rise',Math.max(29,dot-top+height*.03)+'px')
      label.style.opacity=String(Math.max(0,1-arc*1.6))
      label.style.transform='translate3d('+x+'px,'+y+'px,0)'
      label.style.setProperty('--hit-y',top-y+'px')
      label.style.setProperty('--hit-w',widths[id]*pixels+'px')
      label.style.setProperty('--hit-h',Math.max(40,(heights[id]+.25)*pixels)+'px')
    }
    root.dataset.placed='true'
    if(moving)invalidate()
  })
  return <>{ids.map(id=><primitive key={id} object={models.items[id].group} />)}</>
}
const pi=Math.PI

export function DisplayControls({current,blocked,choose,details,refs}:Controls & {refs:DisplayRefs}) {
  function hover(id:ItemId|'name'|null) {
    refs.hover.current=id
    refs.redraw.current?.()
  }
  const change=(step:number)=>{if(current)choose(neighbour(current,step))}
  return <div ref={refs.root} className="display" data-mode={current?'projects':'home'} inert={blocked}>
    <button className="sign-link" aria-label="Toufic Haddad — About me"
      onPointerEnter={()=>hover('name')} onPointerLeave={()=>hover(null)}
      onFocus={()=>hover('name')} onBlur={()=>hover(null)}
      onClick={()=>{hover(null);details('about')}}>
      <span>About me <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M4 16 16 4M5 4h11v11"/>
      </svg></span>
    </button>
    {ids.map(id=>{
      if(current && (id==='book'||id==='laptop'))return null
      const props={
        className:'object-tag', 'data-object':id, 'data-active':current===id,
        onPointerEnter:()=>hover(id),onPointerLeave:()=>hover(null),
        onFocus:()=>hover(id),onBlur:()=>hover(null),
      }
      const contents=<><span className="object-hit"/><span className="object-name">
        {!current && id!=='laptop' && id!=='book' && <small aria-hidden="true">Project</small>}
        {labels[id]}
        {id==='laptop' && <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4 16 16 4M5 4h11v11"/></svg>}
        {id==='book' && <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>}
      </span></>
      if(id==='laptop')return <a key={id} {...props} href={links.github} target="_blank" rel="noopener noreferrer">{contents}</a>
      return <button key={id} {...props} onClick={()=>{
        hover(null)
        if(id==='book')details('time')
        else if(current===id)details(id)
        else choose(id)
      }}>{contents}</button>
    })}
    {current && <>
      <button className="display-arrow prev" aria-label="Previous project" onClick={()=>change(-1)}>‹</button>
      <button className="display-arrow next" aria-label="Next project" onClick={()=>change(1)}>›</button>
      <div className="display-actions">
        <button className="display-view" onClick={()=>details(current)}>View Project <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M4 16 16 4M5 4h11v11"/>
        </svg></button>
        <div className="display-dots">{carousel.map(id=><button key={id} aria-label={'Select '+labels[id]}
          aria-current={id===current} onClick={()=>choose(id)} />)}</div>
      </div>
      <span className="sr-only" aria-live="polite">{projects.find(p=>p.id===current)?.name}</span>
      <button className="display-back" onClick={()=>choose(null)}>← Workbench</button>
    </>}
  </div>
}
