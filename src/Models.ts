import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { randomSource } from './surfaces'
import { studio } from './Lamp'
import type { ItemId } from './projects'

type Point = [number, number, number]
const pi = Math.PI
const vector = (p: Point) => new T.Vector3(...p)
const silver = '#c3c6c6', steel = '#686d70', brass = '#e7aa53', gold = '#ffc566'
const black = '#181b20', rubber = '#212326', red = '#df3327', cream = '#fff0ce'
type Finish = 'paint' | 'metal' | 'lit'
type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

// Combine fixed parts by finish. Moving parts keep their own local pivot.
class Assembly {
  group = new T.Group()
  batches = new Map<Finish,T.BufferGeometry[]>()
  constructor(public finishes: Record<Finish,T.Material>) {}
  add(color: string, geometry: T.BufferGeometry, p: Point, finish: Finish, rotate: Point = [0,0,0]) {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotate)))
    geo.translate(...p)
    const count = geo.getAttribute('position').count
    const data = new Float32Array(count*3)
    const tint = new T.Color(color)
    for(let i=0;i<count;i++) tint.toArray(data,i*3)
    geo.setAttribute('color',new T.BufferAttribute(data,3))
    if (!this.batches.has(finish)) this.batches.set(finish,[])
    this.batches.get(finish)!.push(geo)
  }
  box(c:string, p:Point, size:Point, f:Finish='paint', radius=0, rotation?:Point) {
    this.add(c, radius ? new RoundedBoxGeometry(...size,1,radius) : new T.BoxGeometry(...size), p,f,rotation)
  }
  cylinder(c:string,p:Point,r:number,h:number,f:Finish='metal',axis:'x'|'y'|'z'='y',n=28) {
    this.add(c,new T.CylinderGeometry(r,r,h,n),p,f,axis==='x'?[0,0,pi/2]:axis==='z'?[pi/2,0,0]:[0,0,0])
  }
  cable(c:string,path:Point[],r:number,f:Finish='paint') {
    const curve = new T.CatmullRomCurve3(path.map(vector))
    this.add(c,new T.TubeGeometry(curve,14,r,6),[0,0,0],f)
  }
  // Real corner radii on thin parts, independent of the sheet thickness.
  panel(c:string, p:Point, w:number, h:number, depth:number, r:number, f:Finish, flat=false) {
    const path = new T.Shape()
    const x=w/2, y=h/2
    path.moveTo(-x+r,-y)
    path.lineTo(x-r,-y)
    path.quadraticCurveTo(x,-y,x,-y+r)
    path.lineTo(x,y-r)
    path.quadraticCurveTo(x,y,x-r,y)
    path.lineTo(-x+r,y)
    path.quadraticCurveTo(-x,y,-x,y-r)
    path.lineTo(-x,-y+r)
    path.quadraticCurveTo(-x,-y,-x+r,-y)
    const bevel=Math.min(.009,depth*.24)
    const geo=new T.ExtrudeGeometry(path,{depth:depth-2*bevel,bevelThickness:bevel,
      bevelSize:bevel,bevelSegments:2,curveSegments:5})
    geo.translate(0,0,bevel-depth/2)
    this.add(c,geo,p,f,flat?[-pi/2,0,0]:[0,0,0])
  }
  // Soft contact under the feet is independent of the directional lamp shadow.
  contact(p:Point,w:number,h:number,opacity:number,r=.18) {
    const canvas=document.createElement('canvas')
    canvas.width=256
    canvas.height=160
    const ctx=canvas.getContext('2d')!
    ctx.fillStyle='#010101'
    ctx.filter='blur(9px)'
    ctx.beginPath()
    ctx.roundRect(20,17,216,126,r*125)
    ctx.fill()
    const map=new T.CanvasTexture(canvas)
    const mesh=new T.Mesh(new T.PlaneGeometry(w*1.19,h*1.27),
      new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false,toneMapped:false}))
    mesh.position.set(...p)
    mesh.rotation.x=-pi/2
    this.group.add(mesh)
    return mesh
  }
  print(p:Point,w:number,h:number,paint:Paint,rx=0,lit=false,resolution=512) {
    const canvas=document.createElement('canvas')
    canvas.width=resolution
    canvas.height=Math.round(resolution*h/w)
    paint(canvas.getContext('2d')!,canvas.width,canvas.height)
    const map=new T.CanvasTexture(canvas)
    map.anisotropy=4
    map.colorSpace=T.SRGBColorSpace
    const material=lit?new T.MeshBasicMaterial({map,toneMapped:false}):new T.MeshStandardMaterial({map,roughness:.72,alphaTest:.4})
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
    mesh.position.set(...p)
    mesh.rotation.x=rx
    this.group.add(mesh)
    return mesh
  }
  finish() {
    for (const [key,geos] of this.batches) {
      const mesh=new T.Mesh(mergeGeometries(geos),this.finishes[key])
      mesh.castShadow=key!=='lit'
      mesh.receiveShadow=mesh.castShadow
      this.group.add(mesh)
      geos.forEach(geo=>geo.dispose())
    }
    this.batches.clear()
    return this.group
  }
}

