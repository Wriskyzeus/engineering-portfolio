import { useEffect, useRef, useState } from 'react'
import './PortfolioMenu.css'

// Point resume at a PDF in public/ once the document is ready for publication.
const links: { github: string; linkedin: string; resume?: string } = {
  github: 'https://github.com/Wriskyzeus',
  linkedin: 'https://www.linkedin.com/in/toufic-haddad-201681428/',
}

const projects = [
  {
    id: 'rover', name: 'SEEKR', status: 'In development · Robotics',
    summary: 'A two-wheel robot designed to find a selected object inside a taped boundary.',
    detail: 'I’m working on the ESP32 side of the design. It handles wheel speed, encoder feedback and boundary detection. The Raspberry Pi handles the camera and search decisions. The hardware still needs bench testing.',
    repo: 'SEEKR',
  },
  {
    id: 'cards', name: 'Poker Bot', status: 'November 2026 · 4th of 24 teams',
    summary: 'UO-Monte is a Python poker agent built for the IEEE uOttawa × LARUS hackathon.',
    detail: 'Our bot had two seconds to choose each move. I built and iterated on the decision logic while my teammate tested it against other strategies. We used Monte Carlo simulation to estimate how often a hand would win.',
    repo: 'poker-bot-hackathon',
  },
  {
    id: 'atom', name: 'IBM Quantum', status: 'Qiskit Fall Fest 2026 · uOttawa',
    summary: 'Our team investigated how to reduce measurement errors on an IBM quantum processor.',
    detail: 'We simulated a 12-spin system. Across three hardware runs, exponential zero-noise extrapolation reduced the mean absolute error by a factor of 3.8 to 5.0 in this experiment.',
    repo: 'Qiskit-Fall-Fest-2026-uOttawa-UO-Qubit',
  },
] as const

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

function Menu({ select, page, expanded }: {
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
      <h2>Projects</h2>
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

function Details({ page, select }: { page: Section; select: (page: Page) => void }) {
  const project = projects.find(p => p.id === page)
  const title = page in sections ? sections[page as keyof typeof sections] : project?.name
  return <article className="th-details th-glass">
    <small>{project?.status ?? 'Toufic Haddad'}</small>
    <h2 id="th-title">{title}</h2>
    {project && <>
      <p>{project.summary}</p><p>{project.detail}</p>
      <a href={links.github + '/' + project.repo} target="_blank" rel="noopener noreferrer">View repository <Icon id="external"/></a>
    </>}
    {page === 'all' && projects.map(p =>
      <button className="th-project" key={p.id} onClick={() => select(p.id)}>
        <strong>{p.name} →</strong><span>{p.summary}</span>
      </button>)}
    {page === 'about' && <>
      <p>I study Electrical Engineering and Computer Technology at the University of Ottawa. I’m interested in embedded systems, especially how a robot senses its surroundings and decides when to stop.</p>
      <p>Outside the lab, I enjoy playing basketball and tutoring.</p>
    </>}
    {page === 'time' && <dl>
      <dt>In development</dt><dd>SEEKR · Embedded control and sensing</dd>
      <dt>November 2026</dt><dd>IEEE uOttawa × LARUS Poker Bot Hackathon · Fourth place</dd>
      <dt>Fall 2026</dt><dd>Qiskit Fall Fest · Quantum error mitigation</dd>
    </dl>}
    {page === 'medal' && <dl>
      <dt>Participation certificate</dt><dd>Qiskit Fall Fest 2026 · University of Ottawa</dd>
      <dt>CEED workshop badge</dt><dd>Onshape CAD</dd>
      <dt>Additional workshops</dt><dd>Arduino, soldering and 3D scanning</dd>
    </dl>}
    {page === 'resume' && <>
      <p>Electrical Engineering and Computer Technology · University of Ottawa</p>
      <p>My projects span ESP32 motor control, Monte Carlo simulation in Python and quantum error mitigation with Qiskit.</p>
      <a href={links.linkedin} target="_blank" rel="noopener noreferrer">Request my résumé on LinkedIn <Icon id="external"/></a>
    </>}
    {page === 'mail' && <>
      <p>Interested in working together? Send me a message on LinkedIn about an internship or an engineering project.</p>
      <a href={links.linkedin} target="_blank" rel="noopener noreferrer">Connect on LinkedIn <Icon id="external"/></a>
    </>}
    <footer>
      <button onClick={() => select(null)}>← Workbench</button>
      {project && <button onClick={() => select('all')}>All projects →</button>}
      <button onClick={() => select('menu')}>Menu</button>
    </footer>
  </article>
}

// The workbench stays interactive. Only small previews start with the menu folded.
const compactLayout = window.matchMedia('(max-width: 959px), (max-height: 479px)')

export default function PortfolioMenu() {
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

  function select(next: Page) {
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
    if (!open && !page) return
    function outside(event: PointerEvent) {
      if (dock.current?.contains(event.target as Node)) return
      setPage(null)
      if (compact) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (page) select('menu')
      else collapse()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [compact, open, page])

  return <div ref={dock} className={compact ? 'th-dock th-compact' : 'th-dock'}>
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
      <Menu select={select} page={page} expanded={showMenu}/>
    </div>
    {page && <section key={page} ref={details} tabIndex={-1} className="th-popup" aria-labelledby="th-title">
      <button className="th-close" aria-label="Close" onClick={() => select('menu')}><Icon id="close"/></button>
      <Details page={page} select={select}/>
    </section>}
  </div>
}
