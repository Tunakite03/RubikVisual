import { storageKeys } from '@/config'

export type TrainingResult = {
  drill: string
  time: number | null
  moves: number
  assisted: boolean
  partial: boolean
}

export type Clock = {
  started: number | null
  elapsed: number
  partial: boolean
}

export const formatSeconds = (ms: number) => (ms / 1000).toFixed(2) + ' s'

export function loadResults(): TrainingResult[] {
  try {
    const raw = localStorage.getItem(storageKeys.trainingResults)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.slice(0, storageKeys.maxTrainingResults) : []
  } catch {
    return []
  }
}

export function loadAutoTimer(): boolean {
  try {
    const raw = localStorage.getItem(storageKeys.trainingAutoTimer)
    return raw === null ? true : raw === '1'
  } catch {
    return true
  }
}

export function elapsedAt(clock: Clock, now: number) {
  return clock.elapsed + (clock.started === null ? 0 : Math.max(0, now - clock.started))
}

export function calcAo5(times: number[]): number | null {
  if (times.length < 5) return null
  const recent = [...times.slice(0, 5)].sort((a, b) => a - b)
  const trimmed = recent.slice(1, 4)
  return trimmed.reduce((sum, t) => sum + t, 0) / trimmed.length
}
