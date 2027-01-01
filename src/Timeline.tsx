import { useRef, useState } from 'react'
import type { ProjectId } from './projects'
import graduation from './ib-graduation.webp'
import laptop from './laptop.webp'
import qiskit from './qiskit-fall-fest.webp'
import cards from './cards.webp'
import rover from './rover.webp'
import './Timeline.css'

type Destination = ProjectId | 'about'
type Milestone = {
  id: Destination | 'university'
  date: string
  title: string
  heading: string
  description: string
  art: string
  photoAlt?: string
  action?: string
}

const events: Milestone[] = [
  {
    id:'about', date:'Before university', title:'IB graduation', art:graduation,
    photoAlt:'Toufic Haddad in a graduation gown with a burgundy honours stole',
    heading:'International Baccalaureate',
    description:'I graduated from the IB program as salutatorian of my class.',
    action:'About me'
  },
  {
    id:'university', date:'Fall 2026', title:'University of Ottawa', art:laptop,
    heading:'My first semester at uOttawa',
    description:'I began my first year in Electrical Engineering and Computer Technology at the University of Ottawa.'
  },
  {
    id:'atom', date:'Oct 2026', title:'Qiskit Fall Fest', art:qiskit,
    photoAlt:'Qiskit Fall Fest 2026 participants at the University of Ottawa',
    heading:'Working with IBM Quantum',
    description:'My team explored how to reduce measurement errors on a quantum processor. We compared our simulation with results from three runs on IBM hardware.',
    action:'Explore IBM Quantum'
  },
  {
    id:'cards', date:'Nov 21, 2026', title:'Poker Bot Hackathon', art:cards,
    heading:'Fourth out of 24 teams',
    description:'Our bot had two seconds to make each move. My teammate tested it against other bots, and I revised the decision logic based on the weaknesses he found.',
    action:'Explore Poker Bot'
  },
  {
    id:'rover', date:'Winter 2027 · In progress', title:'SEEKR', art:rover,
    heading:'Designing a search robot',
    description:'Next semester, I’ll continue working with a teammate on SEEKR, a robot designed to find lost objects.',
    action:'Explore SEEKR'
  }
]

export default function Timeline({newest,select}:{newest:boolean;select:(id:Destination)=>void}) {
  const viewer = useRef<HTMLDialogElement>(null)
  const sequence = newest ? [...events].reverse() : events
  const [chosen,setChosen] = useState<Milestone['id'] | null>(null)
  const active = sequence.find(e=>e.id===chosen) ?? sequence[0]
  const destination = active.id
  const detail = <div className="moment" key={active.id} data-id={active.id}>
    {active.photoAlt ? (
      <button type="button" className="moment-photo" aria-label={`Enlarge ${active.title} photo`}
        aria-haspopup="dialog" onClick={()=>viewer.current?.showModal()}>
        <img src={active.art} alt={active.photoAlt}/>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>
        </svg>
      </button>
    ) : <div className="folio-art"><img src={active.art} alt=""/></div>}
    <div className="moment-copy">
      <h3>{active.heading}</h3>
      <p>{active.description}</p>
      {destination !== 'university' && <button onClick={()=>select(destination)}>
        {active.action}<span aria-hidden="true">→</span>
      </button>}
    </div>
  </div>
  return <div className="journey">
    <ol aria-label="Milestones">
      {sequence.map(item=><li key={item.id}>
        <button className="stop" aria-pressed={active.id===item.id} onClick={e=>{
          const row=e.currentTarget
          setChosen(item.id)
          if (window.matchMedia('(max-width: 700px)').matches)
            requestAnimationFrame(()=>row.parentElement?.scrollIntoView({block:'nearest'}))
        }}>
          <span><small>{item.date}</small><b>{item.title}</b></span>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
        </button>
        {item.id===active.id && <div className="moment-inline">{detail}</div>}
      </li>)}
    </ol>
    <div className="moment-wide" aria-live="polite">{detail}</div>
    {active.photoAlt && <dialog className="timeline-viewer" ref={viewer}
      aria-label={active.title} onKeyDown={e=>e.stopPropagation()}
      onClick={e=>{ if (e.target===e.currentTarget) e.currentTarget.close() }}>
      <img src={active.art} alt={active.photoAlt}/>
      <button type="button" aria-label="Close photo" onClick={()=>viewer.current?.close()}>×</button>
    </dialog>}
  </div>
}
