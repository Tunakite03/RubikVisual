import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { playbackConfig } from '@/config'
import { apply, defaultState, destination, inverse } from '@/domain/cube'

export interface CubeSession {
  state: string
  past: string[]
  future: string[]
  label: string
  offset: number
}

export interface ActiveMove {
  move: string
  back: boolean
  duration: number
}

export function createCubeSession(
  state = defaultState,
  future: string[] = [],
  label = '',
): CubeSession {
  return { state, past: [], future, label, offset: 0 }
}

interface UseCubePlaybackOptions {
  session: CubeSession
  setSession: Dispatch<SetStateAction<CubeSession>>
  onReset?: () => void
}

export function useCubePlayback({ session, setSession, onReset }: UseCubePlaybackOptions) {
  const [active, setActive] = useState<ActiveMove | null>(null)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<number>(playbackConfig.defaultSpeed)
  const [selected, setSelected] = useState<number | null>(null)
  const [cameraKey, setCameraKey] = useState(0)

  const { state, past, future, label, offset } = session
  const progress = past.length - offset
  const busy = !!active || playing

  const resetCamera = () => setCameraKey((c) => c + 1)

  const pick = (index: number) => {
    if (!busy) setSelected((prev) => (prev === index ? null : index))
  }

  function step(back = false) {
    const move = back ? past.at(-1) : future[0]
    if (!move || active) return
    const reduced =
      typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    setActive({
      move: back ? inverse(move) : move,
      back,
      duration: reduced
        ? playbackConfig.reducedMotionMs
        : Math.round(playbackConfig.simulationTurnMs / speed),
    })
  }

  function run(tokens: string[], title: string) {
    if (busy || !tokens.length) return
    setSession((s) => ({ ...s, future: tokens, label: title, offset: s.past.length }))
    setPlaying(true)
  }

  function reset(next: CubeSession = createCubeSession()) {
    setPlaying(false)
    setActive(null)
    setSelected(null)
    setSession(next)
    resetCamera()
    onReset?.()
  }

  useEffect(() => {
    if (!active) return
    const { move, back, duration } = active
    const id = setTimeout(() => {
      setSession((s) => ({
        ...s,
        state: apply(s.state, move),
        ...(back && s.past.length <= s.offset ? { label: '', offset: 0 } : {}),
        past: back ? s.past.slice(0, -1) : [...s.past, move],
        future: back ? [inverse(move), ...s.future] : s.future.slice(1),
      }))
      setSelected((i) => (i === null ? null : destination(i, move)))
      setActive(null)
    }, duration)
    return () => clearTimeout(id)
  }, [active, setSession])

  useEffect(() => {
    if (active || !playing) return
    if (!future.length) {
      setPlaying(false)
      return
    }
    const delay = label === 'Nước xoay' ? 0 : playbackConfig.simulationStepDelayMs / speed
    const id = setTimeout(() => step(), delay)
    return () => clearTimeout(id)
  }, [active, playing, future, speed, setSession, label])

  return {
    state,
    past,
    future,
    label,
    offset,
    progress,
    active,
    playing,
    setPlaying,
    speed,
    setSpeed,
    selected,
    setSelected,
    pick,
    busy,
    cameraKey,
    resetCamera,
    step,
    run,
    reset,
  }
}
