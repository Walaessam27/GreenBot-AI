import { useState, type FormEvent } from 'react'
import { Check, Droplet, FlaskConical, Leaf, LoaderCircle, Play, Sprout } from 'lucide-react'
import { perceptronApi, requestError, sensorRequest } from '../services/perceptronApi'
import type { PlantBed, Prediction } from '../types/perceptron'
import { useModel } from '../state/useModel'
import { Panel } from './DashboardCard'
import { sensorFields } from './sensorFields'

export function TrainingPanel() {
  const { run, train, training: busy } = useModel()
  const parameters = run?.parameters
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setMessage(null)
    try {
      await train()
      setMessage({ error: false, text: 'Training and testing complete.' })
    } catch (error) {
      setMessage({ error: true, text: requestError(error, 'The training request failed. Please try again.') })
    }
  }

  return (
    <Panel title="Model training" subtitle="Train and evaluate the Perceptron" icon={FlaskConical}>
      <form onSubmit={submit}>
        <fieldset className="training-fields">
          <label>Learning rate<input readOnly value={parameters?.learning_rate ?? '—'} /></label>
          <label>Maximum epochs<input readOnly value={parameters?.max_epochs ?? '—'} /></label>
        </fieldset>
        <dl className="run-details">
          <div><dt>Best epoch</dt><dd>{parameters?.best_epoch ?? '—'}</dd></div>
          <div><dt>Completed epochs</dt><dd>{parameters?.completed_epochs ?? '—'}</dd></div>
        </dl>
        <button className="primary" type="submit" disabled={busy}>
          {busy ? <LoaderCircle className="spinner" size={17} /> : <Play size={17} />}
          {busy ? 'Training and testing…' : 'Train and Test'}
        </button>
        {message && (message.error || run) && <p className={message.error ? 'form-error' : 'form-success'} role={message.error ? 'alert' : 'status'}>{!message.error && <Check size={15} />}{message.text}</p>}
      </form>
    </Panel>
  )
}

export function PredictionPanel() {
  const { run, training, connection, reportError } = useModel()
  const available = Boolean(run) && !training && connection === 'online'
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ prediction: Prediction; run: typeof run } | null>(null)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !available || !event.currentTarget.reportValidity()) return
    const data = new FormData(event.currentTarget)
    const input: PlantBed = {
      soilMoisture: Number(data.get('soilMoisture')),
      airTemperature: Number(data.get('airTemperature')),
      hoursSinceWatering: Number(data.get('hoursSinceWatering')),
    }
    setBusy(true)
    setError('')
    setResult(null)
    try {
      setResult({ prediction: await perceptronApi.predict(sensorRequest(input)), run })
    } catch (error) {
      reportError(error, run)
      setError(requestError(error, 'The prediction request failed. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const prediction = result?.run === run ? result?.prediction : undefined

  return (
    <Panel title="Plant bed prediction" subtitle="Evaluate the current conditions of a plant bed" icon={Sprout}>
      <form onSubmit={submit} onChange={() => { setResult(null); setError('') }}>
        <fieldset className="prediction-fields" disabled={busy}>
          {sensorFields.map(({ name, label, unit, min, max, icon: Icon }) => (
            <label key={name}>
              <span><Icon size={14} aria-hidden="true" />{label}</span>
              <div className="input-unit">
                <input name={name} type="number" min={min} max={max} step="any" placeholder={`${min}–${max}`} aria-describedby={`${name}-range`} required />
                <span aria-hidden="true">{unit}</span>
              </div>
              <small className="sr-only" id={`${name}-range`}>{min} to {max} {unit}</small>
            </label>
          ))}
        </fieldset>
        <button className="primary" type="submit" disabled={busy || !available}>
          {busy ? <LoaderCircle className="spinner" size={17} /> : <Leaf size={17} />}
          {busy ? 'Predicting…' : 'Predict'}
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
        {!error && !available && <p role="status">{connection === 'offline' ? 'Prediction is unavailable while the API is offline.' : training ? 'Wait for training to finish.' : connection === 'checking' ? 'Checking model status…' : 'Train the model to enable prediction.'}</p>}
        {prediction && (
          <div className={`prediction-result ${prediction.prediction === 1 ? 'water' : 'skip'}`} role="status">
            {prediction.prediction === 1 ? <Droplet size={19} /> : <Leaf size={19} />}
            <strong>{prediction.decision} ({prediction.prediction})</strong>
            <span>Weighted sum {prediction.weighted_sum}</span>
          </div>
        )}
      </form>
    </Panel>
  )
}
