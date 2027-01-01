import { useState, type KeyboardEvent } from 'react'
import photo from './qiskit-fall-fest.webp'
import { Lambda, Mx, RatioOne, RatioTwo, Time } from './QuantumMath'
import './Quantum.css'

const tabs = ['My work', 'Noise analysis', 'Team results']

// Archived ibm_quebec data at h/J = 1, second run, t = 2.0, transverse magnetization.
// Each value is the Mx column in extra.raw_evs for the corresponding noise factor.
const measured = [0.25034804, 0.12873151, 0.07534400, 0.03462054, 0.01934068]
const exact = 0.49435018
const fits = [
  {name:'Linear', value:(x:number) => 0.26851466 - 0.05561257*x},
  {name:'Exponential', value:(x:number) => 0.471042875*Math.exp(-0.633800394*x) - 0.0003253335},
]

// Mean absolute error over 3 observables × 4 times, from the three archived JSON runs.
// The exponential column uses a fitted asymptote. Ratios use unrounded values.
const methods = ['Raw', 'Linear', 'Quadratic', 'Exponential']
const runs = [
  {field:1, scales:'1, 3, 5', errors:[0.14174420,0.10504338,0.05882120,0.03254273]},
  {field:1, scales:'1–5', errors:[0.14474445,0.11816076,0.06137320,0.02898493]},
  {field:2, scales:'1–5', errors:[0.11414260,0.09516516,0.05031246,0.02970000]},
]

function MyWork() {
  return <>
    <div>
      <h3>Noise modeling &amp; data visualization</h3>
      <p>Our team of five simulated 12 interacting spins on IBM’s Québec quantum processor. I studied how noise affected our measurements and tested how well we could correct them.</p>
      <h4>How I varied the noise</h4>
      <p>I used gate folding to study noise at scales from 1× to 5×. Each extra pair of controlled-Z (CZ) gates cancels out in an ideal circuit but adds noise on hardware.</p>
      <h4>How I evaluated the correction</h4>
      <p>I plotted magnetization and nearest-neighbor spin correlations against noise level. I compared linear and exponential fits with an exact classical calculation and checked where the estimates fell short.</p>
    </div>
    <figure className="quantum-photo">
      <img src={photo} alt="Qiskit Fall Fest participants at the University of Ottawa"/>
      <figcaption>Qiskit Fall Fest 2026 · University of Ottawa</figcaption>
    </figure>
  </>
}

const px = (x:number) => 41 + 61*x
const py = (y:number) => 165 - 280*y

function Analysis() {
  const [selected, setSelected] = useState(1)
  const fit = fits[selected]
  const estimate = fit.value(0)
  const line = Array.from({length:101}, (_,i)=>px(i/20)+','+py(fit.value(i/20))).join(' ')
  return <>
    <div>
      <h3>What would we measure at zero noise?</h3>
      <p>I used zero-noise extrapolation (ZNE) to estimate the answer. The five dots show measured transverse magnetization as we increased the noise. The curve extends back to zero, where we have no hardware measurement.</p>
      <div className="q-choice" role="group" aria-label="Fit model">
        {fits.map((f,i)=><button key={f.name} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{f.name}</button>)}
      </div>
      <p aria-live="polite" aria-atomic="true">The raw reading was {measured[0].toFixed(3)}. The {fit.name.toLowerCase()} fit gives <b>{estimate.toFixed(3)}</b>, compared with the exact value of {exact.toFixed(3)}.</p>
      <p>In this example the signal drops quickly, then levels off. The exponential curve captures that bend.</p>
    </div>
    <figure className="q-plot">
      <figcaption>Transverse magnetization <span className="q-symbol">(<Mx/>)</span></figcaption>
      <svg viewBox="0 0 370 218" role="img" aria-label={fit.name+' fit at zero noise '+estimate.toFixed(3)+'. Measured values at scales 1 to 5 are '+measured.map(v=>v.toFixed(3)).join(', ')+'. Exact reference '+exact.toFixed(3)}>
        {[0,.1,.2,.3,.4,.5].map(v=><g key={v}>
          <line x1="41" x2="346" y1={py(v)} y2={py(v)} stroke="#ffffff23"/>
          <text x="30" y={py(v)+4} textAnchor="end">{v.toFixed(1)}</text>
          <text x={px(v*10)} y="189" textAnchor="middle">{v*10}</text>
        </g>)}
        <line x1="41" x2="346" y1={py(exact)} y2={py(exact)} stroke="#8ae3d7" strokeDasharray="5 4" strokeWidth="2"/>
        <polyline points={line} fill="none" stroke="var(--amber)" strokeWidth="2.5"/>
        {measured.map((m,i)=><circle key={i} cx={px(i+1)} cy={py(m)} r="4.8" fill="#fff9ed" stroke="#15181b" strokeWidth="1.5"/>)}
        <circle cx={px(0)} cy={py(estimate)} r="5" fill="#202124" stroke="var(--amber)" strokeWidth="3"/>
        <text x="220" y="211" textAnchor="end">Noise scale</text>
        <Lambda/>
      </svg>
      <div className="q-key"><span>Measured</span><span>{fit.name} fit</span><span>Exact</span></div>
      <small className="q-context">
        <span>Run 2</span><RatioOne/><Time/><span>4,000 shots per circuit</span>
      </small>
    </figure>
  </>
}

