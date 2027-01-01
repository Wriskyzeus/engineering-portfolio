import {useState} from 'react'
import portrait from './portrait4.webp'
import court from './court.webp'
import rover from './rover.webp'
import cards from './cards.webp'
import atom from './atom.webp'
import book from './book.webp'
import {projects,type ProjectId} from './projects'
import './About.css'

const artwork = {rover, cards, atom}

const topics = {
  Overview: {
    text:'By the time we finished studying circuits and electromagnetism in IB Physics, I knew electrical engineering was the only field I wanted to pursue.',
    image:portrait, alt:'Toufic Haddad in a charcoal suit and burgundy tie'
  },
  Engineering: {
    text:'I like to reverse engineer things. I start with a finished design and work backwards until I understand what each part does. Then I ask myself, “How would I build it from scratch?”',
  },
  Basketball: {
    text:'Back home, I played for Champs’ first team and gave private basketball lessons to kids.',
    image:court, alt:'Students playing basketball on an outdoor court'
  },
  Tutoring: {text:'Tutoring makes me a better student. Sometimes I can solve a problem, but when someone asks why a particular step works, I realize I need to understand it better myself.', image:book, alt:'A notebook and pencil on the workbench'}
}
type Topic = keyof typeof topics

export default function About({back,viewProject}:{back:()=>void,viewProject:(id:ProjectId)=>void}){
  const [topic,setTopic]=useState<Topic>('Overview')
  const current = topics[topic]
  return <article className="folio-page bio">
    <header className="bio-nav"><button className="folio-return" onClick={back}>← Workbench</button><span>About me</span></header>
    <div className="bio-grid">
      <div className="bio-intro">
        <h2 id="th-title">Hi, I’m Toufic<span>.</span></h2>
        <p>I’m a first-year Electrical Engineering and Computer Technology student at the University of Ottawa.</p>
        <div className="bio-status">Seeking Summer 2027 internships</div>
      </div>
      <div className="bio-topics">
        <div className="folio-switch" role="group" aria-label="About me">
          {(Object.keys(topics) as Topic[]).map(k=>
            <button key={k} aria-pressed={k===topic} onClick={()=>setTopic(k)}>{k}</button>)}
        </div>
        <div aria-live="polite" className="bio-copy">
          <p key={topic}>{current.text}</p>
        </div>
      </div>
      <figure data-view={topic}>
        {!('image' in current) ? <div className="bio-work">
          {projects.map(p=><button key={p.id} onClick={()=>viewProject(p.id)}>
            <img alt="" src={artwork[p.id]}/><span>{p.name}</span><span aria-hidden="true">→</span>
          </button>)}
        </div> : <img key={topic} alt={current.alt} src={current.image}/>}
      </figure>
    </div>
  </article>
}
