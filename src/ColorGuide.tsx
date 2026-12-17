import { useState, useRef, useEffect } from 'react'
import { RotateCcw, Undo2, CheckCircle2, Shuffle } from 'lucide-react'
import { colorNames, colors, faces, defaultState, apply, analyze } from './cube'
import { cubeConfig } from './config'
import { validate } from './solver'
import { Net } from './Diagrams'
import MovePlayer, { CubePanel } from './MovePlayer'

function sampleScramble() {
  const moves: string[] = []
  while (moves.length < cubeConfig.scrambleLength.colorGuide) {
    const f = faces[Math.floor(Math.random() * 6)]
    if (moves.at(-1)?.[0] !== f) moves.push(f + ['', "'", '2'][Math.floor(Math.random() * 3)])
  }
  return apply(defaultState, moves.join(' '))
}

export default function ColorGuide({
  state,
  change,
  onOpenDiagramInfo,
}: {
  state: string
  change: (s: string) => void
  onOpenDiagramInfo?: () => void
}) {
  const [color, choose] = useState<string>(cubeConfig.defaultBrushColor)
  const [diagram, setDiagram] = useState(false)
  const [history, save] = useState<string[]>([])
  const [message, report] = useState<{ text: string; tone: 'neutral' | 'error' | 'ok' } | null>(null)
  const [moves, solution] = useState<string[] | null>(null)
  const [busy, wait] = useState(false)
  const worker = useRef<Worker | null>(null)
  useEffect(() => () => worker.current?.terminate(), [])
  function edit(next: string, undo = false) {
    if (busy || next === state) return
    save((h) => (undo ? h.slice(0, -1) : [...h, state]))
    change(next)
    report(null)
  }
  function paint(i: number) {
    edit(state.slice(0, i) + color + state.slice(i + 1))
  }
  function solve() {
    const error = validate(state)
    if (error) {
      report({ text: error, tone: 'error' })
      return
    }
    if (analyze(state).correct === 20) {
      report({ text: 'Khối hợp lệ và đã giải xong.', tone: 'ok' })
      return
    }
    wait(true)
    report({ text: 'Khối hợp lệ. Đang tìm lời giải tối ưu…', tone: 'neutral' })
    const w = new Worker(new URL('./solve.worker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    function stop() {
      w.terminate()
      worker.current = null
      wait(false)
    }
    w.onerror = () => {
      stop()
      report({ text: 'Không tải được bộ giải. Hãy thử lại.', tone: 'error' })
    }
    w.onmessage = ({ data }: MessageEvent<{ moves?: string[]; error?: string }>) => {
      stop()
      if (!data.moves || analyze(apply(state, data.moves.join(' '))).correct !== 20) {
        report({ text: data.error || 'Không xác minh được lời giải.', tone: 'error' })
        return
      }
      report(null)
      solution(data.moves)
    }
    w.postMessage(state)
  }
  if (moves)
    return (
      <MovePlayer
        initial={state}
        moves={moves}
        close={() => solution(null)}
        diagram={diagram}
        onDiagramChange={setDiagram}
        onOpenDiagramInfo={onOpenDiagramInfo}
      />
    )
  return (
    <div className="visuals color-guide">
      <CubePanel
        state={state}
        onPaint={paint}
        diagram={diagram}
        onDiagramChange={setDiagram}
        onOpenDiagramInfo={onOpenDiagramInfo}
      />
      <section className="card guide-panel">
        <div className="row">
          <h2>Nhập màu 6 mặt</h2>
          <div className="actions">
            <button
              className="icon"
              title="Hoàn tác tô màu"
              aria-label="Hoàn tác tô màu"
              disabled={!history.length || busy}
              onClick={() => edit(history[history.length - 1], true)}
            >
              <Undo2 />
            </button>
            <button
              className="icon"
              title="Đặt lại về trạng thái đã giải"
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
            const cls = count === 9 ? 'count-ok' : count > 9 ? 'count-over' : ''
            return (
              <button
                key={f}
                className={cls}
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
          <button disabled={busy} onClick={() => edit(sampleScramble())} title="Tạo nhanh một thế trộn hợp lệ để thử bộ giải">
            <Shuffle />
            Trộn thử
          </button>
          <button className="primary" disabled={busy} onClick={solve}>
            <CheckCircle2 />
            {busy ? 'Đang giải…' : 'Tìm lời giải'}
          </button>
        </div>
        {message && (
          <p
            role="status"
            className={
              'guide-status' +
              (message.tone === 'error' ? ' is-error' : message.tone === 'ok' ? ' is-ok' : '')
            }
          >
            {message.text}
          </p>
        )}
      </section>
    </div>
  )
}
