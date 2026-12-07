import { useEffect, useState } from 'react'
import {
  Box,
  Orbit,
  Timer,
  CheckCircle2,
  RotateCcw,
  Lightbulb,
  Focus,
  Play,
  Pause,
  Undo2,
  Shuffle,
} from 'lucide-react'
import { apply, defaultState, destination, faces, inverse } from './cube'
import { drills, goals, meetsGoal, type Drill } from './training'
import { readTraining, randomSelection, trainingUrl } from './trainingUrl'
import Model from './Model'
import { Diagram } from './Diagrams'
import './training.css'

const seconds = (ms: number) => (ms / 1000).toFixed(2) + ' s'
type Result = { drill: string; time: number | null; moves: number; assisted: boolean; partial: boolean }
type Clock = { started: number | null; elapsed: number; partial: boolean }
function elapsedAt(clock: Clock, now: number) {
  return clock.elapsed + (clock.started === null ? 0 : Math.max(0, now - clock.started))
}
function Stopwatch({ clock }: { clock: Clock }) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (clock.started === null) return
    const id = setInterval(() => setNow(performance.now()), 50)
    return () => clearInterval(id)
  }, [clock.started])
  return (
    <strong className="clock">
      <Timer />
      {seconds(elapsedAt(clock, now))}
    </strong>
  )
}