function rover(body:Assembly) {
  // Two driven wheels, a low open frame and a forward camera.
  const wheels:T.Group[]=[]
  for (const x of [-.948,.948]) body.contact([x,.008,.09],.422,.48,.87,.45)
  for(const s of [-1,1]) {
    const wheel=new Assembly(body.finishes)
    wheel.cylinder('#111216',[0,0,0],.488,.315,'paint','x',48)
    for(let j=0;j<24;j++) {
      for(let k=-1;k<=1;k++){
        const a=2*pi*(j+(k===0?.32:0))/24
        wheel.box(k===0?'#212326':'#1b1c1f',[.109*k,.49*Math.cos(a),.49*Math.sin(a)],
          [.101,.067,.097],'paint',.009,[a,0,0])
      }
    }
    for(const [r,x,h,c] of [[.414,.158,.018,rubber],[.322,.174,.03,steel],[.296,.191,.013,silver],
      [.255,.2,.018,black],[.133,.213,.036,steel],[.089,.239,.026,silver],[.046,.26,.022,black]] as const)
      wheel.cylinder(c,[x*s,0,0],r,h,c===rubber?'paint':'metal','x',36)
    for(let i=0;i<6;i++){
      const a=i*pi/3
      wheel.box(steel,[s*.21,.174*Math.cos(a),.174*Math.sin(a)],[.025,.15,.052],'metal',0,[a,0,0])
      wheel.cylinder(brass,[s*.233,.188*Math.cos(a),.188*Math.sin(a)],.024,.027,'metal','x',8)
    }
    const g=wheel.finish()
    g.position.set(s*.948,.523,.09)
    body.group.add(g)
    wheels.push(g)
    body.cylinder(steel,[s*.65,.52,.09],.17,.38,'metal','x')
    body.box(steel,[s*.67,.47,0],[.07,.24,1.32],'metal',.02)
    for(const z of [-.49,.47]) {
      body.cylinder(silver,[s*.596,.772,z],.044,.69)
      body.cylinder(brass,[s*.596,.99,z],.06,.1)
      body.cylinder(black,[s*.596,1.131,z],.061,.046)
      body.cylinder(silver,[s*.596,1.166,z],.031,.025,'metal','y',6)
    }
    body.box(black,[s*.56,1.04,-.43],[.16,.28,.18],'paint',.03)
    body.cable(s<0?red:'#f8881d',[[s*.52,.54,.48],[s*.68,.77,.54],[s*.56,.98,.39],[s*.48,1.19,-.15],[s*.33,1.07,-.15]],.021)
    body.cable('#323238',[[s*.5,.56,.49],[s*.63,.8,.53],[s*.56,1,.4],[s*.45,1.21,-.25],[s*.32,1.07,-.18]],.019)
  }
  body.box(black,[0,.377,0],[1.4,.1,1.34],'paint',.035)
  body.box('#26282e',[0,.63,-.16],[1.03,.395,.86],'paint',.05)
  body.cylinder(steel,[0,.18,-.54],.123,.26)
  body.add(black,new T.SphereGeometry(.12,16,10),[0,.12,-.55],'paint')
  body.box('#155d42',[0,1.013,0],[1.18,.062,.94],'paint',.035)
  body.box('#243332',[0,1.077,.03],[.42,.071,.39],'paint',.014)
  body.box('#343a3b',[0,1.118,.03],[.32,.02,.32],'metal')
  for (let i=0;i<9;i++) {
    body.box('#333739',[-.144+.036*i,1.139,.03],[.015,.035,.295],'metal')
    for(const sign of [-1,1]) {
      body.box('#b9954d',[sign*(.244+.016*i),1.047,.268],[.007,.005,.093])
      body.box('#cda657',[sign*.248,1.05,-.135+.038*i],[.04,.009,.013],'metal')
    }
  }
  for(let i=0;i<16;i++){
    body.cylinder(gold,[-.491+.065*i,1.067,.397],.015,.055,'metal','y',6)
    body.box(gold,[-.49+.065*i,1.051,.32],[.023,.012,.11],'metal')
  }
  for(const x of [-.425,.425]){
    body.box('#8a9292',[x,1.117,-.21],[.206,.15,.33],'metal',.008)
    for(let j=0;j<5;j++) body.box(black,[x,1.08,.055+j*.047],[.21,.064,.026])
  }
  body.box(silver,[0,.516,.626],[1.4,.102,.119],'metal',.018)
  body.box(black,[0,.39,.673],[1.08,.167,.123],'paint',.02)
  for(const x of [-.62,-.42,.42,.62]){
    body.cylinder(black,[x,.52,.694],.051,.035,'metal','z',12)
    body.cylinder(silver,[x,.52,.716],.027,.014,'metal','z',6)
  }
  for(const x of [-.415,-.21,.21,.415]) body.cylinder('#424850',[x,.39,.736],.036,.012,'metal','z',14)
  body.box('#25292d',[0,.817,.614],[.532,.516,.215],'paint',.043)
  for(const x of [-.207,.207]) for(const y of [.623,1.01])
    body.cylinder(brass,[x,y,.733],.026,.025,'metal','z',8)
  for(const [r,z,c] of [[.185,.731,black],[.157,.77,steel],[.141,.802,'#131318'],[.103,.825,'#28334d'],[.074,.836,'#0c0f1d']] as const)
    body.cylinder(c,[0,.817,z],r,.042,'metal','z',32)
  body.cylinder('#8cbaff',[-.033,.867,.863],.017,.006,'lit','z')
  body.cylinder('#ffb02b',[.422,.84,.562],.031,.028,'lit','z')
  body.cable(red,[[.042,.94,.55],[.206,1.12,.443],[.47,1.156,.243],[.499,1.046,.145]],.015)
  return (amount:number)=>{for(const wheel of wheels) wheel.rotation.x=amount*1.3}
}

