import type { Bed, Mission } from './simulation'

export const demoBeds: readonly Bed[] = [
  { id: 'Bed 1', position: { x: -2.62, z: 3.55 }, crop: 'Tomatoes', readings: { soilMoisture: 28.2, airTemperature: 29.1, hoursSinceWatering: 49 } },
  { id: 'Bed 2', position: { x: -2.62, z: 0.2 }, crop: 'Lettuce', readings: { soilMoisture: 49, airTemperature: 27.4, hoursSinceWatering: 19 } },
  { id: 'Bed 3', position: { x: -2.62, z: -3.15 }, crop: 'Chard', readings: { soilMoisture: 26.8, airTemperature: 28.6, hoursSinceWatering: 53 } },
  { id: 'Bed 4', position: { x: 2.62, z: 3.55 }, crop: 'Lettuce', readings: { soilMoisture: 24.6, airTemperature: 31.8, hoursSinceWatering: 68 } },
  { id: 'Bed 5', position: { x: 2.62, z: 0.2 }, crop: 'Tomatoes', readings: { soilMoisture: 29.7, airTemperature: 30.2, hoursSinceWatering: 47 } },
  { id: 'Bed 6', position: { x: 2.62, z: -3.15 }, crop: 'Chard', readings: { soilMoisture: 52.6, airTemperature: 27.7, hoursSinceWatering: 15 } },
]

export const demoMission: Omit<Mission, 'beds'> = {
  dock: { x: 0, z: -5.45 },
  predictions: {
    'Bed 1': { label: 1 }, 'Bed 2': { label: -1 }, 'Bed 3': { label: 1 },
    'Bed 4': { label: 1 }, 'Bed 5': { label: 1 }, 'Bed 6': { label: -1 },
  },
  waypoints: [
    { x: 0, z: 3.55 }, { x: 0.66, z: 3.55, bedId: 'Bed 4' },
    { x: -0.66, z: 3.55, bedId: 'Bed 1' },
    { x: -0.66, z: 0.2, bedId: 'Bed 2' }, { x: 0.66, z: 0.2, bedId: 'Bed 5' },
    { x: 0.66, z: -3.15, bedId: 'Bed 6' }, { x: -0.66, z: -3.15, bedId: 'Bed 3' },
    { x: 0, z: -3.15 },
  ],
}
