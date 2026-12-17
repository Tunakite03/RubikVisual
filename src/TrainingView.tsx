import { useEffect, useRef, useState } from 'react'
import {
  Box,
  Orbit,
  Timer,
  CheckCircle2,
  RotateCcw,
  RotateCw,
  Lightbulb,
  Focus,
  Play,
  Pause,
  Undo2,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Copy,
  Check,
  Maximize,
  Minimize,
  Grid2X2,
  Info,
  X,
  Trophy,
  Trash2,
  Columns2,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react'
import { apply, colors, defaultState, destination, faces, inverse, names, pieces, solved } from './cube'
import { playbackConfig, storageKeys } from './config'
import { drills, goals, meetsGoal, type Drill } from './training'
import { readTraining, randomSelection, trainingUrl } from './trainingUrl'
import Model from './Model'
import { Diagram, Net, axes } from './Diagrams'
import './training.css'

const seconds = (ms: number) => (ms / 1000).toFixed(2) + ' s'
type Result = { drill: string; time: number | null; moves: number; assisted: boolean; partial: boolean }
type Clock = { started: number | null; elapsed: number; partial: boolean }
type ViewMode = 'both' | '3d' | 'diagram'

function loadResults(): Result[] {
  try {
    const raw = localStorage.getItem(storageKeys.trainingResults)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.slice(0, storageKeys.maxTrainingResults) : []
  } catch {
    return []
  }
}

function loadAutoTimer(): boolean {
  try {
    const raw = localStorage.getItem(storageKeys.trainingAutoTimer)
    return raw === null ? true : raw === '1'
  } catch {
    return true
  }
}

function elapsedAt(clock: Clock, now: number) {
  return clock.elapsed + (clock.started === null ? 0 : Math.max(0, now - clock.started))
}

function calcAo5(times: number[]): number | null {
  if (times.length < 5) return null
  const recent = [...times.slice(0, 5)].sort((a, b) => a - b)
  const trimmed = recent.slice(1, 4)
  return trimmed.reduce((sum, t) => sum + t, 0) / trimmed.length
}

function Stopwatch({ clock, finished }: { clock: Clock; finished: boolean }) {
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
      {seconds(elapsedAt(clock, now))}
    </strong>
  )
}

