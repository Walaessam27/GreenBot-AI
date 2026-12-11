import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Bot, Check, ClipboardList, Clock3, Droplet, FlaskConical, House, Leaf, MapPin, Pause, Play, RotateCcw, Route, Sprout, Square, Target } from 'lucide-react'
import { sensorFields } from '../components/sensorFields'
import { demoBeds, demoMission } from '../greenhouse/demo'
import { routeDistance, routeTime, Simulation, type Bed, type Phase, type Speed } from '../greenhouse/simulation'
import { createRouteInput, type RoutePlanningInput } from '../greenhouse/routing'
import { perceptronApi, requestError, sensorRequest } from '../services/perceptronApi'
import { useModel } from '../state/useModel'
import type { PlantBedPrediction, TrainingRun } from '../types/perceptron'
import './Greenhouse.css'

const Viewport = lazy(() => import('../greenhouse/Viewport'))
const plannedRoute = [demoMission.dock, ...demoMission.waypoints, demoMission.dock]
const demoWaterCount = demoBeds.filter(({ id }) => demoMission.predictions[id].label === 1).length
const speeds = [0.5, 1, 2, 4] as const
const phaseLabels: Record<Phase, string> = {
  IDLE: 'Docked', MOVING: 'Moving', WATERING: 'Watering', PAUSED: 'Paused', RETURNING: 'Returning', COMPLETED: 'Completed',
}

