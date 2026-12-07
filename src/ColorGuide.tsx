import { useState, useRef, useEffect } from 'react'
import { RotateCcw, Undo2, CheckCircle2 } from 'lucide-react'
import { colors, faces, defaultState, apply, analyze } from './cube'
import { validate } from './solver'
import { Net } from './Diagrams'
import MovePlayer, { CubePanel, colorNames } from './MovePlayer'

export default function ColorGuide({
  state,
  change,
}: {
  state: string
  change: (s: string) => void
}) {
  const [color, choose] = useState('R')
  const [history, save] = useState<string[]>([])
  const [message, report] = useState('')
  const [moves, solution] = useState<string[] | null>(null)
  const [busy, wait] = useState(false)
  const worker = useRef<Worker | null>(null)
  useEffect(() => () => worker.current?.terminate(), [])
  function edit(next: string, undo = false) {
    if (busy || next === state) return
    save((h) => (undo ? h.slice(0, -1) : [...h, state]))
    change(next)
    report('')
  }
  function paint(i: number) {
    edit(state.slice(0, i) + color + state.slice(i + 1))
  }
  function solve() {
    const error = validate(state)
    if (error) {
      report(error)
      return
    }
    if (analyze(state).correct === 20) {
      report('Khối hợp lệ và đã giải xong.')
      return
    }
    wait(true)
    report('Khối hợp lệ. Đang tìm lời giải…')
    const w = new Worker(new URL('./solve.worker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    function stop() {
      w.terminate()
      worker.current = null
      wait(false)
    }
    w.onerror = () => {
      stop()
      report('Không tải được bộ giải. Hãy thử lại.')
    }
    w.onmessage = ({ data }: MessageEvent<{ moves?: string[]; error?: string }>) => {
      stop()
      if (!data.moves || analyze(apply(state, data.moves.join(' '))).correct !== 20) {
        report(data.error || 'Không xác minh được lời giải.')
        return
      }
      report('')
      solution(data.moves)
    }
    w.postMessage(state)
  }
  if (moves) return <MovePlayer initial={state} moves={moves} close={() => solution(null)} />
  return (
    <div className="visuals color-guide">
      <CubePanel state={state} onPaint={paint} />
      <section className="card guide-panel">
        <div className="row">
          <h2>Nhập màu 6 mặt</h2>
          <div className="actions">
            <button
              className="icon"
              aria-label="Hoàn tác tô màu"
              disabled={!history.length || busy}
              onClick={() => edit(history[history.length - 1], true)}
            >
              <Undo2 />
            </button>
            <button
              className="icon"
              aria-label="Đặt lại màu"
              disabled={busy || state === defaultState}
              onClick={() => edit(defaultState)}
            >
              <RotateCcw />
            </button>
          </div>
        </div>
        <p>Chọn màu rồi chạm vào ô trên khối 3D hoặc sơ đồ. Đặt mặt U ở trên và mặt F hướng về phía bạn.</p>
        <div className="palette" role="group" aria-label="Chọn màu">
          {[...faces].map((f) => {
            const count = [...state].filter((c) => c === f).length
            return (
              <button
                key={f}
                aria-label={colorNames[f] + ' · ' + count + '/9'}
                title={colorNames[f]}
                aria-pressed={f === color}
                onClick={() => choose(f)}
              >
                <span style={{ background: colors[f] }} />
                {count}/9
              </button>
            )
          })}
        </div>
        <Net state={state} selected={null} onSelect={paint} />
        <div className="actions guide-actions">
          <button className="primary" disabled={busy} onClick={solve}>
            <CheckCircle2 />
            {busy ? 'Đang giải…' : 'Giải'}
          </button>
        </div>
        {message && <p role="status">{message}</p>}
      </section>
    </div>
  )
}
