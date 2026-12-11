import { Waypoints } from 'lucide-react'
import { Panel } from '../components/DashboardCard'

export function Annealing() {
  return (
    <>
      <header className="page-intro">
        <div className="intro-content">
          <h1>Simulated Annealing</h1>
          <p>A workspace for the upcoming greenhouse optimization module.</p>
        </div>
        <div className="hero-motif" aria-hidden="true"><Waypoints /></div>
      </header>
      <Panel title="Coming soon" subtitle="Simulated Annealing is planned for a future release." icon={Waypoints} />
    </>
  )
}
