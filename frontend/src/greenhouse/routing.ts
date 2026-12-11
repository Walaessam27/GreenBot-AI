import type { BatchPrediction, PlantBedPrediction } from '../types/perceptron'
import type { Bed, Point, Waypoint } from './simulation'

export interface RoutePlanningInput {
  beds: readonly { id: string; position: Point; prediction: PlantBedPrediction }[]
  wateringBedIds: readonly string[]
  dock: Point
}

export interface OptimizedRoute {
  waypoints: readonly Waypoint[]
}

export function createRouteInput(beds: readonly Bed[], batch: BatchPrediction, dock: Point): RoutePlanningInput {
  const byId = new Map(batch.predictions.map((prediction) => [prediction.bed_id, prediction]))
  const plannedBeds = beds.map(({ id, position }) => {
    const prediction = byId.get(id)
    if (!prediction) throw new Error(`The API omitted a prediction for ${id}.`)
    return { id, position, prediction }
  })

  return { beds: plannedBeds, dock, wateringBedIds: plannedBeds.filter(({ prediction }) => prediction.prediction === 1).map(({ id }) => id) }
}
