import { useRef } from 'react'
import certificate from './qiskit-2026.png'
import pdf from './qiskit-2026.pdf?url'
import './Certifications.css'

const badges = [
  {
    name:'Arduino II', date:'Nov 4, 2026',
    path:'M12 12C8 4 2 6 2 12s6 8 10 0 10-6 10 0-6 8-10 0ZM5 12h3m8 0h3m-1.5-1.5v3',
    note:'I completed Arduino I on October 6, then took Arduino II. I worked through C++ examples that use Arduino libraries to read sensors and control electronic components.'
  },
  {
    name:'Soldering I', date:'Oct 14, 2026',
    path:'m10 13-2-2 9-9 5 5-9 9-3-3Zm-1-1-5 5-1 4 4-1 5-5m-6-6 9 9M12 21h9',
    note:'I learned how to solder electronic connections and remove solder when a component needs to be replaced.'
  },
  {
    name:'3D Modelling I', date:'Oct 23, 2026',
    path:'m12 2 9 5v10l-9 5-9-5V7l9-5Zm-9 5 9 5 9-5m-9 5v10',
    note:'In Onshape, I dimensioned 2D sketches, extruded them into 3D parts and used fillets to round the edges.'
  },
  {
    name:'3D Scanning I', date:'Oct 21, 2026',
    path:'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M2 12h20M7 9l5-3 5 3m0 6-5 3-5-3',
    note:'I used a handheld scanner to turn physical objects into 3D models and learned how to bring the scans into Blender and SolidWorks.'
  }
]

const workshops = [
  {
    name:'Verilog & FPGA · Part 1', date:'Nov 5, 2026',
    path:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
    note:'I used Verilog and Quartus to control the onboard LEDs on an Altera DE2-115 FPGA board and create different lighting patterns.'
  },
  {
    name:'Verilog & FPGA · Part 2', date:'Nov 12, 2026',
    path:'M3 12h6M9 6v12m4-12v12m0-10h5V2m-5 14h5v6m-5-10h6',
    note:'I helped wire a MOSFET circuit on a breadboard and connected it to an FPGA. We programmed the board to control the external circuit.'
  }
]

function Training({title,issuer,description,items}:{
  title:string
  issuer:string
  description?:string
  items:typeof badges
}) {
  return <section className="training">
    <h3>{title}<span>{issuer}</span></h3>
    {description && <p className="training-description">{description}</p>}
    {items.map(item=><details name="training" key={item.name} onToggle={e=>{
      const row = e.currentTarget
      if (row.open) requestAnimationFrame(()=>row.scrollIntoView({block:'nearest'}))
    }}>
      <summary>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.path}/></svg>
        <b>{item.name}</b>
        <span>{item.date}</span>
        <svg className="training-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </summary>
      <p>{item.note}</p>
    </details>)}
  </section>
}

export default function Certifications() {
  const viewer = useRef<HTMLDialogElement>(null)
  return <div className="credentials">
    <button className="credential" aria-haspopup="dialog" onClick={()=>viewer.current?.showModal()}>
      <img src={certificate} alt=""/>
      <span className="credential-type">Certificate of participation</span>
      <strong>Qiskit Fall Fest 2026</strong>
      <span className="credential-issued">IBM Quantum · Issued Oct 18, 2026</span>
      <span className="credential-open">View certificate <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
    </button>
    <div className="training-groups">
      <Training
        title="Technical Training"
        issuer="University of Ottawa"
        description="Hands-on engineering workshops completed through the Centre for Entrepreneurship and Engineering Design (CEED), with digital badges recorded on MakerRepo."
        items={badges}
      />
      <Training title="Technical Workshops" issuer="IEEE University of Ottawa Student Branch" items={workshops}/>
    </div>
    <dialog className="credential-view" ref={viewer} aria-label="Qiskit Fall Fest 2026 certificate"
      onKeyDown={e=>e.stopPropagation()} onClick={e=>{if(e.target===e.currentTarget) e.currentTarget.close()}}>
      <img src={certificate} alt="IBM certificate of participation awarded to Toufic Haddad for Qiskit Fall Fest 2026 on October 18, 2026."/>
      <div>
        <a href={pdf} download="Toufic-Haddad-Qiskit-Fall-Fest-2026.pdf">Download PDF <span aria-hidden="true">↓</span></a>
        <button onClick={()=>viewer.current?.close()}>Close <span aria-hidden="true">×</span></button>
      </div>
    </dialog>
  </div>
}
