import { useEffect, useState } from 'react'
import { Timer } from 'lucide-react'
import { elapsedAt, formatSeconds, type Clock } from './storage'

export function Stopwatch({ clock, finished }: { clock: Clock; finished: boolean }) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (clock.started === null) return
    const id = setInterval(() => setNow(performance.now()), 50)
    return () => clearInterval(id)
  }, [clock.started])
  const running = clock.started !== null
  return (
    <strong className={'clock' + (running ? ' is-running' : '') + (finished ? ' is-done' : '')}>
      <Timer />
      {formatSeconds(elapsedAt(clock, now))}
    </strong>
  )
}