function quantum(body:Assembly) {
  // Turned edges and brushed reflections on the outer wall of each plate.
  const bronze='#895125', amber='#ba7524', nickel='#918378'
  function plate(y:number,r:number,h:number,metal:string) {
    const edge=Math.min(.012,h*.23)
    const rim=new T.LatheGeometry([
      new T.Vector2(r-edge,-h/2),new T.Vector2(r,-h/2+edge),
      new T.Vector2(r,h/2-edge),new T.Vector2(r-edge,h/2),
    ],72)
    body.add(metal,rim,[0,y,0],'metal')
    body.cylinder(metal,[0,y,0],r-edge,h,'metal','y',64)
    body.cylinder('#49301f',[0,y-h*.5,0],r-.008,.005,'metal','y',64)
  }
  body.contact([0,.006,0],1.2,1.19,.78,.5)
  body.cylinder('#252320',[0,.016,0],.541,.03,'paint','y',64)
  plate(.095,.552,.137,nickel)
  plate(.167,.474,.018,'#52443c')
  body.cylinder(bronze,[0,.991,0],.07,1.68)
  const levels=[.714,1.065,1.41,1.761]
  levels.forEach((y,j)=>{
    const r=.465+j*.016
    plate(y,r,j===3?.076:.042,j===3?nickel:amber)
    plate(y+.032,r*.825,.023,bronze)
    plate(y-.057,.17,.06,bronze)
    plate(y-.098,.133,.033,amber)
    for(let i=0;i<16;i++){
      const a=pi*i/8
      body.cylinder(i%2?bronze:amber,[(r-.046)*Math.cos(a),y+.045,(r-.046)*Math.sin(a)],.012,.056,'metal','y',8)
    }
  })
  plate(1.813,.415,.032,nickel)
  body.cylinder(bronze,[0,1.854,0],.036,.09)
  plate(1.908,.067,.045,nickel)
  for(let i=0;i<16;i++){
    const a=i*pi/8, x=Math.cos(a), z=Math.sin(a)
    const r=i%2?.357:.398
    body.cylinder(i%4?amber:nickel,[x*r,1.219,z*r],i%4?.008:.016,1.07,'metal','y',10)
    const wire=i%2?'#e59b41':'#b36421'
    body.cable(wire,[[r*x,.704,r*z],[r*x,.518,r*z],[.33*x,.407,.33*z],
      [.234*x,.338,.234*z],[.218*x,.179,.218*z]],.009,'metal')
    body.cylinder(amber,[x*.218,.211,z*.218],.013,.08,'metal','y',8)
    if(i%2===0) {
      body.cable(bronze,[[x*.25,.72,z*.25],[x*.23,1,z*.23],[x*.244,1.36,z*.244],[x*.263,1.72,z*.263]],.008,'metal')
      for(const y of levels.slice(0,3))
        body.cylinder(amber,[x*r,y+.068,z*r],.023,.066,'metal','y',8)
    }
  }
  const light=new T.MeshBasicMaterial({toneMapped:false})
  const halo=new T.MeshBasicMaterial({color:'#69dfff',transparent:true,depthWrite:false,toneMapped:false})
  for (const y of [.52,.866,1.215,1.544]) {
    const core=new T.Mesh(new T.CylinderGeometry(.1,.1,.078,28),light)
    core.position.y=y
    body.group.add(core)
    const shell=new T.Mesh(new T.CylinderGeometry(.14,.14,.125,28,1,true),halo)
    shell.position.y=y
    body.group.add(shell)
  }
  for(const y of levels.slice(0,3)){
    const rim=new T.Mesh(new T.TorusGeometry(.465+(y-.714)*.046,.007,5,64),halo)
    rim.rotation.x=pi/2
    rim.position.y=y+.013
    body.group.add(rim)
  }
  return (a:number)=>{
    light.color.setRGB(.152-.064*a,.066+.685*a,.019+.981*a)
    halo.opacity=.9*a
  }
}

