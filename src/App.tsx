import { Component, lazy, Suspense, type ReactNode } from 'react'
import PortfolioMenu from './PortfolioMenu'

const Workbench = lazy(() => import('./Workbench'))

// Keep the portfolio usable if WebGL is unavailable or the scene fails to load.
class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

export default function App() {
  return (
    <main className="portfolio">
      <header className="portfolio-intro">
        <h1>Toufic Haddad</h1>
        <p>Electrical Engineering and Computer Technology · University of Ottawa</p>
      </header>
      <PortfolioMenu>{controls => (
        <SceneBoundary>
          <Suspense fallback={null}>
            <Workbench {...controls} />
          </Suspense>
        </SceneBoundary>
      )}</PortfolioMenu>
    </main>
  )
}
