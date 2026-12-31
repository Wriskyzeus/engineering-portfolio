import { type ReactNode, useEffect, useRef, useState } from 'react'
import './PortfolioMenu.css'
import './Sections.css'
import rover from './rover.webp'
import cards from './cards.webp'
import atom from './atom.webp'
import book from './book.webp'
import laptop from './laptop.webp'


import { links, projects, neighbour, type Controls, type ProjectId } from './projects'

const sections = {
  about: 'About me', time: 'Timeline', medal: 'Certifications', all: 'All projects',
  resume: 'Résumé', mail: 'Contact',
}
type Project = typeof projects[number]
type Section = keyof typeof sections | Project['id']
type Page = Section | 'menu' | null

// Small local line icons keep this patch independent of icon packages.
const paths = {
  about: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0',
  time: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18',
  medal: 'M18 9a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM7 13l-3 7 4-1 2 3 2-7 2 7 2-3 4 1-3-7',
  rover: 'M5 12V7h14v5M5 15h14M7 7V4h5v3M2 12h4v8H2zM18 12h4v8h-4zM6 18h12M9 11h1m4 0h1',
  cards: 'M8 5l-6 2 5 15 4-1M9 3l12 2-3 16-12-2zM13 9l-2 3 2 2 2-3z',
  github: 'M9 21v-4c-4 1-4-2-6-2m12 6v-4q0-1.5-1-2c4-.5 6-2 6-6 0-1-.3-2-1.5-3 .5-1 .5-2.5 0-3.5-1 0-2.6.6-3.5 1.4a14 14 0 0 0-6 0Q7 2.5 5.5 2.5q-.7 2 0 3.5A5 5 0 0 0 4 9q0 5.5 6 6-1 1-1 2',
  linkedin: 'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1ZM7 10v7m0-10v.3M11 17v-7m0 3q0-3 3-3t3 3v4',
  mail: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm-1 2 9 6 9-6',
  resume: 'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h6',
  external: 'M5 19 19 5M6 5h13v13',
  download: 'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',
  collapse: 'M5 15l7-7 7 7',
  close: 'M6 6l12 12M6 18 18 6',
}
function Icon({ id }: { id: keyof typeof paths | 'atom' }) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {id === 'atom' ? <>
      {[0,60,120].map(a => <ellipse key={a} cx="12" cy="12" rx="11" ry="4" transform={`rotate(${a} 12 12)`} />)}
      <circle cx="12" cy="12" r="1" />
    </> : <path d={paths[id]} />}
  </svg>
}

function Menu({ select, page, expanded, ready }: {
  ready: boolean
  select: (page: Page) => void
  page: Page
  expanded: boolean
}) {
  return <nav id="th-navigation" className="th-menu" aria-label="Portfolio" inert={!expanded}
    onPointerMove={event => {
      if (event.pointerType === 'touch') return
      const row = (event.target as Element).closest<HTMLElement>('.th-row')
      const panel = row?.parentElement
      if (!panel || !row) return
      // Move the existing highlight without re-rendering the menu on every frame.
      const x = event.clientX - panel.getBoundingClientRect().left - row.offsetLeft
      const y = row.offsetTop + 'px'
      panel.style.setProperty('--light', x + 'px')
      if (panel.style.getPropertyValue('--highlight') !== y) panel.style.setProperty('--highlight', y)
    }}>
    <div className="th-glass">
      <span className="th-pointer" aria-hidden="true"/>
      <div className="th-mark" aria-label="Toufic Haddad">T<span>H</span></div>
      <button className="th-row th-home" aria-current={!page ? 'page' : undefined} onClick={() => select(null)}>
        <span aria-hidden="true" />Workbench
      </button>
      {(['about','time','medal'] as const).map(id =>
        <button className="th-row" key={id} aria-current={page === id} onClick={() => select(id)}><Icon id={id}/>{sections[id]}</button>)}
    </div>
    <div className="th-glass">
      <span className="th-pointer" aria-hidden="true"/>
      <h2><button className="th-browse" onClick={() => select(ready ? 'rover' : 'all')}>Projects</button></h2>
      {projects.map(p => <button key={p.id} className="th-row" aria-current={page === p.id} onClick={() => select(p.id)}>
        <Icon id={p.id}/>{p.name}
      </button>)}
      <button className="th-row th-all" aria-current={page === 'all'} onClick={() => select('all')}>All projects <span aria-hidden="true">→</span></button>
    </div>
    <div className="th-glass">
      <span className="th-pointer" aria-hidden="true"/>
      {links.resume
        ? <a className="th-row th-cv" href={links.resume} download><Icon id="download"/>Résumé</a>
        : <button className="th-row th-cv" aria-current={page === 'resume'} onClick={() => select('resume')}><Icon id="resume"/>Résumé</button>}
      {(['github','linkedin'] as const).map(id =>
        <a key={id} className="th-row" href={links[id]} target="_blank" rel="noopener noreferrer">
          <Icon id={id}/>{id === 'github' ? 'GitHub' : 'LinkedIn'}<span aria-hidden="true"><Icon id="external"/></span>
        </a>)}
      <button className="th-row" aria-current={page === 'mail'} onClick={() => select('mail')}><Icon id="mail"/>Contact</button>
    </div>
  </nav>
}

