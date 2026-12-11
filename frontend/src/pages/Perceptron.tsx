import { lazy, Suspense } from 'react'
import { Activity, ChartNoAxesCombined, Database, FlaskConical, Network } from 'lucide-react'
import { MetricCard } from '../components/DashboardCard'
import { PredictionPanel, TrainingPanel } from '../components/ModelForms'
import { useModel } from '../state/useModel'

const Performance = lazy(() => import('../components/Performance').then(({ Performance }) => ({ default: Performance })))

export function Perceptron() {
  const { run, connection } = useModel()
  const training = run?.training
  const testing = run?.testing

  return (
    <>
      <header className="page-intro">
        <div className="intro-content">
          <span className="intro-label"><Network size={15} aria-hidden="true" /> Watering classifier</span>
          <h1>Perceptron dashboard</h1>
          <p>Monitor model performance and evaluate watering decisions from greenhouse sensor readings.</p>
        </div>
        <div className="hero-motif" aria-hidden="true"><Network /></div>
      </header>
      <section aria-labelledby="overview-title">
        <div className="section-heading">
          <h2 id="overview-title">Model overview</h2>
          <span className="data-badge"><i />{connection === 'offline' ? (run ? 'Last known results' : 'API offline') : run ? 'Backend model trained' : connection === 'checking' ? 'Checking model…' : 'Model awaiting training'}</span>
        </div>
        <div className="metrics-grid">
          <MetricCard label="Training Accuracy" value={training ? `${training.accuracy}%` : '—'} detail={training ? `${training.correct_predictions} of ${training.total_samples} classified correctly` : 'Training set'} icon={ChartNoAxesCombined} />
          <MetricCard label="Test Accuracy" value={testing ? `${testing.accuracy}%` : '—'} detail={testing ? `${testing.correct_predictions} of ${testing.total_samples} classified correctly` : 'Held-out evaluation'} icon={FlaskConical} />
          <MetricCard label="Mean Squared Error" value={training ? String(training.mse) : '—'} detail={training ? `Sum of squared errors: ${training.sse}` : 'Training set'} icon={Activity} />
          <MetricCard label="Training Samples" value={training?.total_samples.toLocaleString('en-US') ?? '—'} detail="Greenhouse observations" icon={Database} />
        </div>
      </section>
      <div className="two-columns workspace-panels">
        <TrainingPanel />
        <PredictionPanel />
      </div>
      <section aria-labelledby="performance-title">
        <div className="section-heading"><h2 id="performance-title">Model performance</h2></div>
        <Suspense fallback={<p className="panel" role="status">Loading charts…</p>}>
          <Performance run={run} />
        </Suspense>
      </section>
    </>
  )
}
