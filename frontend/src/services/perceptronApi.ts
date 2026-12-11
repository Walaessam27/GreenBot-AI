import axios from 'axios'
import type { BatchPrediction, ModelStatus, PlantBed, PlantBedRequest, Prediction, PredictionRequest, TrainingRun } from '../types/perceptron'

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim() || 'http://127.0.0.1:8000'
const client = axios.create({ baseURL, timeout: 10_000 })
const path = '/api/perceptron'

export function sensorRequest(readings: PlantBed): PredictionRequest {
  return {
    soil_moisture_pct: readings.soilMoisture,
    air_temperature_c: readings.airTemperature,
    hours_since_watering: readings.hoursSinceWatering,
  }
}

export const perceptronApi = {
  async status(signal?: AbortSignal) {
    return (await client.get<ModelStatus>(path + '/status', { signal })).data
  },
  async train() {
    return (await client.post<TrainingRun>(path + '/train', undefined, { timeout: 60_000 })).data
  },
  async predict(input: PredictionRequest) {
    return (await client.post<Prediction>(path + '/predict', input)).data
  },
  async predictBatch(beds: PlantBedRequest[]) {
    return (await client.post<BatchPrediction>(path + '/predict-batch', { beds })).data
  },
}

export function isConnectionError(error: unknown) {
  return axios.isAxiosError(error) && !error.response && !axios.isCancel(error)
}

export function isUntrainedError(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 400
    && error.response.data?.detail === 'Train the model first.'
}

export function requestError(error: unknown, fallback: string) {
  if (isConnectionError(error)) return 'Could not reach the FastAPI backend. Check that it is running and try again.'
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail
    return typeof detail === 'string' ? detail : fallback
  }
  return error instanceof Error ? error.message : fallback
}
