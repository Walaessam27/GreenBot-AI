import { Clock3, Droplet, Thermometer } from 'lucide-react'

export const sensorFields = [
  { name: 'soilMoisture', label: 'Soil moisture', unit: '%', min: 0, max: 100, icon: Droplet },
  { name: 'airTemperature', label: 'Air temperature', unit: '°C', min: 10, max: 45, icon: Thermometer },
  { name: 'hoursSinceWatering', label: 'Hours since watering', unit: 'h', min: 0, max: 120, icon: Clock3 },
] as const

