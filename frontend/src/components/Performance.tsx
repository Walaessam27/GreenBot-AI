import { Activity, ChartNoAxesCombined, CircleDot, SlidersHorizontal } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { EpochMetrics, EvaluationMetrics, TrainingRun } from '../types/perceptron'
import { Panel } from './DashboardCard'

const percent = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 })
const featureNames = ['Soil moisture', 'Air temperature', 'Hours since watering']

function EpochChart({ history, metric, bestEpoch }: { history?: EpochMetrics[]; metric: 'accuracy' | 'mse'; bestEpoch?: number }) {
  const accuracy = metric === 'accuracy'
  return (
    <Panel title={accuracy ? 'Accuracy over epochs' : 'MSE over epochs'} subtitle="Training history" icon={accuracy ? ChartNoAxesCombined : Activity}>
      {history?.length ? (
        <div className="epoch-chart" role="img" aria-label={accuracy ? 'Training accuracy by epoch' : 'Mean squared error by epoch'}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history} margin={{ top: 8, right: 12, bottom: 6, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#e7ede8" strokeDasharray="4 4" />
              <XAxis dataKey="epoch" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
              <YAxis width={48} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit={accuracy ? '%' : undefined} />
              <Tooltip labelFormatter={(epoch) => `Epoch ${epoch}`} />
              <ReferenceLine x={bestEpoch} stroke="#a46a20" strokeDasharray="4 4" label={{ value: `Best · ${bestEpoch}`, position: 'insideTopRight', fontSize: 11 }} />
              <Line type="monotone" dataKey={metric} name={accuracy ? 'Accuracy (%)' : 'MSE'} stroke="#23845a" strokeWidth={2} dot={false} activeDot={{ r: 3 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="epoch-chart empty-chart">
          <div className="empty-grid" aria-hidden="true" />
          <span><Activity size={15} aria-hidden="true" /> Epoch history unavailable</span>
          <small>Epoch</small>
        </div>
      )}
    </Panel>
  )
}

function Breakdown({ metrics }: { metrics: EvaluationMetrics }) {
  const outcomes = [
    { name: 'Correct', value: metrics.correct_predictions, color: '#268358' },
    { name: 'Incorrect', value: metrics.incorrect_predictions, color: '#e9ac60' },
  ]

  return <div className="breakdown">
    <div className="donut" aria-hidden="true">
      <PieChart width={140} height={140}>
        <Pie data={outcomes} dataKey="value" innerRadius={46} outerRadius={64} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
          {outcomes.map(({ name, color }) => <Cell key={name} fill={color} />)}
        </Pie>
      </PieChart>
      <div className="donut-label"><strong>{metrics.total_samples.toLocaleString('en-US')}</strong><small>samples</small></div>
    </div>
    <dl className="outcomes">
      {outcomes.map(({ name, value, color }) => (
        <div key={name}><dt><i style={{ backgroundColor: color }} />{name}</dt><dd>{value}</dd></div>
      ))}
      <div><dt>Total samples</dt><dd>{metrics.total_samples}</dd></div>
      <div><dt>Error rate</dt><dd>{percent.format(metrics.error_rate)}%</dd></div>
      <div><dt>SSE</dt><dd>{metrics.sse}</dd></div>
      <div><dt>MSE</dt><dd>{metrics.mse}</dd></div>
    </dl>
  </div>
}

export function Performance({ run }: { run: TrainingRun | null }) {
  const parameters = run?.parameters
  const comparison = run ? [
    { dataset: 'Training', accuracy: run.training.accuracy },
    { dataset: 'Testing', accuracy: run.testing.accuracy },
  ] : []

  return (
    <div className="two-columns">
      <EpochChart history={run?.history} bestEpoch={parameters?.best_epoch} metric="accuracy" />
      <EpochChart history={run?.history} bestEpoch={parameters?.best_epoch} metric="mse" />
      <Panel title="Prediction breakdown" subtitle="Training set outcomes" icon={CircleDot}>
        {run ? <Breakdown metrics={run.training} /> : <p>Training outcomes unavailable</p>}
      </Panel>
      <Panel title="Learned weights and bias" subtitle="Parameters at the best epoch" icon={SlidersHorizontal}>
        <dl className="weights">
          {featureNames.map((feature, index) => <div key={feature}><dt>{feature}</dt><dd>{parameters?.weights[index] ?? '—'}</dd></div>)}
          <div><dt>Bias</dt><dd>{parameters?.bias ?? '—'}</dd></div>
        </dl>
      </Panel>
      <Panel title="Training versus testing accuracy" subtitle="Final model evaluation" icon={ChartNoAxesCombined}>
        {run ? <div className="epoch-chart" role="img" aria-label={comparison.map(({ dataset, accuracy }) => `${dataset} ${accuracy}%`).join(', ')}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparison} margin={{ top: 8, right: 12, bottom: 6, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#e7ede8" strokeDasharray="4 4" />
              <XAxis dataKey="dataset" tickLine={false} axisLine={false} />
              <YAxis width={48} domain={[0, 100]} unit="%" tickLine={false} axisLine={false} />
              <Tooltip />
              <Bar dataKey="accuracy" name="Accuracy (%)" fill="#23845a" maxBarSize={64} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div> : <p>Accuracy comparison unavailable</p>}
      </Panel>
      <Panel title="Test prediction breakdown" subtitle="Held-out test set outcomes" icon={CircleDot}>
        {run ? <Breakdown metrics={run.testing} /> : <p>Testing outcomes unavailable</p>}
      </Panel>
    </div>
  )
}