function poker(body:Assembly) {
  function chips(x:number,z:number,n:number,color:string) {
    body.contact([x,.009,z],.49,.49,.77,.5)
    for(let i=0;i<n;i++) {
      const y=.032+i*.064
      body.cylinder(color,[x,y,z],.218,.061,'paint','y',48)
      body.cylinder('#402825',[x,y-.03,z],.218,.005,'paint','y',40)
      for(let j=0;j<6;j++) {
        const a=j*pi/3+i*.36
        body.box(cream,[x+.199*Math.sin(a),y,z+.199*Math.cos(a)],[.076,.057,.038],'paint',0,[0,a,0])
      }
    }
    body.cylinder(color,[x,n*.064,z],.163,.006,'paint')
    body.add(cream,new T.TorusGeometry(.152,.004,5,36),[x,n*.064+.003,z],'paint',[pi/2,0,0])
  }
  chips(-.247,-.211,12,'#af211a')
  chips(-.541,.132,7,'#dabe94')
  chips(-.374,.548,4,'#193457')
  const hand:T.Group[]=[]
  for (const s of [-1,1]){
    const card=new Assembly(body.finishes)
    const suit=s===-1?'♠':'♥'
    card.panel('#e4d1b9',[0,.411,0],.544,.822,.012,.036,'paint')
    card.print([0,.411,.007],.545,.822,(ctx,w,h)=>{
      const paper=ctx.createLinearGradient(0,0,w,h)
      paper.addColorStop(0,'#fff9ec')
      paper.addColorStop(.75,'#fff5e7')
      paper.addColorStop(1,'#e9d8bf')
      ctx.beginPath()
      ctx.roundRect(0,0,w,h,34)
      ctx.fillStyle=paper
      ctx.fill()
      ctx.fillStyle=s===-1?'#171822':'#cf2020'
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      ctx.font='350px serif'
      ctx.fillText(suit,w/2,h/2)
      for(let i=0;i<2;i++){
        ctx.font='bold 123px serif'
        ctx.fillText('A',64,82)
        ctx.font='104px serif'
        ctx.fillText(suit,65,177)
        ctx.translate(w,h)
        ctx.rotate(pi)
      }
    })
    const group=card.finish()
    group.rotation.order='YXZ'
    group.rotation.set(s<0 ? -.24 : -.27,s*.11,-s*.155)
    group.position.set(s<0 ? .123 : .353,.044,s<0 ? .261 : .433)
    hand.push(group)
    body.group.add(group)
  }
  return (a:number,progress:number)=>{
    const turn=Math.min(1,progress*1.4)
    hand[1].rotation.y=.11+.35*a+2*pi*turn*turn*(3-2*turn)
    hand[1].position.z=.433+.415*Math.sin(pi*turn)
    hand[1].rotation.z=-.155-.19*a
    hand[1].position.y=.044+.127*a
    hand[0].rotation.z=.155+.095*a
    hand[0].position.y=.044+.028*a
  }
}

