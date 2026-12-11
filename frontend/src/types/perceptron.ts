export interface EvaluationMetrics {
  total_samples: number
  correct_predictions: number
  incorrect_predictions: number
  accuracy: number
  error_rate: number
  sse: number
  mse: number
}

export interface TrainingParameters {
  learning_rate: number
  max_epochs: number
  best_epoch: number
  completed_epochs: number
  weights: [number, number, number]
  bias: number
}

export interface EpochMetrics {
  epoch: number
  accuracy: number
  mse: number
}

export interface TrainingRun {
  status: 'trained'
  training: EvaluationMetrics
  testing: EvaluationMetrics
  parameters: TrainingParameters
  history: EpochMetrics[]
}

export type ModelStatus = TrainingRun | { status: 'not_trained' }

export interface PlantBed {
  soilMoisture: number
  airTemperature: number
  hoursSinceWatering: number
}

export interface PredictionRequest {
  soil_moisture_pct: number
  air_temperature_c: number
  hours_since_watering: number
}

export interface Prediction {
  prediction: -1 | 1
  decision: 'Water' | 'Skip'
  weighted_sum: number
}

export interface PlantBedRequest extends PredictionRequest {
  bed_id: string
}

export interface PlantBedPrediction extends Prediction {
  bed_id: string
}

export interface BatchPrediction {
  predictions: PlantBedPrediction[]
  total_beds: number
  water_count: number
  skip_count: number
}
