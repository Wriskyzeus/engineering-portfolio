import { useState, type KeyboardEvent } from 'react'
import rover from './rover.webp'
import './Seekr.css'

const tabs = ['Overview', 'System design', 'Test plan']
const checks = [
  ['One motor and encoder', 'Check motor direction and encoder counts at different speeds.'],
  ['Two-wheel control', 'Compare each wheel’s requested and measured speed.'],
  ['Stopping and recovery', 'Measure stopping distance at the tape and test what happens when commands stop arriving.'],
  ['Full search trials', 'Change the target and its position across repeated runs.'],
]

function Signals({down, up}: {down: string; up: string}) {
  return <div className="seekr-signals">
    <span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M8 2V14M3 9L8 14L13 9"/></svg>{down}</span>
    <span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M8 14V2M3 7L8 2L13 7"/></svg>{up}</span>
  </div>
}

type Props = { repository: string; back: () => void; all: () => void }

export default function Seekr({repository, back, all}: Props) {
  const [active, setActive] = useState(0)
  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = tabs.length - 1
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index + last) % tabs.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? last : null
    if (next === null) return
    event.preventDefault()
    setActive(next)
    event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
  }
  return <article className="folio-page seekr">
    <button className="folio-return" onClick={back}>← Workbench</button>
    <header>
      <h2 id="th-title">SEEKR</h2>
      <span className="folio-date">Robotics · V1 design phase</span>
    </header>
    <div role="tablist" aria-label="SEEKR project">
      {tabs.map((label, i) => <button key={label} id={'seekr-tab-'+i} role="tab"
        aria-selected={active === i} aria-controls={'seekr-panel-'+i} tabIndex={active === i ? 0 : -1}
        onClick={() => setActive(i)} onKeyDown={event => handleKey(event,i)}>{label}</button>)}
    </div>

    <section role="tabpanel" id="seekr-panel-0" aria-labelledby="seekr-tab-0" tabIndex={0} hidden={active !== 0}>
      <div>
        <h3>Autonomous object search</h3>
        <p>Choose one of four objects in a web app. The goal is for SEEKR to search a taped area, confirm the object on camera, stop and report the find.</p>
        <h4>Hardware &amp; embedded systems</h4>
        <p>On our team, I focus on the chassis, power system and ESP32 motor controls. I’m also interested in how machine learning can help SEEKR tell similar objects apart.</p>
        <h4>Why two controllers?</h4>
        <p>The Raspberry Pi 5 will handle vision and search decisions. If it stalls, the ESP32 still needs to be able to stop the wheels on its own.</p>
      </div>
      <figure className="seekr-art">
        <img src={rover} alt="Two-wheel rover concept with a front-facing camera" />
        <figcaption>Concept render · Physical build hasn’t started</figcaption>
      </figure>
    </section>

    <section role="tabpanel" id="seekr-panel-1" aria-labelledby="seekr-tab-1" tabIndex={0} hidden={active !== 1}>
      <div>
        <h3>Who gets the final say on motion?</h3>
        <p>The Pi will request a movement. The ESP32 will check the request, read the boundary sensors and decide whether the motors can run.</p>
        <h4>What if the Pi stops responding?</h4>
        <p>Each motion request will expire. Without a fresh, valid command, the ESP32 should stop both motors. Reconnecting alone shouldn’t restart the rover.</p>
        <details>
          <summary>How will the wheels hold their speed?</summary>
          <p>Each wheel will have an encoder. The ESP32 will compare measured speed with the requested speed and adjust the motor drive independently for each wheel.</p>
        </details>
      </div>
      <figure className="seekr-plan" aria-label="Planned controller architecture">
        <div><b>Raspberry Pi 5</b><small>Camera · Target verification · Search</small></div>
        <Signals down="Motion requests" up="Speed & faults"/>
        <div className="seekr-focus"><b>ESP32 · My focus</b><small>Wheel control · Boundary checks · Stop logic</small></div>
        <Signals down="Motor drive" up="Sensor readings"/>
        <div><b>Drive &amp; sensing</b><small>Two motors · Encoders · Floor sensors</small></div>
      </figure>
    </section>

    <section role="tabpanel" id="seekr-panel-2" aria-labelledby="seekr-tab-2" tabIndex={0} hidden={active !== 2}>
      <div>
        <h3>How we’ll know it works</h3>
        <p>We’ve documented the V1 requirements, controller responsibilities and test sequence. Hardware testing hasn’t started.</p>
        <h4>What counts as a successful search?</h4>
        <p>The rover must confirm the selected object, stop inside the boundary and report the correct find. If the camera sees a different object, the search should continue.</p>
        <p>We’ll track search time, correct finds, false reports and boundary violations.</p>
      </div>
      <ol>{checks.map(([title, note], i) => <li key={title}>
        <span aria-hidden="true">0{i+1}</span><div><b>{title}</b><p>{note}</p></div>
      </li>)}</ol>
    </section>
    <footer>
      <div><b>Next milestone</b> Bench-test one motor and encoder with the ESP32.</div>
      <div>
        <a href={repository} target="_blank" rel="noopener noreferrer">GitHub
          <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 13L13 3M4 3H13V12"/></svg>
        </a>
        <button onClick={all}>All projects →</button>
      </div>
    </footer>
  </article>
}