function Results({repository}:{repository:string}) {
  const [selected, setSelected] = useState(1)
  const run = runs[selected]
  return <>
    <div>
      <h3>How much error remained?</h3>
      <p>Exponential zero-noise extrapolation reduced mean absolute error by <b>74–80%</b> across three IBM hardware runs. We averaged the error over three observables at four time points per run.</p>
      <h4>Where the model fell short</h4>
      <p>In the two runs with five noise levels, 5 of 24 exponential fits failed our statistical check. The improvement varied across measurements.</p>
      <details>
        <summary>My follow-up work after the event</summary>
        <p>I documented how to repeat the analysis offline and added Python tests that recalculate all 12 method-by-run averages from the saved measurements. I also checked that the Qiskit Aer demo model includes gate errors.</p>
        <a href={repository+'/commit/f2633e9875213c4e9e24ec884baf625afee8fdf7'} target="_blank" rel="noopener noreferrer">View my test code on GitHub</a>
      </details>
    </div>
    <figure className="q-bars">
      <figcaption>Mean absolute error · Lower is better</figcaption>
      <div className="q-choice" role="group" aria-label="IBM hardware run">
        {runs.map((_,i)=><button key={i} aria-pressed={selected===i} onClick={()=>setSelected(i)}>Run {i+1}</button>)}
      </div>
      <div aria-live="polite" aria-atomic="true">
        {methods.map((name,i)=><div className="q-bar" key={name}>
          <span>{name}</span><div><div style={{width:100*run.errors[i]/.15+'%'}}/></div>
          <span>{run.errors[i].toFixed(3)}</span>
        </div>)}
        <small className="q-context">
          <span>Run {selected+1}</span>{run.field === 1 ? <RatioOne/> : <RatioTwo/>}
          <span>Noise scales {run.scales}</span>
        </small>
      </div>
    </figure>
  </>
}

type Props = {repository: string; back: () => void; all: () => void}

export default function Quantum({repository, back, all}: Props) {
  const [active, setActive] = useState(0)
  function move(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    const n = tabs.length
    const next = event.key === 'ArrowRight' ? (i+1)%n : event.key === 'ArrowLeft' ? (i+n-1)%n
      : event.key === 'Home' ? 0 : event.key === 'End' ? n-1 : null
    if (next === null) return
    event.preventDefault()
    setActive(next)
    event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
  }
  return <article className="folio-page quantum">
    <button className="folio-return" onClick={back}>← Workbench</button>
    <header><h2 id="th-title">IBM Quantum</h2><span className="folio-date">UO-Qubit · Qiskit Fall Fest 2026</span></header>
    <div role="tablist" aria-label="IBM Quantum project">
      {tabs.map((label,i)=><button key={label} id={'q-tab-'+i} role="tab" aria-selected={active===i}
        aria-controls={'q-panel-'+i} tabIndex={active===i?0:-1}
        onKeyDown={event=>move(event,i)} onClick={()=>setActive(i)}>{label}</button>)}
    </div>
    <section role="tabpanel" id="q-panel-0" aria-labelledby="q-tab-0" tabIndex={0} hidden={active!==0}><MyWork/></section>
    <section role="tabpanel" id="q-panel-1" aria-labelledby="q-tab-1" tabIndex={0} hidden={active!==1}><Analysis/></section>
    <section role="tabpanel" id="q-panel-2" aria-labelledby="q-tab-2" tabIndex={0} hidden={active!==2}><Results repository={repository}/></section>
    <footer>
      <span>Python · Qiskit · 12-spin transverse-field Ising model</span>
      <div><a href={repository} target="_blank" rel="noopener noreferrer">GitHub
        <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 13L13 3M4 3H13V12"/></svg>
      </a><button onClick={all}>All projects →</button></div>
    </footer>
  </article>
}
