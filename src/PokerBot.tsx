import { useState, type KeyboardEvent } from 'react'
import cards from './cards.webp'
import './PokerBot.css'

const tabs = ['Overview', 'Decision demo', 'Testing']
const suits = {
  spades: 'M12 1C9 6 2 9 2 14C2 19 8 21 11 16L8 23H16L13 16C16 21 22 19 22 14C22 9 15 6 12 1Z',
  clubs: 'M10 10A5 5 0 1 1 14 10A5 5 0 1 1 13 16L16 23H8L11 16A5 5 0 1 1 10 10Z',
  diamonds: 'M12 1L21 12L12 23L3 12Z',
}

function Card({rank, suit}: {rank: string; suit: keyof typeof suits}) {
  return <span className={'pb-card '+suit} role="img" aria-label={rank+' of '+suit}>
    {rank}<svg viewBox="0 0 24 24" aria-hidden="true"><path d={suits[suit]}/></svg>
  </span>
}

// Two fixed cases from RiverDefenseTests in tests/test_uo_monte_bot.py.
const histories = [
  {label:'Rarely bets', bets:1, action:'Fold', reason:'A bet from this opponent carries more weight. With four spades on the board and none in its hand, the bot gives up its pair of kings.'},
  {label:'Often bets', bets:10, action:'Call', reason:'Frequent bets suggest a wider range of possible hands. The bot is willing to match the bet with the same pair of kings.'},
]

function DecisionDemo() {
  const [choice, setChoice] = useState(0)
  const sample = histories[choice]
  return <>
    <div>
      <h3>Same cards, different decision</h3>
      <p>On the final betting round (the river), UO-Monte faces a bet of 650 chips. Switch the opponent’s history to see how the bot responds.</p>
      <div className="pb-toggle" role="group" aria-label="Opponent’s betting history">
        {histories.map((item, i) => <button key={item.label} aria-pressed={choice===i}
          onClick={()=>setChoice(i)}>{item.label}</button>)}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h4>Opponent bet on {sample.bets} of 12 previous rivers</h4>
        <p><strong>{sample.action}.</strong> {sample.reason}</p>
      </div>
    </div>
    <figure className="pb-table">
      <small>Community cards</small>
      <div className="pb-cards">
        <Card rank="3" suit="spades"/><Card rank="Q" suit="diamonds"/><Card rank="K" suit="spades"/>
        <Card rank="10" suit="spades"/><Card rank="7" suit="spades"/>
      </div>
      <div className="pb-hand">
        <div><small>Bot’s hand</small><div className="pb-cards"><Card rank="K" suit="clubs"/><Card rank="5" suit="diamonds"/></div></div>
        <div><small>Decision</small><b>{sample.action}</b></div>
      </div>
      <figcaption>Two fixed examples from the bot’s unit tests</figcaption>
    </figure>
  </>
}

function Testing() {
  return <>
    <div>
      <h3>Why we kept V3.4</h3>
      <p>Our more aggressive version won two extra practice matches during development. On a separate set of 108 matches, it won three fewer.</p>
      <h4>How we compared versions</h4>
      <p>We replayed the same deals with seats swapped to reduce the influence of luck. We judged each version by full matches won.</p>
      <p>The new strategy didn’t improve results consistently enough to replace V3.4.</p>
    </div>
    <figure className="pb-results">
      <table>
        <caption>Practice matches won</caption>
        <thead><tr><th scope="col">Version</th><th scope="col">Development</th><th scope="col">Held out</th></tr></thead>
        <tbody>
          <tr><th scope="row">V3.4</th><td>43 / 72</td><td><strong>63 / 108</strong></td></tr>
          <tr><th scope="row">V6-Protection</th><td><strong>45 / 72</strong></td><td>60 / 108</td></tr>
        </tbody>
      </table>
      <figcaption>Both sets used simulated opponents.</figcaption>
      <p><strong>37 unit tests passed</strong><span>Official validator passed</span></p>
    </figure>
  </>
}

type Props = {repository: string; back: () => void; all: () => void}

export default function PokerBot({repository, back, all}: Props) {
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
  return <article className="folio-page poker">
    <button className="folio-return" onClick={back}>← Workbench</button>
    <header><h2 id="th-title">Poker Bot</h2><span className="folio-date">IEEE uOttawa × LARUS · Nov 21, 2026</span></header>
    <div role="tablist" aria-label="Poker Bot project">
      {tabs.map((label,i)=><button key={label} id={'pb-tab-'+i} role="tab" aria-selected={active===i}
        aria-controls={'pb-panel-'+i} tabIndex={active===i?0:-1}
        onKeyDown={event=>move(event,i)} onClick={()=>setActive(i)}>{label}</button>)}
    </div>
    <section role="tabpanel" id="pb-panel-0" aria-labelledby="pb-tab-0" tabIndex={0} hidden={active!==0}>
      <div>
        <h3>UO-Monte</h3>
        <p>Our two-person team built a Python bot to play one-on-one Texas Hold’em. It had two seconds to choose each move without seeing its opponent’s cards.</p>
        <h4>My focus on the team</h4>
        <p>I built the decision logic with help from Codex and revised it as we found weaknesses in practice matches.</p>
        <h4>How it makes a move</h4>
        <p>After the first three shared cards appear, the bot simulates 320 possible outcomes. It weighs its chances against the cost of staying in the hand.</p>
      </div>
      <figure className="pb-art">
        <img src={cards} alt="Two aces leaning against stacks of poker chips"/>
        <figcaption><b>4th of 24 teams</b><span>Largest comeback</span></figcaption>
      </figure>
    </section>
    <section role="tabpanel" id="pb-panel-1" aria-labelledby="pb-tab-1" tabIndex={0} hidden={active!==1}><DecisionDemo/></section>
    <section role="tabpanel" id="pb-panel-2" aria-labelledby="pb-tab-2" tabIndex={0} hidden={active!==2}><Testing/></section>
    <footer>
      <span>Python · eval7 · Monte Carlo simulation · Docker</span>
      <div><a href={repository} target="_blank" rel="noopener noreferrer">GitHub
        <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 13L13 3M4 3H13V12"/></svg>
      </a><button onClick={all}>All projects →</button></div>
    </footer>
  </article>
}