export default function Training({
  paused,
  onOpenDiagramInfo,
}: {
  paused: boolean
  onOpenDiagramInfo?: () => void
}) {
  const [session, setSession] = useState(() => readTraining(new URL(location.href)))
  const [round, restart] = useState(0)
  const [results, save] = useState<Result[]>(loadResults)
  const [showSetup, setShowSetup] = useState(false)
  const [copied, setCopied] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('both')
  const [autoTimer, setAutoTimer] = useState<boolean>(loadAutoTimer)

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

  useEffect(() => {
    try {
      localStorage.setItem(storageKeys.trainingResults, JSON.stringify(results.slice(0, storageKeys.maxTrainingResults)))
    } catch {
      // Ignore storage quota errors
    }
  }, [results])

  function toggleAutoTimer() {
    setAutoTimer((prev) => {
      const next = !prev
      try {
        localStorage.setItem(storageKeys.trainingAutoTimer, next ? '1' : '0')
      } catch {
        // Ignore
      }
      return next
    })
  }

  const { index } = session
  const drill = session.custom ?? drills[index]
  const full = drill.stage === 'Full'
  const setup = drill.setup ?? inverse(drill.algorithm)
  const group = drills.filter((d) => d.stage === drill.stage)
  const groupPos = session.custom ? -1 : group.indexOf(drill)

  function selectExercise(next: typeof session) {
    const url = trainingUrl(new URL(location.href), next)
    if (url.href !== location.href) history.pushState(history.state, '', url)
    setSession(next)
    setCopied(false)
    restart((r) => r + 1)
  }

  function change(nextIndex: number) {
    selectExercise({ index: nextIndex })
  }

  function stepCase(delta: number) {
    if (full || !group.length) return
    const currentPos = groupPos >= 0 ? groupPos : 0
    const nextPos = (currentPos + delta + group.length) % group.length
    change(drills.indexOf(group[nextPos]))
  }

  function random() {
    selectExercise(randomSelection(drill.stage, drill))
  }

  function copySetup() {
    navigator.clipboard?.writeText(setup).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    })
  }

  const id = drill.stage + ' ' + (drill.setup ?? drill.title)
  const drillResults = results.filter((r) => r.drill === id)

  return (
    <main className="wrap training">
      <Practice
        key={round}
        id={id}
        drill={drill}
        setup={setup}
        paused={paused}
        results={drillResults}
        viewMode={viewMode}
        onViewMode={setViewMode}
        autoTimer={autoTimer}
        onToggleAutoTimer={toggleAutoTimer}
        onOpenDiagramInfo={onOpenDiagramInfo}
        onClearResults={() => save((prev) => prev.filter((r) => r.drill !== id))}
        record={(r) => save((prev) => [r, ...prev].slice(0, storageKeys.maxTrainingResults))}
        restart={() => restart((r) => r + 1)}
        next={session.custom ? random : () => stepCase(1)}
      >
        <div className="training-top-row">
          <div className="training-stages">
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
              <div className="case-stepper">
                <button
                  className="icon"
                  title="Thế trước"
                  aria-label="Thế trước"
                  onClick={() => stepCase(-1)}
                >
                  <ChevronLeft />
                </button>
                <div className="select-wrap">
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
                  <ChevronDown />
                </div>
                <button
                  className="icon"
                  title="Thế tiếp theo"
                  aria-label="Thế tiếp theo"
                  onClick={() => stepCase(1)}
                >
                  <ChevronRight />
                </button>
              </div>
            )}
          </div>

          <div className="training-quick-actions">
            <button
              className="setup-trigger"
              aria-expanded={showSetup}
              aria-controls="setup-moves"
              onClick={() => setShowSetup((value) => !value)}
              title={full ? 'Xem chuỗi trộn trên Rubik thật' : 'Xem chuỗi tạo thế trên Rubik thật'}
            >
              <SlidersHorizontal />
              {showSetup ? 'Ẩn thế trộn' : 'Thế trộn'}
            </button>
            <button onClick={() => restart((r) => r + 1)} title="Đặt lại lượt hiện tại">
              <RotateCcw />
              Làm lại
            </button>
            <button onClick={random} className="primary" title="Tạo thế mới trong nhóm đang chọn">
              <Shuffle />
              {full ? 'Trộn lại' : 'Ngẫu nhiên'}
            </button>
          </div>
        </div>

        {showSetup && (
          <div id="setup-moves" className="setup-drawer" aria-live="polite">
            <span className="setup-drawer-label">{full ? 'Trộn trên Rubik thật' : 'Tạo thế trên Rubik thật'}</span>
            <code className="setup-moves-code">{setup}</code>
            <button className="copy-btn" onClick={copySetup}>
              {copied ? <Check /> : <Copy />}
              {copied ? 'Đã chép' : 'Chép'}
            </button>
          </div>
        )}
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
  viewMode: ViewMode
  onViewMode: (m: ViewMode) => void
  autoTimer: boolean
  onToggleAutoTimer: () => void
  onOpenDiagramInfo?: () => void
  onClearResults: () => void
  record: (r: Result) => void
  restart: () => void
  next: () => void
  children: React.ReactNode
}