// A high-resolution, locally drawn editor stays legible when the lid tilts.
function editor(c:CanvasRenderingContext2D, w:number, h:number) {
  c.scale(w/1024,h/585)
  const rect=(color:string,x:number,y:number,width:number,height:number)=>{
    c.fillStyle=color
    c.fillRect(x,y,width,height)
  }
  function text(value:string,x:number,y:number,color='#bbc1cb',font='25px monospace'){
    c.font=font
    c.fillStyle=color
    c.fillText(value,x,y)
    return c.measureText(value).width
  }
  rect('#101319',0,0,1024,585)
  rect('#161920',0,0,272,585)
  rect('#1e2126',0,0,54,585)
  rect('#25282e',272,0,752,48)
  rect('#101319',272,0,202,48)
  rect('#d3a265',272,0,202,3)
  rect('#313640',54,151,218,40)
  rect('#242b36',272,264,752,42)
  rect('#1f2732',0,551,1024,34)
  for(let i=0;i<5;i++){
    c.strokeStyle=i?'#79818d':'#d0d6df'
    c.lineWidth=2.5
    c.beginPath()
    if (i===0) {
      c.rect(19,25,17,23)
      c.rect(13,20,17,23)
    } else {
      c.arc(26,28+i*57,10,0,Math.PI*2)
      c.moveTo(32,35+i*57)
      c.lineTo(39,42+i*57)
    }
    c.stroke()
  }
  text('EXPLORER',72,33,'#d7dce5','bold 21px sans-serif')
  text('⌄  SEEKR',70,86,'#f2f3f9','bold 23px sans-serif')
  text('⌄  src',90,132)
  ;['seekr.py','vision.py','control.py','motors.py'].forEach((name,i)=>{
    text('◆',106,179+i*42,'#53b6df','19px sans-serif')
    text(name,137,179+i*42,'#e5e5e7','24px sans-serif')
  })
  text('›  hardware',92,358)
  text('  README.md',74,404)
  text('◆',293,32,'#58b7e7')
  text('seekr.py',327,32,'#ecedef')
  text('×',446,32)
  text('···',950,31)
  text('  main',40,576,'#c1c5cd','20px monospace')
  text('Ln 6, Col 9      UTF-8      Python',578,576,'#c1c5cd','20px monospace')
  const lines=['import cv2','from seekr.control import Rover','','def main():','    rover = Rover()',
    '    while rover.ready():','        frame = rover.camera.read()','        rover.process(frame)','','if __name__ == "__main__":','    main()']
  lines.forEach((line,i)=>{
    const y=90+i*42
    text(String(i+1).padStart(2),289,y,'#888f9b','24px monospace')
    let x=351
    for(const token of line.match(/"[^"]+"|\w+|\W/g)??[]) {
      const color=/^(import|while|if|from)$/.test(token)?'#f995ad':token==='def'?'#73cffe':
        token==='Rover'?'#72d4c7':token.startsWith('"')?'#f1aa7b':
        /^(ready|main|read|process)$/.test(token)?'#ffda95':'#e2e4ed'
      x+=text(token,x,y,color,'29px monospace')
    }
  })
  const reflection=c.createLinearGradient(25,0,710,420)
  reflection.addColorStop(0,'#ffe0b619')
  reflection.addColorStop(.52,'#f5ceab09')
  reflection.addColorStop(.53,'#f8d3bd03')
  reflection.addColorStop(1,'#00000003')
  c.fillStyle=reflection
  c.fillRect(0,0,1024,585)
}

