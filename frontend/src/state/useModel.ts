import { createContext, useContext } from 'react'
import type { TrainingRun } from '../types/perceptron'

export type Connection = 'checking' | 'online' | 'offline'

export const ModelContext = createContext<{
  connection: Connection
  run: TrainingRun | null
  training: boolean
  train: () => Promise<TrainingRun>
  reportError: (error: unknown, run: TrainingRun | null) => void
} | null>(null)

export function useModel() {
  const model = useContext(ModelContext)
  if (!model) throw new Error('ModelProvider is required.')
  return model
}