function Practice({
  id: drillId,
  drill,
  setup,
  paused,
  results,
  viewMode,
  onViewMode,
  autoTimer,
  onToggleAutoTimer,
  onOpenDiagramInfo,
  onClearResults,
  record,
  restart,
  next,
  children,
}: Props) {
  const full = drill.stage === 'Full'
  const [state, setState] = useState(() => apply(defaultState, setup))
  const [past, setPast] = useState<string[]>([])
  const [queue, setQueue] = useState<{ move: string; back: boolean; at: number }[]>([])
  const [hint, reveal] = useState(false)
  const [selection, select] = useState<number | null>(null)
  const [hover, setHover] = useState('')
  const [camera, resetView] = useState(0)
  const [expanded, expand] = useState('')
  const [flat, setFlat] = useState(false)
  const [clock, setClock] = useState<Clock>({ started: null, elapsed: 0, partial: false })
  const clockRef = useRef(clock)
  clockRef.current = clock
  const [finished, finish] = useState(false)
  const [isNewPB, setIsNewPB] = useState(false)
  const [suffix, direction] = useState('')
  const [attempts, count] = useState(0)
  const active = queue[0]
  const running = clock.started !== null
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches
    ? playbackConfig.reducedMotionMs
    : playbackConfig.trainingTurnMs

  const validTimes = results.flatMap((r) => (r.time !== null && !r.assisted && !r.partial ? [r.time] : []))
  const bestTime = validTimes.length > 0 ? Math.min(...validTimes) : null
  const ao5 = calcAo5(validTimes)
  const avgMoves = results.length > 0 ? (results.reduce((s, r) => s + r.moves, 0) / results.length).toFixed(1) : null

  function toggleTimer() {
    if (finished || active) return
    const now = performance.now()
    if (running) {
      const nextClock = { started: null, elapsed: elapsedAt(clockRef.current, now), partial: true }
      clockRef.current = nextClock
      setClock(nextClock)
    } else {
      const nextClock = { ...clockRef.current, started: now, partial: clockRef.current.partial || attempts > 0 }
      clockRef.current = nextClock
      setClock(nextClock)
    }
  }

  function rotate(move: string, back = false) {
    if (finished) return
    const now = performance.now()
    if (
      autoTimer &&
      !back &&
      clockRef.current.started === null &&
      clockRef.current.elapsed === 0 &&
      attempts === 0 &&
      queue.length === 0
    ) {
      const nextClock = { started: now, elapsed: 0, partial: false }
      clockRef.current = nextClock
      setClock(nextClock)
    }
    const input = { move, back, at: now }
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
        const currentClock = clockRef.current
        const wasRunning = currentClock.started !== null
        const rawElapsed = elapsedAt(currentClock, at)
        const elapsed =
          wasRunning && rawElapsed <= 0
            ? Math.max(10, performance.now() - (currentClock.started ?? performance.now()))
            : rawElapsed
        const recordedTime = wasRunning || currentClock.elapsed > 0 ? elapsed : null
        const qualifiesPB = recordedTime !== null && !hint && !currentClock.partial
        if (qualifiesPB && (bestTime === null || recordedTime < bestTime)) {
          setIsNewPB(true)
        }
        finish(true)
        const stoppedClock = { ...currentClock, started: null, elapsed }
        clockRef.current = stoppedClock
        setClock(stoppedClock)
        record({
          drill: drillId,
          time: recordedTime,
          moves: attempts + 1,
          assisted: hint,
          partial: currentClock.partial,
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
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLInputElement
      )
        return
      if (e.key === 'Escape') {
        if (expanded) expand('')
        else if (selection !== null) select(null)
        return
      }
      if (e.key === 'Enter' && finished) {
        e.preventDefault()
        next()
        return
      }
      if (e.code === 'Space' && !finished) {
        e.preventDefault()
        toggleTimer()
        return
      }
      if (e.key === 'Backspace' && !finished && !active && past.length > 0) {
        e.preventDefault()
        rotate(inverse(past[past.length - 1]), true)
        return
      }
      if (e.key === '1') {
        direction('')
        return
      }
      if (e.key === '2') {
        direction("'")
        return
      }
      if (e.key === '3') {
        direction('2')
        return
      }
      if (/^h$/i.test(e.key) && !finished && !active) {
        reveal((v) => !v)
        return
      }
      if (/^[rludfb]$/i.test(e.key)) {
        const mod = e.shiftKey ? "'" : suffix
        rotate(e.key.toUpperCase() + mod)
      }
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

  const selectionText =
    selection === null
      ? ''
      : ['', 'Tâm', 'Cạnh', 'Góc'][pieces[selection].length] +
        ' ' +
        pieces[selection].map((i) => solved[i]).join('') +
        ' · ' +
        pieces[selection].map((i) => solved[i] + ((i % 9) + 1)).join(' / ')

  const statusBadge = finished
    ? { label: 'Hoàn thành', tone: 'complete' }
    : running
      ? { label: 'Đang bấm giờ', tone: '' }
      : clock.elapsed > 0
        ? { label: 'Tạm dừng · Không tính kỷ lục', tone: 'warn' }
        : attempts > 0
          ? { label: 'Tập tự do', tone: 'neutral' }
          : autoTimer
            ? { label: 'Xoay để bắt đầu bấm giờ', tone: 'neutral' }
            : { label: 'Sẵn sàng · Nhấn Space để bấm giờ', tone: 'neutral' }

  const showModel = viewMode === 'both' || viewMode === '3d'
  const showDiagram = viewMode === 'both' || viewMode === 'diagram'

  return (
    <>
      <section className="card training-toolbar">
        {children}
        <div className="training-goal-row">
          <div className="training-goal-info" aria-live="polite">
            <span className={'status ' + statusBadge.tone}>
              {finished ? <CheckCircle2 /> : <Timer />}
              {statusBadge.label}
            </span>
            <span className="training-goal-text">{goals[drill.stage]}</span>
          </div>

          <div className="training-goal-meta">
            <span className="move-counter">{attempts} nước</span>
            <div className="seg view-mode-seg" role="group" aria-label="Bố cục hiển thị">
              <button
                aria-pressed={viewMode === 'both'}
                title="Hiển thị song song 3D và sơ đồ"
                onClick={() => onViewMode('both')}
              >
                <Columns2 />
                Song song
              </button>
              <button aria-pressed={viewMode === '3d'} title="Chỉ hiển thị mô hình 3D" onClick={() => onViewMode('3d')}>
                <Box />
                3D
              </button>
              <button
                aria-pressed={viewMode === 'diagram'}
                title="Chỉ hiển thị sơ đồ"
                onClick={() => onViewMode('diagram')}
              >
                <Orbit />
                Sơ đồ
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className={'visuals' + (viewMode !== 'both' ? ' single' : '')}>
        {showModel && (
          <article className={'card view' + (expanded === 'model' ? ' expanded' : '')}>
            <div className="bar row">
              <h2>
                <Box />
                Mô hình 3D
              </h2>
              <div className="actions">
                <button className="icon" title="Đặt lại góc nhìn" aria-label="Đặt lại góc nhìn" onClick={() => resetView((c) => c + 1)}>
                  <Focus />
                </button>
                <button
                  className="icon"
                  title={expanded === 'model' ? 'Thu nhỏ' : 'Phóng to'}
                  aria-label={expanded === 'model' ? 'Thu nhỏ' : 'Phóng to'}
                  onClick={() => expand(expanded === 'model' ? '' : 'model')}
                >
                  {expanded === 'model' ? <Minimize /> : <Maximize />}
                </button>
              </div>
            </div>
            <div className="stage">
              <Model {...shared} resetKey={camera} />
            </div>
            <div className="foot">
              {selectionText ? (
                <button onClick={() => select(null)}>
                  {selectionText}
                  <X />
                </button>
              ) : (
                'Kéo để xoay góc nhìn · Nhấn viên để theo dõi'
              )}
            </div>
          </article>
        )}

        {showDiagram && (
          <article className={'card view' + (expanded === 'diagram' ? ' expanded' : '')}>
            <div className="bar row">
              <h2>
                {flat ? <Grid2X2 /> : <Orbit />}
                {flat ? 'Sơ đồ trải phẳng' : 'Sơ đồ 9 vòng'}
                {!flat && onOpenDiagramInfo && (
                  <button className="icon" title="Cách đọc sơ đồ" aria-label="Cách đọc sơ đồ" onClick={onOpenDiagramInfo}>
                    <Info />
                  </button>
                )}
              </h2>
              <div className="actions">
                <button
                  className="icon"
                  title={flat ? 'Xem 9 vòng' : 'Xem hình trải phẳng'}
                  aria-label={flat ? 'Xem 9 vòng' : 'Xem hình trải phẳng'}
                  onClick={() => setFlat((v) => !v)}
                >
                  {flat ? <Orbit /> : <Grid2X2 />}
                </button>
                <button
                  className="icon"
                  title={expanded === 'diagram' ? 'Thu nhỏ' : 'Phóng to'}
                  aria-label={expanded === 'diagram' ? 'Thu nhỏ' : 'Phóng to'}
                  onClick={() => expand(expanded === 'diagram' ? '' : 'diagram')}
                >
                  {expanded === 'diagram' ? <Minimize /> : <Maximize />}
                </button>
              </div>
            </div>
            <div className="stage">
              {flat ? (
                <Net {...shared} />
              ) : (
                <Diagram {...shared} hover={hover} onTurn={(m) => rotate(m + suffix)} outerOnly disabled={finished} />
              )}
            </div>
            <div className="foot legend">
              {flat
                ? 'U trên · D dưới · F trước · B sau · R phải · L trái'
                : [0, 1, 2].map((i) => (
                    <span key={i}>
                      <i style={{ background: axes[i] }} />
                      Trục {'XYZ'[i]}
                    </span>
                  ))}
            </div>
          </article>
        )}
      </div>

      {finished && (
        <section className="training-banner is-complete" aria-live="polite">
          <div className="training-banner-body">
            <div className="training-banner-title">
              <CheckCircle2 />
              <span>
                Hoàn thành {full ? 'cả khối' : drill.stage} sau {attempts} nước
                {clock.elapsed > 0 ? ' · ' + seconds(clock.elapsed) : ' · Không bấm giờ'}
              </span>
              {isNewPB && (
                <span className="pb-badge">
                  <Trophy />
                  Kỷ lục mới
                </span>
              )}
              <code className="alg-pill">{drill.algorithm}</code>
            </div>
            <p className="training-banner-tip">{drill.tip}</p>
          </div>
          <div className="actions">
            <button onClick={restart}>
              <RotateCcw />
              Lặp lại
            </button>
            <button className="success-btn" onClick={next} title="Phím Enter">
              {full ? 'Trộn lượt mới' : 'Bài tiếp theo'}
              <ArrowRight />
            </button>
          </div>
        </section>
      )}

      {!finished && hint && (
        <section className="training-banner is-hint" aria-live="polite">
          <div className="training-banner-body">
            <div className="training-banner-title">
              <Lightbulb />
              <span>Lời giải mẫu từ thế ban đầu</span>
              <code className="alg-pill">{drill.algorithm}</code>
            </div>
            <p className="training-banner-tip">{drill.tip}</p>
          </div>
          <button className="icon" aria-label="Ẩn gợi ý" onClick={() => reveal(false)}>
            <X />
          </button>
        </section>
      )}

      <div className="card practice-dock" aria-label="Điều khiển luyện tập" role="group">
        <div className="seg" role="group" aria-label="Chiều xoay">
          {[
            { name: 'Thuận', val: '', icon: <RotateCw /> },
            { name: 'Nghịch', val: "'", icon: <RotateCcw /> },
            { name: '180°', val: '2', icon: null },
          ].map((item, idx) => (
            <button
              key={item.name}
              aria-pressed={suffix === item.val}
              title={`Chiều ${item.name} (phím ${idx + 1})`}
              onClick={() => direction(item.val)}
            >
              {item.icon}
              {item.name}
            </button>
          ))}
        </div>

        <div className="dock-moves">
          {[...faces].map((m) => (
            <button
              key={m}
              disabled={finished}
              title={`${names[m]} (${m}${suffix})`}
              onMouseEnter={() => setHover(m)}
              onMouseLeave={() => setHover('')}
              onBlur={() => setHover('')}
              onClick={() => rotate(m + suffix)}
            >
              <i className="face-dot" style={{ background: colors[state[faces.indexOf(m) * 9 + 4]] }} />
              {m}
              {suffix === "'" ? '′' : suffix}
            </button>
          ))}
          <button
            className="undo-btn"
            aria-label="Hoàn tác"
            title="Hoàn tác (Backspace)"
            disabled={!!active || finished || !past.length}
            onClick={() => rotate(inverse(past[past.length - 1]), true)}
          >
            <Undo2 />
          </button>
        </div>

        {!finished && (
          <button
            className={'hint-button' + (hint ? ' active' : '')}
            title="Xem lời giải mẫu (phím H)"
            disabled={!!active}
            onClick={() => reveal((v) => !v)}
          >
            <Lightbulb />
            <span>Gợi ý</span>
          </button>
        )}

        <div className="timer-cluster">
          {!finished && (
            <button
              className="auto-timer-toggle"
              aria-pressed={autoTimer}
              title="Tự động bấm giờ ngay khi xoay nước đầu tiên"
              onClick={onToggleAutoTimer}
            >
              <Timer />
              <span>Tự bấm giờ</span>
            </button>
          )}
          <Stopwatch clock={clock} finished={finished} />
          {finished ? (
            <button className="primary timer-cta" onClick={next} title="Phím Enter">
              {full ? 'Trộn mới' : 'Tiếp theo'}
              <ArrowRight />
            </button>
          ) : (
            <button className="primary timer-cta" disabled={!!active} onClick={toggleTimer} title="Phím Space">
              {running ? <Pause /> : <Play />}
              {running ? 'Tạm dừng' : clock.elapsed > 0 ? 'Tiếp tục' : 'Bắt đầu'}
            </button>
          )}
        </div>
      </div>

      <div className="training-footer-grid">
        {past.length > 0 && (
          <section className="card training-moves-strip">
            <span className="setup-drawer-label">Đã xoay ({past.length})</span>
            <div className="timeline">
              {past.map((m, i) => (
                <span key={i}>{m}</span>
              ))}
            </div>
          </section>
        )}

        <section className="card stats-card">
          <div className="row">
            <h2>
              <Trophy />
              Thống kê thế tập này
            </h2>
            {results.length > 0 && (
              <button className="copy-btn" onClick={onClearResults} title="Xóa lịch sử của thế tập này">
                <Trash2 />
                Xóa lịch sử
              </button>
            )}
          </div>

          <div className="stats-summary">
            <div className="stat-tile">
              <span>Lượt hoàn thành</span>
              <strong>{results.length}</strong>
            </div>
            <div className="stat-tile">
              <span>Nhanh nhất (PB)</span>
              <strong className={bestTime !== null ? 'is-pb' : ''}>
                {bestTime !== null ? seconds(bestTime) : '—'}
              </strong>
            </div>
            <div className="stat-tile">
              <span>Trung bình 5 (Ao5)</span>
              <strong>{ao5 !== null ? seconds(ao5) : '—'}</strong>
            </div>
            <div className="stat-tile">
              <span>Số nước TB</span>
              <strong>{avgMoves !== null ? avgMoves : '—'}</strong>
            </div>
          </div>

          {results.length > 0 && (
            <div className="results-list">
              {results.slice(0, 12).map((r, i) => {
                const isBest =
                  bestTime !== null && r.time === bestTime && !r.assisted && !r.partial
                return (
                  <span key={i} className={'result-chip' + (isBest ? ' is-best' : '')}>
                    <b>{r.time === null ? 'Tự do' : seconds(r.time)}</b>
                    <small>
                      {r.moves} nước
                      {r.partial ? ' · 1 phần' : ''}
                      {r.assisted ? ' · Gợi ý' : ''}
                    </small>
                  </span>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