function laptop(body:Assembly) {
  body.contact([0,.008,.02],2.46,1.6,.84,.09)
  body.panel('#464749',[0,.027,0],2.31,1.49,.046,.09,'metal',true)
  body.panel('#888483',[0,.069,0],2.35,1.52,.052,.075,'metal',true)
  body.panel('#23242a',[0,.095,-.192],2.065,.806,.008,.037,'paint',true)
  body.cylinder('#191a1f',[0,.114,-.665],.05,1.99,'metal','x')
  for(const x of [-1.026,1.026])body.cylinder(steel,[x,.114,-.665],.051,.122,'metal','x')
  for(const z of [-.48,-.299])body.box('#141418',[-1.184,.061,z],[.006,.023,.119],'paint',.002)
  body.panel('#4c4a48',[0,.095,.487],.838,.44,.005,.033,'metal',true)
  body.panel('#686666',[0,.098,.487],.824,.425,.004,.033,'metal',true)
  body.box('#514f50',[0,.078,.767],[.445,.025,.009],'metal',.004)
  const rows=['1234567890-=','QWERTYUIOP[]','ASDFGHJKL;','ZXCVBNM,./']
  const legends:{x:number,z:number,label:string}[]=[]
  for(let i=0;i<6;i++){
    const keys=i===5?[1,1,1.4,5.8,1.4,1,1,1,1.4]:i===0?Array(15).fill(1):
      [[1,...Array(12).fill(1),2],[1.5,...Array(12).fill(1),1.5],
       [1.75,...Array(10).fill(1),3.25],[2.25,...Array(10).fill(1),2.75]][i-1]
    let edge=-1.007
    for(const [j,key] of keys.entries()){
      const w=key*2.014/15
      const x=edge+w/2, z=-.528+.132*i
      body.box('#1d2026',[x,.116,z],[w-.014,.032,.111],'paint',.01)
      legends.push({x,z,label:rows[i-1]?.[j-1]??(key>4?'':'–')})
      edge+=w
    }
  }
  body.print([0,.133,-.198],2.04,.812,(c,w,h)=>{
    c.fillStyle='#bac1cc'
    c.font='16px monospace'
    c.textAlign='center'
    for(const {x,z,label} of legends)c.fillText(label,w*(.5+x/2.04),h*(.5+(z+.198)/.812)+5)
  },-pi/2,true,768)
  const lid=new Assembly(body.finishes)
  lid.panel('#98918c',[0,.734,0],2.35,1.456,.052,.069,'metal')
  lid.panel('#0b0d10',[0,.732,.031],2.331,1.437,.015,.061,'paint')
  lid.cylinder('#273140',[0,1.415,.04],.014,.005,'metal','z')
  const display=lid.print([0,.748,.041],2.234,1.271,editor,0,true,1024)
  const screen=lid.finish()
  screen.position.set(0,.108,-.666)
  screen.rotation.x=-.225
  body.group.add(screen)
  return (a:number)=>{
    screen.rotation.x=-.225+.073*a
    display.material.color.setScalar(1+.46*a)
  }
}

