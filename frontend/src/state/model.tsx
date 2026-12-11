import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { isConnectionError, isUntrainedError, perceptronApi } from '../services/perceptronApi'
import type { TrainingRun } from '../types/perceptron'

import { ModelContext, type Connection } from './useModel'

export function ModelProvider({ children }: { children: ReactNode }) {
  const [connection, setConnection] = useState<Connection>('checking')
  const [run, setRun] = useState<TrainingRun | null>(null)
  const [training, setTraining] = useState(false)
  const activeTraining = useRef<Promise<TrainingRun> | null>(null)
  const statusRequest = useRef<AbortController | null>(null)

  const reportError = useCallback((error: unknown, failedRun: TrainingRun | null) => {
    if (isConnectionError(error)) setConnection('offline')
    if (isUntrainedError(error)) setRun((current) => current === failedRun ? null : current)
  }, [])

  useEffect(() => {
    async function check() {
      if (activeTraining.current || statusRequest.current) return
      const request = new AbortController()
      statusRequest.current = request
      try {
        const status = await perceptronApi.status(request.signal)
        if (request.signal.aborted) return
        setConnection('online')
        setRun((current) => {
          if (status.status === 'not_trained') return null
          return current && JSON.stringify(current) === JSON.stringify(status) ? current : status
        })
      } catch {
        if (!request.signal.aborted) setConnection('offline')
      } finally {
        if (statusRequest.current === request) statusRequest.current = null
      }
    }
    void check()
    const interval = window.setInterval(check, 5000)
    window.addEventListener('focus', check)
    return () => {
      statusRequest.current?.abort()
      statusRequest.current = null
      window.clearInterval(interval)
      window.removeEventListener('focus', check)
    }
  }, [])

  function train() {
    if (activeTraining.current) return activeTraining.current
    statusRequest.current?.abort()
    setTraining(true)
    const pending = perceptronApi.train().then((result) => {
      setRun(result)
      setConnection('online')
      return result
    }).catch((error: unknown) => {
      reportError(error, run)
      throw error
    }).finally(() => {
      activeTraining.current = null
      setTraining(false)
    })
    activeTraining.current = pending
    return pending
  }

  return <ModelContext.Provider value={{ connection, run, training, train, reportError }}>{children}</ModelContext.Provider>
}
