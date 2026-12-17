import { useState, useRef, useEffect, type FormEvent } from 'react'
import { RotateCcw, Undo2, CheckCircle2, Shuffle, Play, FastForward } from 'lucide-react'
import { colorNames, colors, faces, defaultState, apply, analyze, parse, generateScramble } from '@/domain/cube'
import { algorithmPresets, cubeConfig, playbackConfig } from '@/config'
import { validate } from '@/domain/solver'
import { Net, CubePanel } from '@/components/cube'
import MovePlayer from './MovePlayer'

function sampleScramble() {
  return apply(defaultState, generateScramble(cubeConfig.scrambleLength.colorGuide).join(' '))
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
  const [formula, setFormula] = useState('')
  const [queue, setQueue] = useState<string[]>([])
  const [activeMove, setActiveMove] = useState<string | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const worker = useRef<Worker | null>(null)
  useEffect(() => () => worker.current?.terminate(), [])

  const rotating = activeMove !== null || queue.length > 0
  const locked = busy || rotating
  const reducedMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const turnDuration = reducedMotion ? playbackConfig.reducedMotionMs : playbackConfig.guideTurnMs

  useEffect(() => {
    if (activeMove) {
      const id = setTimeout(() => {
        change(apply(stateRef.current, activeMove))
        setActiveMove(null)
      }, turnDuration)
      return () => clearTimeout(id)
    }
    if (!queue.length) return
    const delay = reducedMotion ? 0 : playbackConfig.guideStepDelayMs
    const id = setTimeout(() => {
      setActiveMove(queue[0])
      setQueue((q) => q.slice(1))
    }, delay)
    return () => clearTimeout(id)
  }, [activeMove, queue, change, turnDuration, reducedMotion])

  function edit(next: string, undo = false) {
    if (locked || next === state) return
    save((h) => (undo ? h.slice(0, -1) : [...h, state]))
    change(next)
    report(null)
  }
  function paint(i: number) {
    edit(state.slice(0, i) + color + state.slice(i + 1))
  }
  function runMoves(tokens: string[]) {
    if (locked || !tokens.length) return
    save((h) => [...h, state])
    report(null)
    setActiveMove(tokens[0])
    setQueue(tokens.slice(1))
  }
  function skipRotation() {
    const remaining = [...(activeMove ? [activeMove] : []), ...queue]
    if (!remaining.length) return
    setActiveMove(null)
    setQueue([])
    change(apply(stateRef.current, remaining.join(' ')))
  }
  function applyFormula(e: FormEvent) {
    e.preventDefault()
    if (locked || !formula.trim()) return
    try {
      const tokens = parse(formula)
      if (!tokens.length) return
      setFormula('')
      runMoves(tokens)
    } catch (err) {
      if (err instanceof Error) report({ text: err.message, tone: 'error' })
    }
  }
  function solve() {
    if (locked) return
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
    const w = new Worker(new URL('../../domain/solver/solve.worker.ts', import.meta.url), { type: 'module' })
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
        move={activeMove}
        duration={turnDuration}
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
              title="Hoàn tác"
              aria-label="Hoàn tác"
              disabled={!history.length || locked}
              onClick={() => edit(history[history.length - 1], true)}
            >
              <Undo2 />
            </button>
            <button
              className="icon"
              title="Đặt lại về trạng thái đã giải"
              aria-label="Đặt lại màu"
              disabled={locked || state === defaultState}
              onClick={() => edit(defaultState)}
            >
              <RotateCcw />
            </button>
          </div>
        </div>
        <p>Chọn màu để tô trực tiếp, hoặc nhập chuỗi xoay bên dưới để khối tự xoay về thế mong muốn.</p>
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
                disabled={locked}
                onClick={() => choose(f)}
              >
                <span style={{ background: colors[f] }} />
                {count}/9
              </button>
            )
          })}
        </div>
        <Net state={state} selected={null} onSelect={paint} />
        <div className="guide-formula">
          <form onSubmit={applyFormula}>
            <input
              aria-label="Nhập thế xoay"
              placeholder="Nhập thế xoay, ví dụ R U R' U' F2"
              value={formula}
              disabled={locked}
              onChange={(e) => {
                setFormula(e.target.value)
                if (message?.tone === 'error') report(null)
              }}
            />
            {rotating ? (
              <button type="button" onClick={skipRotation} title="Áp dụng ngay các nước còn lại">
                <FastForward />
                Xong ngay
              </button>
            ) : (
              <button type="submit" disabled={busy || !formula.trim()}>
                <Play />
                Xoay
              </button>
            )}
          </form>
          <div className="presets guide-presets">
            <span>Thế mẫu:</span>
            {algorithmPresets.map((preset) => (
              <button
                key={preset.name}
                type="button"
                className="preset-chip"
                disabled={locked}
                title={preset.alg}
                onClick={() => runMoves(parse(preset.alg))}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>
        <div className="actions guide-actions">
          <button
            disabled={locked}
            onClick={() => edit(sampleScramble())}
            title="Tạo nhanh một thế trộn hợp lệ để thử bộ giải"
          >
            <Shuffle />
            Trộn thử
          </button>
          <button className="primary" disabled={locked} onClick={solve}>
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