function notebook(body:Assembly) {
  const leather='#905831'
  body.contact([0,.006,0],1.775,1.34,.83,.13)
  body.panel(leather,[0,.019,0],1.668,1.253,.038,.078,'paint',true)
  body.panel('#ebcda1',[0,.108,0],1.618,1.205,.144,.057,'paint',true)
  for(const y of [.056,.071,.094,.131,.149,.158])
    body.panel('#ba9970',[0,y,0],1.637,1.224,.003,.06,'paint',true)
  body.panel(leather,[0,.198,0],1.668,1.253,.042,.078,'paint',true)
  body.box(leather,[-.804,.114,0],[.093,.21,1.238],'paint',.044)
  body.print([0,.22,0],1.672,1.255,(ctx,w,h)=>{
    const rand=randomSource()
    ctx.beginPath()
    ctx.roundRect(0,0,w,h,25)
    ctx.clip()
    const color=ctx.createLinearGradient(0,0,w,h)
    color.addColorStop(0,'#cb9566')
    color.addColorStop(.56,'#bc8250')
    color.addColorStop(1,'#a46b39')
    ctx.fillStyle=color
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<41000;i++){
      ctx.fillStyle=i%2?'#ffe6aa23':'#53251524'
      ctx.fillRect(rand()*w,rand()*h,rand()*2.5,1)
    }
    ctx.strokeStyle='#f1bd85'
    ctx.lineWidth=1.25
    ctx.setLineDash([5,4])
    ctx.beginPath()
    ctx.roundRect(12,12,w-24,h-24,18)
    ctx.stroke()
  },-pi/2)
  body.box('#211e1f',[.618,.11,0],[.088,.238,1.281],'paint',.018)
  for(let j=-2;j<=2;j++)body.box('#322c29',[.618+j*.014,.23,0],[.006,.002,1.239])
  const pencil=new Assembly(body.finishes)
  pencil.cylinder('#171a20',[0,0,0],.044,1.076,'paint','x',6)
  pencil.cylinder(brass,[.511,0,0],.046,.132,'metal','x')
  for(let i=0;i<3;i++)pencil.cylinder('#895524',[.473+i*.036,0,0],.047,.006,'metal','x')
  pencil.cylinder(black,[.595,0,0],.042,.035,'paint','x')
  pencil.add('#f3ceb0',new T.ConeGeometry(.046,.174,8),[-.617,0,0],'paint',[0,0,pi/2])
  pencil.add('#272522',new T.ConeGeometry(.017,.059,8),[-.683,0,0],'paint',[0,0,pi/2])
  const pen=pencil.finish()
  const shade=body.contact([-.001,.223,.028],1.28,.112,.49,.41)
  pen.position.set(-.034,.265,0)
  body.group.add(pen)
  return (a:number)=>{
    pen.position.y=.265+.156*a
    pen.rotation.y=.644-.125*a
    pen.rotation.z=-.112*a
    shade.rotation.order='YXZ'
    shade.rotation.y=pen.rotation.y
    shade.scale.y=1+.56*a
    shade.material.opacity=.49-.36*a
  }
}

function shadowTexture() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const c=canvas.getContext('2d')!
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#100807e0')
  g.addColorStop(.5,'#10080793')
  g.addColorStop(1,'#10080700')
  c.fillStyle=g
  c.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}

export function buildModels() {
  const envMap=studio()
  const finishes={
    paint:new T.MeshStandardMaterial({vertexColors:true,roughness:.71,envMap,envMapIntensity:.38}),
    metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.83,envMap,envMapIntensity:.53}),
    lit:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
  }
  const shade=new T.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false})
  const make=(id:ItemId,build:(b:Assembly)=>void|((a:number,progress:number)=>void),w:number,h:number)=>{
    const parts=new Assembly(finishes)
    const animate=build(parts)
    const group=parts.finish()
    const shadow=new T.Mesh(new T.PlaneGeometry(w,h),shade)
    shadow.rotation.x=-pi/2
    shadow.position.y=.006
    group.add(shadow)
    group.name=id
    return {group,animate}
  }
  const items={
    rover:make('rover',rover,3.04,2.17),
    atom:make('atom',quantum,1.62,1.62),
    cards:make('cards',poker,2.02,1.75),
    book:make('book',notebook,2.56,1.93),
    laptop:make('laptop',laptop,3.47,2.25),
  }
  function dispose(){
    const resources=new Set<{dispose:()=>void}>([envMap])
    for(const {group} of Object.values(items)) group.traverse(node=>{
      if(node instanceof T.Mesh) {
        resources.add(node.geometry)
        resources.add(node.material)
        if(node.material.map) resources.add(node.material.map)
      }
    })
    resources.forEach(resource=>resource.dispose())
  }
  return {items,dispose}
}