const guide = {
  atom: { date:'Fall 2026', topic:'Quantum computing', art:atom, tools:['Qiskit','Python'], event:'Qiskit Fall Fest', note:'Investigated ways to reduce measurement errors on an IBM quantum processor.' },
  cards: { date:'Nov 21, 2026', topic:'Game strategy', art:cards, tools:['Python','Monte Carlo'], event:'Poker Bot Hackathon', note:'Placed fourth out of 24 teams at the IEEE uOttawa × LARUS hackathon.' },
  rover: { date:'Ongoing', topic:'Robotics', art:rover, tools:['ESP32','Raspberry Pi'], event:'SEEKR', note:'Developing motor control, encoder feedback and boundary sensing for a search robot.' },
}
// Keep the carousel independent from the chronological order of the index.
const ordered = (['atom','cards','rover'] as const).map(id=>projects.find(p=>p.id===id)!)
const topics = {
  Engineering: 'I’m interested in embedded systems, especially how a robot senses its surroundings and decides when to stop.',
  Basketball: 'Outside the lab, I spend time on the basketball court.',
  Tutoring: 'I also enjoy tutoring and helping other students work through problems.',
}
function Details({ page, select }: { page: Section; select: (page: Page) => void }) {
  const [newest,setNewest]=useState(false)
  const [interest,setInterest]=useState<keyof typeof topics>('Engineering')
  const project = projects.find(p=>p.id===page)
  const title = page in sections ? sections[page as keyof typeof sections] : project?.name
  const entries = newest ? [...ordered].reverse() : ordered
  const sortable=page==='all'||page==='time'
  const separate=page==='about'||page==='mail'
  return <article className="folio-page">
    <header className="folio-head">
      <button className="folio-return" onClick={()=>select(null)}>← Workbench</button>
      <div>
        <h2 id="th-title">{title}</h2>
        {sortable && <button className="folio-sort" onClick={()=>setNewest(!newest)}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 17V3m-4 4 4-4 4 4m5-4v14m-4-4 4 4 4-4"/></svg>
          {newest?'Newest first':'Oldest first'}
        </button>}
      </div>
    </header>
    {page==='all' && <div className="folio-list">
      {entries.map(p=>{
        const d=guide[p.id]
        return <button key={p.id} className="folio-tile" data-id={p.id} onClick={()=>select(p.id)}>
          <span className="folio-art"><img src={d.art} alt=""/></span>
          <span className="folio-body">
            <span className="folio-date">{d.date}</span>
            <strong>{p.name}</strong>
            <span className="folio-text">{p.summary}</span>
            <span className="folio-tags">{d.tools.map(t=><span key={t}>{t}</span>)}</span>
            <span className="folio-more">Explore project <span>→</span></span>
          </span>
        </button>
      })}
    </div>}
    {page==='time' && <ol className="folio-track">
      {entries.map(({id})=>{
        const d=guide[id]
        return <li key={id}>
          <span className="folio-date">{d.date}</span>
          <button onClick={()=>select(id)}>
            <img src={d.art} alt=""/>
            <span><strong>{d.event}</strong><span className="folio-text">{d.note}</span></span>
            <span aria-hidden="true">→</span>
          </button>
        </li>
      })}
    </ol>}
    {page==='medal' && <>
      <div className="folio-awards">
        {(['Qiskit Fall Fest 2026','Onshape CAD'] as const).map((name,i)=>
          <section key={name}>
            <span className="folio-seal"><Icon id={i?'medal':'atom'}/></span>
            <div><small className="folio-date">{i?'Workshop badge':'Participation certificate'}</small>
            <strong>{name}</strong><span className="folio-text">{i?'CEED · University of Ottawa':'University of Ottawa'}</span></div>
          </section>)}
      </div>
      <h3>Workshops</h3>
      <div className="folio-skills">{['Arduino','Soldering','3D scanning'].map(t=><span key={t}>{t}</span>)}</div>
    </>}
    {separate && <div className="folio-profile">
      <div>
        {page==='about'?<>
          <strong>Hi, I’m Toufic.</strong>
          <p>I study Electrical Engineering and Computer Technology at the University of Ottawa.</p>
          <div className="folio-switch">{(Object.keys(topics) as (keyof typeof topics)[]).map(k=>
            <button key={k} aria-pressed={k===interest} onClick={()=>setInterest(k)}>{k}</button>)}</div>
          <p aria-live="polite">{topics[interest]}</p>
        </>:<>
          <strong>Let’s connect.</strong>
          <p>Have an internship or an engineering project in mind? Send me a message on LinkedIn.</p>
          <div className="folio-links">
            <a href={links.linkedin} target="_blank" rel="noopener noreferrer"><Icon id="linkedin"/>LinkedIn<Icon id="external"/></a>
            <a href={links.github} target="_blank" rel="noopener noreferrer"><Icon id="github"/>GitHub<Icon id="external"/></a>
          </div>
        </>}
      </div>
      <figure>
        {page==='about' && interest==='Basketball'?
          <svg viewBox="0 0 120 120" aria-hidden="true" className="folio-ball">
            <defs><radialGradient id="orange" cx=".28" cy=".24" r=".77"><stop stopColor="#ffb86a"/><stop offset=".64" stopColor="#c86625"/><stop offset="1" stopColor="#733816"/></radialGradient></defs>
            <circle cx="60" cy="60" r="54" fill="url(#orange)"/>
            <path d="M6 60H114M60 6V114M22 22Q73 60 22 98M98 22Q47 60 98 98" stroke="#332114" fill="none" strokeWidth="3" transform="rotate(30 60 60)"/>
          </svg>
        :<img src={page==='mail'?laptop:interest==='Tutoring'?book:rover} alt=""/>}
      </figure>
    </div>}
    {project && <div className="folio-profile">
      <div>
        <span className="folio-date">{project.status}</span>
        <p>{project.summary}</p><p>{project.detail}</p>
        <div className="folio-links">
          <a href={links.github+'/'+project.repo} target="_blank" rel="noopener noreferrer"><Icon id="github"/>Repository<Icon id="external"/></a>
          <button onClick={()=>select('all')}>All projects →</button>
        </div>
      </div>
      <figure><img src={guide[project.id].art} alt=""/></figure>
    </div>}
    {page==='resume' && <div className="folio-profile">
      <div><strong>Toufic Haddad</strong><p>Electrical Engineering and Computer Technology · University of Ottawa</p>
        <div className="folio-links"><a href={links.linkedin} target="_blank" rel="noopener noreferrer">Request my résumé on LinkedIn <Icon id="external"/></a></div>
      </div><figure><img alt="" src={book}/></figure>
    </div>}
  </article>
}