export default function Training({ paused }: { paused: boolean }) {
  const [session, setSession] = useState(() => readTraining(new URL(location.href)))
  const [round, restart] = useState(0)
  useEffect(() => {
    function restore() {
      if (location.hash !== '#huan-luyen') return
      const url = new URL(location.href)
      const selection = readTraining(url)
      history.replaceState(history.state, '', trainingUrl(url, selection))
      setSession(selection)
      restart((r) => r + 1)
    }
    history.replaceState(history.state, '', trainingUrl(new URL(location.href), session))
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])
  const [results, save] = useState<Result[]>([])
  const { index } = session
  const drill = session.custom ?? drills[index]
  const full = drill.stage === 'Full'
  const [showSetup, setShowSetup] = useState(false)
  const setupLabel = full ? 'Trộn trên Rubik thật' : 'Tạo thế trên Rubik thật'
  const setup = drill.setup ?? inverse(drill.algorithm)
  const group = drills.filter((d) => d.stage === drill.stage)
  function selectExercise(next: typeof session) {
    const url = trainingUrl(new URL(location.href), next)
    if (url.href !== location.href) history.pushState(history.state, '', url)
    setSession(next)
    restart((r) => r + 1)
  }
  function change(index: number) {
    selectExercise({ index })
  }
  function random() {
    selectExercise(randomSelection(drill.stage, drill))
  }
  const id = drill.stage + ' ' + (drill.setup ?? drill.title)
  return (
    <main className="wrap training">
      <div className="title row">
        <h1>Huấn luyện</h1>
        <div className="actions">
          <button onClick={() => restart((r) => r + 1)}>
            <RotateCcw />
            Làm lại
          </button>
          <button onClick={random} className="primary" title="Tạo thế mới trong nhóm đang chọn">
            <Shuffle />
            {full ? 'Trộn lại' : 'Tạo ngẫu nhiên'}
          </button>
        </div>
      </div>
      <Practice
        key={round}
        id={id}
        drill={drill}
        setup={setup}
        paused={paused}
        results={results.filter((r) => r.drill === id)}
        record={(r) => save((prev) => [r, ...prev])}
        next={
          session.custom
            ? random
            : () => change(drills.indexOf(group[(group.indexOf(drill) + 1) % group.length]))
        }
      >
        <>
          <div className="row training-head">
            <div className="seg" role="group" aria-label="Nhóm bài">
              <button
                aria-pressed={full}
                onClick={() => {
                  if (!full) selectExercise(randomSelection('Full'))
                }}
              >
                Cả khối
              </button>
              {Object.keys(goals)
                .filter((stage) => stage !== 'Full')
                .map((stage) => (
                  <button
                    key={stage}
                    aria-pressed={stage === drill.stage}
                    onClick={() => {
                      if (stage !== drill.stage) change(drills.findIndex((d) => d.stage === stage))
                    }}
                  >
                    {stage} <small aria-hidden="true">{drills.filter((d) => d.stage === stage).length}</small>
                  </button>
                ))}
            </div>
            {!full && (
              <label>
                Thế tập
                <select
                  aria-label="Thế tập"
                  value={session.custom ? -1 : index}
                  onChange={(e) => {
                    change(Number(e.target.value))
                    e.target.blur()
                  }}
                >
                  {session.custom && (
                    <option value={-1} disabled>
                      Ngẫu nhiên · {drill.title}
                    </option>
                  )}
                  {group.map((d, i) => (
                    <option key={d.title} value={drills.indexOf(d)}>
                      {d.stage === 'Cross' ? i + 1 + '. ' : ''}
                      {d.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              className="setup-trigger"
              aria-expanded={showSetup}
              aria-controls="setup-moves"
              onClick={() => setShowSetup((value) => !value)}
            >
              {showSetup ? 'Ẩn các bước' : setupLabel}
            </button>
          </div>
          <div id="setup-moves" hidden={!showSetup} aria-live="polite">
            {setup}
          </div>
        </>
      </Practice>
    </main>
  )
}

type Props = {
  id: string
  drill: Drill
  setup: string
  paused: boolean
  results: Result[]
  record: (r: Result) => void
  next: () => void
  children: React.ReactNode
}
function Practice({ id: drillId, drill, setup, paused, results, record, next, children }: Props) {
  const full = drill.stage === 'Full'
  const [state, setState] = useState(() => apply(defaultState, setup))
  const [past, setPast] = useState<string[]>([])
  const [queue, setQueue] = useState<{ move: string; back: boolean; at: number }[]>([])
  const [hint, reveal] = useState(false)
  const [selection, select] = useState<number | null>(null)
  const [camera, resetView] = useState(0)
  const [clock, setClock] = useState<Clock>({ started: null, elapsed: 0, partial: false })
  const [finished, finish] = useState(false)
  const [suffix, direction] = useState('')
  const [attempts, count] = useState(0)
  const active = queue[0]
  const running = clock.started !== null
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 30 : 170
  const best = results.flatMap((r) => (r.time !== null && !r.assisted && !r.partial ? [r.time] : []))
  function toggleTimer() {
    if (finished || active) return
    const now = performance.now()
    if (running) {
      setClock({ started: null, elapsed: elapsedAt(clock, now), partial: true })
    } else {
      setClock({ ...clock, started: now, partial: clock.partial || attempts > 0 })
    }
  }
  function rotate(move: string, back = false) {
    if (finished) return
    const input = { move, back, at: performance.now() }
    setQueue((q) => [...q, input])
  }
  useEffect(() => {
    if (!active) return
    const { move, back, at } = active
    const id = setTimeout(() => {
      const nextState = apply(state, move)
      const done = meetsGoal(nextState, drill.stage)
      setState(nextState)
      setQueue((q) => (done ? [] : q.slice(1)))
      select((i) => (i === null ? null : destination(i, move)))
      setPast((m) => (back ? m.slice(0, -1) : [...m, move]))
      count((n) => n + 1)
      if (done) {
        const elapsed = elapsedAt(clock, at)
        finish(true)
        setClock({ ...clock, started: null, elapsed })
        record({
          drill: drillId,
          time: running || clock.elapsed > 0 ? elapsed : null,
          moves: attempts + 1,
          assisted: hint,
          partial: clock.partial,
        })
      }
    }, duration)
    return () => clearTimeout(id)
  }, [active, duration])
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (
        paused ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.repeat ||
        e.defaultPrevented ||
        e.target instanceof HTMLSelectElement
      )
        return
      if (e.code === 'Space' && !finished) {
        e.preventDefault()
        toggleTimer()
      } else if (/^[rludfb]$/i.test(e.key)) rotate(e.key.toUpperCase() + (e.shiftKey ? "'" : ''))
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })
  const shared = {
    state,
    move: active?.move ?? null,
    duration,
    selected: selection,
    onSelect: (i: number) => {
      if (!active) select(selection === i ? null : i)
    },
  }
  return (
    <>
      <section className="card practice">
        {children}
        <div className="row task">
          <div aria-live="polite">
            <h2>
              {finished ? (
                <>
                  <CheckCircle2 />
                  Đã hoàn thành {full ? 'cả khối' : drill.stage} sau {attempts} nước.
                </>
              ) : (
                goals[drill.stage]
              )}
            </h2>
            <p>
              {finished
                ? clock.elapsed === 0
                  ? 'Không bấm giờ'
                  : clock.partial
                    ? 'Thời gian một phần'
                    : 'Đã dừng đồng hồ'
                : running
                  ? 'Đồng hồ sẽ dừng khi đạt mục tiêu.'
                  : clock.elapsed > 0
                    ? 'Đang tạm dừng. Lượt này không tính kỷ lục.'
                    : attempts
                      ? 'Đang tập không bấm giờ. Có thể bấm giờ cho phần còn lại.'
                      : 'Xoay ngay để tập tự do hoặc nhấn Bắt đầu để tính giờ.'}
            </p>
          </div>
        </div>
        {past.length > 0 && (
          <div className="timeline">
            <small>Đã xoay</small>
            {past.map((m, i) => (
              <span key={i}>{m}</span>
            ))}
          </div>
        )}
        {(hint || finished) && (
          <p>
            <strong>Lời giải mẫu từ thế ban đầu · {drill.algorithm}</strong> — {drill.tip}
          </p>
        )}
      </section>
      <div className="card practice-controls" aria-label="Điều khiển luyện tập" role="group">
        <div className="seg">
          {['Thuận', 'Nghịch', '180°'].map((name, i) => (
            <button
              key={name}
              aria-pressed={suffix === ['', "'", '2'][i]}
              onClick={() => direction(['', "'", '2'][i])}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="actions">
          {[...faces].map((m) => (
            <button key={m} disabled={finished} onClick={() => rotate(m + suffix)}>
              {m + suffix}
            </button>
          ))}
          <button
            aria-label="Hoàn tác"
            title="Hoàn tác"
            disabled={!!active || finished || !past.length}
            onClick={() => rotate(inverse(past[past.length - 1]), true)}
          >
            <Undo2 />
          </button>
        </div>
        {!finished && (
          <button
            className="hint-button"
            title="Gợi ý"
            disabled={!!active || hint}
            onClick={() => reveal(true)}
          >
            <Lightbulb />
            Gợi ý
          </button>
        )}
        <div className="actions timer-actions">
          <Stopwatch clock={clock} />
          {finished ? (
            <button className="primary" onClick={next}>
              {full ? 'Trộn lượt mới' : 'Bài tiếp theo'}
            </button>
          ) : (
            <button className="primary" disabled={!!active} onClick={toggleTimer} title="Phím cách">
              {running ? <Pause /> : <Play />}
              {running ? 'Tạm dừng' : clock.elapsed > 0 ? 'Tiếp tục' : 'Bắt đầu'}
            </button>
          )}
        </div>
      </div>
      <div className="visuals">
        <article className="card view">
          <div className="bar row">
            <h2>
              <Box />
              Mô hình 3D
            </h2>
            <button className="icon" aria-label="Đặt lại góc nhìn" onClick={() => resetView((c) => c + 1)}>
              <Focus />
            </button>
          </div>
          <div className="stage">
            <Model {...shared} resetKey={camera} />
          </div>
          <div className="foot">Kéo để xem các mặt · Chọn viên để theo dõi</div>
        </article>
        <article className="card view">
          <div className="bar row">
            <h2>
              <Orbit />
              Sơ đồ 9 vòng
            </h2>
          </div>
          <div className="stage">
            <Diagram {...shared} hover="" onTurn={(m) => rotate(m + suffix)} outerOnly disabled={finished} />
          </div>
          <div className="foot">Nhấn vòng U, R, F, D, L hoặc B để xoay</div>
        </article>
      </div>
      <section className="card detail">
        <h2>
          <Timer />
          Kết quả trong buổi tập
        </h2>
        <p>
          {results.length
            ? 'Số lượt hoàn thành thế này · ' + results.length
            : 'Chưa có lượt nào cho thế này.'}
          {best.length > 0 && ' · Nhanh nhất khi không dùng gợi ý · ' + seconds(Math.min(...best))}
        </p>
        {results.length > 0 && (
          <div className="timeline">
            {results.slice(0, 5).map((r, i) => (
              <span key={i}>
                {r.time === null ? 'Không bấm giờ' : seconds(r.time)} · {r.moves} nước
                {r.partial ? ' · Một phần' : ''}
                {r.assisted ? ' · Gợi ý' : ''}
              </span>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