function duration(time: number) {
  const seconds = Math.round(time)
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`
}

function timestamp(time: number) {
  const seconds = Math.floor(time)
  return [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':')
}

function Section({ title, icon: Icon, children, detail, className = '' }: {
  title: string; icon: typeof Leaf; children: ReactNode; detail?: ReactNode; className?: string
}) {
  return <section className={`twin-panel ${className}`}>
    <header><Icon size={20} aria-hidden="true" /><h2>{title}</h2>{detail}</header>
    {children}
  </section>
}

function BedDetails({ bed, status, save, choose, prediction, locked }: {
  prediction?: PlantBedPrediction; locked: boolean;
  bed: Bed; status: string; save: (id: string, readings: Bed['readings']) => void; choose: (id: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const shouldWater = prediction?.decision === 'Water'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = sensorFields.map(({ name, min, max }) => {
      const raw = form.get(name)
      const value = raw === null || raw === '' ? NaN : Number(raw)
      return Number.isFinite(value) && value >= min && value <= max ? value : NaN
    })
    if (values.some(Number.isNaN)) return
    const [soilMoisture, airTemperature, hoursSinceWatering] = values
    save(bed.id, { soilMoisture, airTemperature, hoursSinceWatering })
    setEditing(false)
  }

  return <Section title="Selected Plant Bed" icon={Sprout}>
    <div className="twin-bed-select">
      <label htmlFor="greenhouse-bed">Plant bed</label>
      <select id="greenhouse-bed" value={bed.id} onChange={(event) => choose(event.target.value)}>
        {demoBeds.map(({ id, crop }) => <option key={id} value={id}>{id} · {crop}</option>)}
      </select>
    </div>
    {editing ? <form className="twin-edit" onSubmit={submit}>
      {sensorFields.map(({ name, label, unit, min, max }) => <label key={name}>{label} ({unit})
        <input name={name} type="number" min={min} max={max} step="any" required defaultValue={bed.readings[name]} />
      </label>)}
      <p>Analyze plant beds after saving new readings.</p>
      <div><button type="submit" className="twin-button twin-primary" disabled={locked}>Save readings</button><button type="button" className="twin-button" onClick={() => setEditing(false)}>Cancel</button></div>
    </form> : <dl className="twin-readings">
      {sensorFields.map(({ name, label, unit, icon: Icon }) => <div key={name}><dt><Icon size={14} />{label}</dt><dd>{bed.readings[name]} {unit}</dd></div>)}
    </dl>}
    <dl className="twin-bed-status">
      <div className={shouldWater ? 'twin-water-decision' : ''}><dt><Droplet size={14} />Prediction</dt><dd>{prediction ? `${prediction.decision} (${prediction.prediction})` : 'Awaiting analysis'}</dd></div>
      {prediction && <div><dt>Weighted sum</dt><dd>{prediction.weighted_sum}</dd></div>}
      <div><dt><Check size={14} />Watering status</dt><dd>{status}</dd></div>
    </dl>
    {!editing && <button className="twin-button twin-edit-button" disabled={locked} onClick={() => setEditing(true)}>Edit readings</button>}
  </Section>
}

export function Greenhouse() {
  const { run, training, connection, reportError } = useModel()
  const [analysis, setAnalysis] = useState<{ run: TrainingRun; input: RoutePlanningInput } | null>(null)
  const [missionAnalysis, setMissionAnalysis] = useState<RoutePlanningInput | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState('')
  const currentAnalysis = analysis?.run === run ? analysis?.input : undefined
  const [simulation, setSimulation] = useState(() => new Simulation({ ...demoMission, beds: demoBeds }))
  const [beds, setBeds] = useState(demoBeds)
  const [selected, setSelected] = useState('Bed 4')
  const [speed, setSpeed] = useState<Speed>(1)
  const [showRoute, setShowRoute] = useState(true)
  const [, refresh] = useState(0)
  const publish = useCallback(() => refresh((revision) => revision + 1), [])
  const choose = useCallback((id: string) => setSelected(id), [])
  const route = showRoute ? plannedRoute : null
  const phase = simulation.phase
  const missionActive = phase !== 'IDLE' && phase !== 'COMPLETED'
  const visibleAnalysis = missionActive ? missionAnalysis : currentAnalysis
  const predictions = useMemo(() => visibleAnalysis && new Map(
    visibleAnalysis.beds.map(({ id, prediction }) => [id, prediction]),
  ), [visibleAnalysis])
  const canAnalyze = Boolean(run) && connection === 'online' && !training && !missionActive && !analyzing

  async function analyze() {
    if (!run || !canAnalyze) return
    setAnalyzing(true)
    setAnalysisError('')
    try {
      const batch = await perceptronApi.predictBatch(beds.map(({ id, readings }) => ({ bed_id: id, ...sensorRequest(readings) })))
      const input = createRouteInput(beds, batch, demoMission.dock)
      setAnalysis({ run, input })
    } catch (error) {
      reportError(error, run)
      setAnalysisError(requestError(error, 'Could not analyze the plant beds. Please try again.'))
    } finally {
      setAnalyzing(false)
    }
  }

  useEffect(() => {
    let frame = 0
    let previous = performance.now()
    let lastUpdate = previous
    function animate(now: number) {
      const before = simulation.phase
      simulation.tick((now - previous) / 1000)
      if (before !== simulation.phase || (now - lastUpdate >= 160 && before !== 'IDLE' && before !== 'COMPLETED' && before !== 'PAUSED')) {
        publish()
        lastUpdate = now
      }
      previous = now
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [simulation, publish])

  function command(action: 'start' | 'pause' | 'resume' | 'stop' | 'reset') {
    if (action === 'reset' || action === 'start') {
      const input = action === 'start' ? currentAnalysis : undefined
      const predictions = input ? Object.fromEntries(input.beds.map(({ id, prediction }) =>
        [id, { label: prediction.prediction }])) : demoMission.predictions
      const next = new Simulation({ ...demoMission, beds, predictions })
      next.setSpeed(speed)
      if (action === 'start') next.start()
      setMissionAnalysis(input ?? null)
      setSimulation(next)
      return
    }
    simulation[action]()
    publish()
  }

  function changeSpeed(value: Speed) {
    simulation.setSpeed(value)
    setSpeed(value)
  }

  const bed = beds.find(({ id }) => id === selected)!
  const waterCount = visibleAnalysis?.wateringBedIds.length ?? demoWaterCount
  const completedAnalysis = phase === 'COMPLETED' ? missionAnalysis : null
  const sameMission = phase !== 'COMPLETED' || completedAnalysis === (currentAnalysis ?? null)
  const watered = sameMission ? simulation.watered.size : 0
  const progress = waterCount ? Math.round(watered / waterCount * 100) : 0
  const needsWater = predictions ? predictions.get(bed.id)?.prediction === 1 : demoMission.predictions[bed.id].label === 1
  const bedStatus = sameMission && simulation.watered.has(bed.id) ? 'Watered'
    : simulation.spraying && simulation.target?.id === bed.id ? (phase === 'PAUSED' ? 'Paused' : 'Watering')
      : needsWater ? 'Pending' : 'Skipped'
  const running = phase === 'MOVING' || phase === 'WATERING' || phase === 'RETURNING'
  const mainAction = phase === 'PAUSED' ? 'resume' : running ? 'pause' : 'start'
  const ActionIcon = running ? Pause : Play
  const summary = [
    { label: 'Plant Beds', value: beds.length, icon: Sprout, color: 'green' },
    { label: 'Need Water', value: waterCount, icon: Droplet, color: 'blue' },
    { label: 'Watered', value: watered, icon: Check, color: 'green' },
    { label: 'Remaining', value: waterCount - watered, icon: Clock3, color: 'amber' },
  ]

  return <div className="greenhouse-page">
    <header className="twin-heading">
      <div><h1><Sprout aria-hidden="true" /> GreenBot AI</h1><p>Intelligent Greenhouse Watering Robot</p></div>
      <span className="twin-demo"><FlaskConical size={15} /> Demo Mode <span>({visibleAnalysis ? 'API predictions' : 'Demo data'})</span></span>
    </header>
    <div className="twin-metrics">
      {summary.map(({ label, value, icon: Icon, color }) => <div className="twin-metric twin-panel" key={label}>
        <span className={`twin-metric-icon ${color}`}><Icon size={22} /></span><div><h2>{label}</h2><strong>{value}</strong></div>
      </div>)}
    </div>
    <div className="twin-workspace">
      <Section title="Greenhouse Digital Twin" icon={House} className="twin-main-panel">
        <p className="twin-description">Interactive 3D simulation of the greenhouse watering mission</p>
        <Suspense fallback={<div className="twin-viewport"><div className="scene-message" role="status">Loading greenhouse…</div></div>}>
          <Viewport simulation={simulation} selected={selected} choose={choose} route={route} predictions={predictions ?? undefined} />
        </Suspense>
        <div className="twin-simulation-controls" aria-label="Simulation controls">
          <div className="twin-control-group">
            <button className="twin-button twin-primary" disabled={analyzing || (mainAction === 'start' && waterCount === 0)} onClick={() => command(mainAction)}><ActionIcon size={15} />{mainAction[0].toUpperCase() + mainAction.slice(1)}</button>
            <button className="twin-button" disabled={phase === 'IDLE' || phase === 'COMPLETED' || phase === 'RETURNING'} onClick={() => command('stop')}><Square size={14} />Stop</button>
            <button className="twin-button" onClick={() => command('reset')}><RotateCcw size={14} />Reset</button>
          </div>
          <div className="twin-control-group twin-speed" aria-label="Simulation speed">
            <span>Speed</span>
            {speeds.map((value) => <button key={value} className="twin-button" aria-pressed={speed === value} onClick={() => changeSpeed(value)}>{value}x</button>)}
          </div>
          <button className="twin-button twin-route-switch" role="switch" aria-checked={showRoute} onClick={() => setShowRoute((value) => !value)}><Route size={15} />Show Route<span aria-hidden="true" /></button>
        </div>
        <div className="twin-simulation-controls">
          <button className="twin-button" disabled={!canAnalyze} onClick={() => void analyze()}><FlaskConical size={15} />{analyzing ? 'Analyzing…' : 'Analyze Plant Beds'}</button>
          {analysisError ? <p className="form-error" role="alert">{analysisError}</p>
            : <p className="twin-analysis-message" role="status">{missionActive ? 'Finish or reset the demo mission before analyzing.' : connection === 'offline' ? 'Connect the API to analyze beds.' : training ? 'Wait for training to finish.' : !run ? 'Train the model to analyze beds.' : currentAnalysis ? `${currentAnalysis.beds.length} beds analyzed · ${waterCount} Water · ${currentAnalysis.beds.length - waterCount} Skip` : 'Analyze readings for Water and Skip decisions.'}</p>}
        </div>
      </Section>
      <aside className="twin-details" aria-label="Mission details">
        <Section title="Robot Status" icon={Bot}>
          <dl className="twin-readings">
            <div><dt>Current state</dt><dd><span className="twin-phase" role="status">{phaseLabels[phase]}</span></dd></div>
            <div><dt>Current target</dt><dd>{simulation.target?.id ?? (phase === 'RETURNING' ? 'Dock' : '—')}</dd></div>
            <div><dt>Location (x, z)</dt><dd>({simulation.position.x.toFixed(2)}, {simulation.position.z.toFixed(2)}) m</dd></div>
            <div><dt>Water tank</dt><dd><progress aria-label="Water tank" max={100} value={simulation.tank} />{simulation.tank}%</dd></div>
          </dl>
        </Section>
        <BedDetails key={selected} bed={bed} status={bedStatus} choose={choose} prediction={predictions?.get(bed.id)} locked={missionActive || analyzing}
          save={(id, readings) => {
            setAnalysis(null)
            setAnalysisError('')
            setBeds((items) => items.map((item) => item.id === id ? { ...item, readings } : item))
          }} />
        <Section title="Mission Progress" icon={Target} detail={<strong className="twin-progress-count">{watered} / {waterCount} beds</strong>}>
          <div className="twin-progress"><progress aria-label="Mission progress" max={waterCount || 1} value={watered} /><strong>{progress}%</strong></div>
        </Section>
      </aside>
    </div>
    <div className="twin-bottom">
      <Section title="Activity Log" icon={ClipboardList}>
        <ol className="twin-log" aria-label="Activity log">
          {[...simulation.events].reverse().map(({ message, time }, index) => <li key={`${time}-${message}-${index}`}><time>{timestamp(time)}</time><span>{message}</span></li>)}
        </ol>
      </Section>
      <Section title="Route Summary" icon={Route} detail={<span className="twin-summary-demo">Demo</span>}>
        <dl className="twin-route-summary">
          <div><MapPin size={19} /><dt>Total distance</dt><dd>{routeDistance(plannedRoute).toFixed(1)} m</dd></div>
          <div><Sprout size={19} /><dt>Beds to water</dt><dd>{waterCount}</dd></div>
          <div><Clock3 size={19} /><dt>Estimated time · {speed}x</dt><dd>{duration(routeTime(plannedRoute, waterCount) / speed)}</dd></div>
        </dl>
      </Section>
    </div>
  </div>
}