// The workbench stays interactive. Only small previews start with the menu folded.
const compactLayout = window.matchMedia('(max-width: 959px), (max-height: 479px)')

export default function PortfolioMenu({ children }: { children: (controls: Controls) => ReactNode }) {
  const [ready, setReady] = useState(false)
  const [current, setCurrent] = useState<ProjectId | null>(null)
  const active = ready ? current : null
  const [compact, setCompact] = useState(compactLayout.matches)
  const [open, setOpen] = useState(!compactLayout.matches)
  const [page, setPage] = useState<Section | null>(null)
  const dock = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const lastRow = useRef<HTMLElement | null>(null)
  const details = useRef<HTMLElement>(null)
  const showMenu = open && !(compact && page)

  useEffect(() => {
    function resize() {
      setCompact(compactLayout.matches)
      setOpen(!compactLayout.matches)
    }
    compactLayout.addEventListener('change', resize)
    return () => compactLayout.removeEventListener('change', resize)
  }, [])

  function collapse() {
    setPage(null)
    setOpen(false)
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }

  function choose(next: ProjectId | null) {
    setCurrent(next)
    setPage(null)
    if (compact) setOpen(false)
  }

  function select(next: Page) {
    if (next === null) setCurrent(null)
    // Keep the existing text details usable while the 3D scene loads.
    const project = projects.find(p => p.id === next)
    if (project && ready) {
      choose(project.id)
      return
    }
    if (!next && compact) return collapse()
    if (!next || next === 'menu') {
      setPage(null)
      setOpen(true)
      requestAnimationFrame(() => {
        const row = lastRow.current ?? dock.current?.querySelector<HTMLElement>('.th-home')
        row?.focus({ preventScroll: !page })
      })
      return
    }
    setPage(next)
  }

  useEffect(() => {
    if (page) details.current?.focus({ preventScroll: true })
  }, [page])

  useEffect(() => {
    if (!open && !page && !active) return
    function outside(event: PointerEvent) {
      if (dock.current?.contains(event.target as Node)) return
      setPage(null)
      if (compact) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey) return
      if (active && !page && !(compact && open) && ['ArrowLeft','ArrowRight'].includes(event.key)) {
        event.preventDefault()
        choose(neighbour(active, event.key === 'ArrowLeft' ? -1 : 1))
      }
      if (event.key !== 'Escape') return
      if (page) closeDetails()
      else if (compact && open) collapse()
      else if (active) choose(null)
      else collapse()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [compact, open, page, active])

  function closeDetails() {
    if (!active && !compact) return select('menu')
    setPage(null)
    if (compact) setOpen(false)
    requestAnimationFrame(() => {
      const view = document.querySelector<HTMLButtonElement>('.display-view')
      ;(view ?? trigger.current)?.focus({ preventScroll: true })
    })
  }

  return <>
    {children({current: active, blocked: !!page || (compact && open), ready: setReady, choose, details: setPage})}
    <div ref={dock} className={compact ? 'th-dock th-compact' : 'th-dock'}>
    <div className="th-stack" data-folded={!showMenu} inert={compact && !!page}
      onClickCapture={event => {
        const row = (event.target as Element).closest<HTMLElement>('.th-row')
        if (row) lastRow.current = row
      }}>
      <button ref={trigger} className="th-toggle" aria-expanded={showMenu}
        aria-label={showMenu ? 'Collapse menu' : 'Menu'} aria-controls="th-navigation"
        onClick={() => showMenu ? collapse() : select('menu')}>
        <span aria-hidden="true">Menu</span>
        <Icon id="collapse"/>
      </button>
      <Menu ready={ready} select={select} page={page ?? active} expanded={showMenu}/>
    </div>
    {page && <section key={page} ref={details} tabIndex={-1} className="th-popup folio" data-page={page} aria-labelledby="th-title">
      <button className="th-close" aria-label="Close" onClick={closeDetails}><Icon id="close"/></button>
      <Details page={page} select={select}/>
    </section>}
  </div>
  </>
}
