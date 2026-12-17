import { useState, useEffect, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Box,
  BookOpen,
  Keyboard,
  Moon,
  Sun,
  Shuffle,
  RotateCcw,
  Target,
  Maximize,
  Minimize,
  Orbit,
  Info,
  SlidersHorizontal,
  Undo2,
  Redo2,
  Play,
  Pause,
  StepForward,
  StepBack,
  X,
  CheckCircle2,
  History,
  Grid2X2,
  Mouse,
  RotateCw,
  Timer,
  RefreshCw,
  Focus,
  Copy,
  Check,
} from 'lucide-react'
import '@fontsource-variable/inter'
import './style.css'
import Model from './Model'
import { Diagram, Net, axes } from './Diagrams'
import {
  apply,
  analyze,
  colors,
  defaultFaceColorName,
  defaultState,
  destination,
  faces,
  inverse,
  names,
  parse,
  pieces,
  solved,
} from './cube'
import { algorithmPresets, cubeConfig, playbackConfig, storageKeys } from './config'
import { lessons } from './lessons'
import ColorGuide from './ColorGuide'
import Training from './TrainingView'
import { trainingUrl } from './trainingUrl'

const pages = ['Mô phỏng', 'Hướng dẫn giải', 'Huấn luyện']
const pageIcons = [Box, BookOpen, Target]
const speeds = playbackConfig.speeds
const orientations = ['Thuận', 'Nghịch', '180°']

function loadTheme(): boolean {
  try {
    const saved = localStorage.getItem(storageKeys.theme)
    if (saved === 'dark') return true
    if (saved === 'light') return false
  } catch {
    // Ignore storage errors
  }
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches
}

const newSession = (state = defaultState, future: string[] = [], label = '') => ({
  state,
  past: [] as string[],
  future,
  label,
  offset: 0,
})
type Session = ReturnType<typeof newSession>
function scramble() {
  const moves: string[] = []
  while (moves.length < cubeConfig.scrambleLength.simulation) {
    const f = faces[Math.floor(Math.random() * 6)]
    if (moves.at(-1)?.[0] !== f) moves.push(f + ['', "'", '2'][Math.floor(Math.random() * 3)])
  }
  return moves
}
function demo(i: number) {
  const algorithm = lessons[i].algorithm
  return newSession(apply(defaultState, inverse(algorithm)), parse(algorithm), 'Ví dụ')
}
function IconButton({
  label,
  children,
  onClick,
  disabled = false,
}: {
  label: string
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button className="icon" title={label} aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )
}
function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <section>
        <div className="row">
          <h2>{title}</h2>
          <IconButton label="Đóng" onClick={close}>
            <X />
          </IconButton>
        </div>
        {children}
      </section>
    </dialog>
  )
}
function App() {
  const header = useRef<HTMLElement>(null)
  useEffect(() => {
    const syncHeader = () => header.current?.classList.toggle('compact', window.scrollY > 16)
    syncHeader()
    window.addEventListener('scroll', syncHeader, { passive: true })
    return () => window.removeEventListener('scroll', syncHeader)
  }, [])
  const [page, setPage] = useState(() => (location.hash === '#huan-luyen' ? 2 : 0)),
    [lesson, setLesson] = useState(0)
  const [work, setWork] = useState(newSession()),
    [sample, setSample] = useState(() => demo(0))
  const simulation = page === 0
  const learn = page === 1
  const [theory, setTheory] = useState(false)
  const [painted, setPainted] = useState(defaultState)
  const colorGuide = learn && !theory
  const [showRings, setShowRings] = useState(false)
  const { state, past, future, label, offset } = learn ? sample : work
  const progress = past.length - offset
  const update = learn ? setSample : setWork
  const [active, start] = useState<{ move: string; back: boolean; duration: number } | null>(null)
  const [playing, play] = useState(false),
    [speed, setSpeed] = useState<number>(playbackConfig.defaultSpeed),
    [mode, setMode] = useState(0)
  const [selected, select] = useState<number | null>(null),
    [hover, setHover] = useState('')
  const [modal, show] = useState(''),
    [expanded, expand] = useState(''),
    [flat, setFlat] = useState(false)
  const [dark, setDark] = useState<boolean>(loadTheme),
    [camera, resetCamera] = useState(0)
  const [input, setInput] = useState(''),
    [error, report] = useState(''),
    [copiedHistory, setCopiedHistory] = useState(false)

  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem(storageKeys.theme, dark ? 'dark' : 'light')
    } catch {
      // Ignore storage errors
    }
  }, [dark])

  const stats = analyze(state),
    done = stats.correct === 20,
    busy = !!active || playing
  const current = lessons[lesson]
  const pick = (i: number) => {
    if (!busy) select(selected === i ? null : i)
  }
  function reset(next: Session = newSession()) {
    play(false)
    start(null)
    select(null)
    report('')
    if (learn) setSample(next)
    else setWork(next)
    resetCamera((c) => c + 1)
    setHover('')
  }
  function navigate(i: number, write = true) {
    if (active) return
    play(false)
    select(null)
    setShowRings(false)
    setPage(i)
    if (write && page !== i && (page === 2 || i === 2)) {
      const url = new URL(location.href)
      if (i === 2) {
        history.replaceState({ ...history.state, page }, '', url)
        url.hash = 'huan-luyen'
        history.pushState({ page: i }, '', url)
      } else history.pushState({ page: i }, '', trainingUrl(url))
    }
    report('')
    expand('')
    setHover('')
    if (i !== page) resetCamera((c) => c + 1)
  }
  useEffect(() => {
    const openTraining = () => {
      if (location.hash === '#huan-luyen' && page !== 2) navigate(2, false)
      else if (location.hash !== '#huan-luyen' && page === 2)
        navigate(history.state?.page === 1 ? 1 : 0, false)
    }
    window.addEventListener('popstate', openTraining)
    window.addEventListener('hashchange', openTraining)
    openTraining()
    return () => {
      window.removeEventListener('popstate', openTraining)
      window.removeEventListener('hashchange', openTraining)
    }
  }, [page, active])
  function run(tokens: string[], title: string) {
    if (!simulation || busy || !tokens.length) return
    report('')
    update((s) => ({ ...s, future: tokens, label: title, offset: s.past.length }))
    play(true)
  }
  function step(back = false) {
    const m = back ? past.at(-1) : future[0]
    if (!m || active) return
    start({
      move: back ? inverse(m) : m,
      back,
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? playbackConfig.reducedMotionMs
        : Math.round(playbackConfig.simulationTurnMs / speed),
    })
  }
  function rotate(m: string) {
    run([m + ['', "'", '2'][mode]], 'Nước xoay')
  }
  useEffect(() => {
    if (active) {
      const { move, back, duration } = active
      const id = setTimeout(() => {
        update((s) => ({
          ...s,
          state: apply(s.state, move),
          ...(back && s.past.length <= s.offset ? { label: '', offset: 0 } : {}),
          past: back ? s.past.slice(0, -1) : [...s.past, move],
          future: back ? [inverse(move), ...s.future] : s.future.slice(1),
        }))
        select((i) => (i === null ? null : destination(i, move)))
        start(null)
      }, duration)
      return () => clearTimeout(id)
    }
  }, [active, update])
  useEffect(() => {
    if (active || !playing) return
    if (!future.length) {
      play(false)
      return
    }
    const id = setTimeout(() => step(), label === 'Nước xoay' ? 0 : playbackConfig.simulationStepDelayMs / speed)
    return () => clearTimeout(id)
  }, [active, playing, future, speed, update, label])
  function mix() {
    const moves = scramble()
    reset({ ...newSession(apply(state, moves.join(' '))), past: [...past, ...moves] })
  }
  function togglePanel(id: string) {
    expand(expanded ? '' : id)
  }
  function copyHistory() {
    navigator.clipboard?.writeText(past.join(' ')).then(() => {
      setCopiedHistory(true)
      setTimeout(() => setCopiedHistory(false), 1600)
    })
  }
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (
        page === 2 ||
        colorGuide ||
        e.defaultPrevented ||
        modal ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return
      if (e.key === 'Escape') {
        expand('')
        select(null)
        return
      }
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement) && future.length) {
        e.preventDefault()
        play((p) => !p)
        return
      }
      if (busy) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        step(e.key === 'ArrowLeft')
        return
      }
      if (e.key === 'Backspace' && past.length) {
        e.preventDefault()
        step(true)
        return
      }
      if (simulation && (e.key === '1' || e.key === '2' || e.key === '3')) {
        setMode(Number(e.key) - 1)
        return
      }
      const key = /^[xyz]$/i.test(e.key) ? e.key.toLowerCase() : e.key.toUpperCase()
      if (simulation && Object.hasOwn(names, key)) {
        const mod = e.shiftKey ? "'" : ['', "'", '2'][mode]
        run([key + mod], 'Nước xoay')
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })
  const shared = {
    state,
    selected,
    onSelect: pick,
    move: active?.move ?? null,
    duration: active?.duration ?? 0,
  }
  const selection =
    selected === null
      ? ''
      : ['', 'Tâm', 'Cạnh', 'Góc'][pieces[selected].length] +
        ' ' +
        pieces[selected].map((i) => solved[i]).join('') +
        ' · ' +
        pieces[selected].map((i) => solved[i] + ((i % 9) + 1)).join(' / ')
  const fullscreen = (id: string) => (
    <IconButton label={expanded ? 'Thu nhỏ' : 'Phóng to'} onClick={() => togglePanel(id)}>
      {expanded ? <Minimize /> : <Maximize />}
    </IconButton>
  )
  const speedControl = (
    <label className="speed" title="Tốc độ xoay">
      <Timer />
      <select aria-label="Tốc độ xoay" value={speed} onChange={(e) => setSpeed(+e.target.value)}>
        {speeds.map((s) => (
          <option key={s} value={s}>
            {s}×
          </option>
        ))}
      </select>
    </label>
  )
  const playButton = (
    <button
      className="primary"
      disabled={!playing && (!future.length || !!active)}
      onClick={() => play(!playing)}
    >
      {playing ? <Pause /> : <Play />}
      {playing ? 'Tạm dừng' : 'Phát'}
    </button>
  )
  const playback = (
    <div className="actions">
      <IconButton label="Lùi một nước" disabled={busy || !past.length} onClick={() => step(true)}>
        <StepBack />
      </IconButton>
      {playButton}
      <IconButton label="Tiến một nước" disabled={busy || !future.length} onClick={() => step()}>
        <StepForward />
      </IconButton>
      {speedControl}
    </div>
  )
  const timeline = (
    <div className="timeline">
      {[...past.slice(offset), ...future].map((m, i) => (
        <span key={i} className={i < progress ? 'played' : i === progress ? 'next' : ''}>
          {m}
        </span>
      ))}
    </div>
  )
  const useNet = simulation && flat
  const viewSwitch = (
    <IconButton
      label={showRings ? 'Xem mô hình 3D' : 'Xem sơ đồ 9 vòng'}
      onClick={() => setShowRings(!showRings)}
    >
      {showRings ? <Box /> : <Orbit />}
    </IconButton>
  )
  const modelView = (
    <article className={'card view ' + (expanded === 'model' ? 'expanded' : '')}>
      <div className="row bar">
        <h2>
          <Box />
          Mô hình 3D
        </h2>
        <div className="actions">
          <IconButton label="Đặt lại góc nhìn" onClick={() => resetCamera((c) => c + 1)}>
            <Focus />
          </IconButton>
          {fullscreen('model')}
        </div>
      </div>
      <div className="stage">
        <Model {...shared} resetKey={camera} />
      </div>
      <div className="foot">
        {selection ? (
          <button onClick={() => select(null)}>
            {selection}
            <X />
          </button>
        ) : (
          <>
            <Mouse />
            Kéo để xoay góc nhìn
            <span className="bullet" />
            Nhấn để chọn viên
          </>
        )}
      </div>
    </article>
  )
  const ringView = (
    <article className={'card view ' + (expanded === 'diagram' ? 'expanded' : '')}>
      <div className="row bar">
        <h2>
          {useNet ? <Grid2X2 /> : <Orbit />}
          {useNet ? 'Sơ đồ trải phẳng' : 'Sơ đồ 9 vòng'}
          <IconButton label="Cách đọc sơ đồ" onClick={() => show('Cách đọc sơ đồ')}>
            <Info />
          </IconButton>
        </h2>
        <div className="actions">
          {simulation && (
            <IconButton label={flat ? 'Xem 9 vòng' : 'Xem hình trải phẳng'} onClick={() => setFlat(!flat)}>
              {flat ? <Orbit /> : <Grid2X2 />}
            </IconButton>
          )}
          {fullscreen('diagram')}
        </div>
      </div>
      <div className="stage">
        {useNet ? (
          <Net {...shared} />
        ) : (
          <Diagram {...shared} hover={hover} disabled={busy} onTurn={simulation ? rotate : undefined} />
        )}
      </div>
      <div className="foot legend">
        {useNet
          ? 'U trên · D dưới · F trước · B sau · R phải · L trái'
          : [0, 1, 2].map((i) => (
              <span key={i}>
                <i style={{ background: axes[i] }} />
                Trục {'XYZ'[i]}
              </span>
            ))}
      </div>
    </article>
  )
  return (
    <div className={dark ? 'app dark' : 'app'}>
      <header ref={header}>
        <div className="wrap top">
          <div className="brand">
            <img src="./cube.svg" alt="" />
            Rubik<span>Lab</span>
          </div>
          <nav aria-label="Điều hướng chính">
            {pages.map((p, i) => {
              const Icon = pageIcons[i]
              return (
                <button
                  key={p}
                  disabled={!!active}
                  aria-current={page === i ? 'page' : undefined}
                  onClick={() => navigate(i)}
                >
                  <Icon />
                  {p}
                </button>
              )
            })}
          </nav>
          <div className="actions tools">
            <button className="shortcut" aria-label="Phím tắt" onClick={() => show('Phím tắt')}>
              <Keyboard />
              <span>Phím tắt</span>
            </button>
            <div className="divider" />
            <IconButton label={dark ? 'Giao diện sáng' : 'Giao diện tối'} onClick={() => setDark(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </IconButton>
          </div>
        </div>
      </header>
      {page === 2 ? (
        <Training paused={!!modal} onOpenDiagramInfo={() => show('Cách đọc sơ đồ')} />
      ) : (
        <main className="wrap">
          <div className="title row guide-title">
            <div className="actions">
              <h1>{simulation ? 'Rubik 3×3' : pages[page]}</h1>
              {!learn && (
                <span className={'status ' + (done ? 'complete' : '')} role="status">
                  {done ? <CheckCircle2 /> : <RefreshCw />}
                  {done ? 'Đã giải' : `${stats.correct}/20 viên đúng`}
                </span>
              )}
            </div>
            <div className="actions">
              {simulation ? (
                <>
                  <button onClick={() => reset()}>
                    <RotateCcw />
                    Đặt lại
                  </button>
                  <button className="primary" disabled={busy} onClick={mix}>
                    <Shuffle />
                    Trộn khối
                  </button>
                </>
              ) : (
                <>
                  <div className="seg" role="group" aria-label="Kiểu hướng dẫn">
                    <button
                      aria-pressed={!theory}
                      disabled={!!active}
                      onClick={() => {
                        play(false)
                        setTheory(false)
                      }}
                    >
                      Giải theo màu
                    </button>
                    <button aria-pressed={theory} onClick={() => setTheory(true)}>
                      7 bước cơ bản
                    </button>
                  </div>
                  {theory && (
                    <button onClick={() => reset(demo(lesson))}>
                      <RotateCcw />
                      Làm lại
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
          {colorGuide ? (
            <ColorGuide
              state={painted}
              change={setPainted}
              onOpenDiagramInfo={() => show('Cách đọc sơ đồ')}
            />
          ) : (
            <>
              {learn && (
                <div className="steps">
                  {lessons.map((l, i) => (
                    <button
                      key={i}
                      className={i === lesson ? 'chosen' : ''}
                      aria-pressed={i === lesson}
                      onClick={() => {
                        setLesson(i)
                        reset(demo(i))
                      }}
                    >
                      <b>{i + 1}</b>
                      {l.title}
                    </button>
                  ))}
                </div>
              )}
              <div className="visuals">
                {simulation || !showRings ? modelView : ringView}
                {simulation ? (
                  ringView
                ) : (
                  <section className="card study-panel">
                    <div className="row">
                      <h2>
                        <BookOpen />
                        {lesson + 1}. {current.title}
                      </h2>
                      {viewSwitch}
                    </div>
                    <p>{current.goal}</p>
                    <h3>Cách cầm khối</h3>
                    <p>{current.setup}</p>
                    <div className="example">
                      <div className="row">
                        <h3>Ví dụ</h3>
                        {playback}
                      </div>
                      {timeline}
                    </div>
                    <h3>Cách thực hiện</h3>
                    <p>{current.explanation}</p>
                  </section>
                )}
              </div>
              {simulation && (
                <>
                  <section className="card control">
                    <div className="row control-head">
                      <h2>
                        <SlidersHorizontal />
                        Điều khiển
                      </h2>
                      <div className="actions">
                        {speedControl}
                        <div className="divider" />
                        <IconButton
                          label="Hoàn tác (Backspace)"
                          disabled={busy || !past.length}
                          onClick={() => step(true)}
                        >
                          <Undo2 />
                        </IconButton>
                        <IconButton label="Làm lại" disabled={busy || !future.length} onClick={() => step()}>
                          <Redo2 />
                        </IconButton>
                      </div>
                    </div>
                    <div className="keys">
                      {['RLUDFB', 'MES', 'xyz'].map((group) => (
                        <div key={group}>
                          {[...group].map((m) => (
                            <button
                              key={m}
                              title={names[m]}
                              disabled={busy}
                              onMouseEnter={() => setHover(m)}
                              onMouseLeave={() => setHover('')}
                              onBlur={() => setHover('')}
                              onClick={() => rotate(m)}
                            >
                              {colors[m] && (
                                <i style={{ background: colors[state[faces.indexOf(m) * 9 + 4]] }} />
                              )}
                              {m}
                              {['', '′', '2'][mode]}
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                    <div className="row controlbottom">
                      <div className="seg" role="group" aria-label="Chiều xoay">
                        {orientations.map((s, i) => (
                          <button
                            key={s}
                            aria-pressed={mode === i}
                            title={`Chiều ${s} (phím ${i + 1})`}
                            onClick={() => setMode(i)}
                          >
                            {i === 0 ? <RotateCw /> : i === 1 ? <RotateCcw /> : null}
                            {s}
                          </button>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          try {
                            const moves = parse(input)
                            if (moves.length) {
                              run(moves, 'Chuỗi xoay')
                              setInput('')
                            }
                          } catch (err) {
                            if (err instanceof Error) report(err.message)
                          }
                        }}
                      >
                        <input
                          aria-label="Nhập chuỗi xoay"
                          placeholder="Nhập chuỗi xoay, ví dụ R U R' U'"
                          value={input}
                          onChange={(e) => {
                            setInput(e.target.value)
                            report('')
                          }}
                        />
                        <button disabled={busy || !input.trim()}>
                          <Play />
                          Chạy
                        </button>
                      </form>
                    </div>
                    <div className="presets">
                      <span>Mẫu nhanh:</span>
                      {algorithmPresets.map((preset) => (
                        <button
                          key={preset.name}
                          className="preset-chip"
                          disabled={busy}
                          title={preset.alg}
                          onClick={() => run(parse(preset.alg), 'Chuỗi xoay')}
                        >
                          {preset.name} <code>{preset.alg}</code>
                        </button>
                      ))}
                    </div>
                    {error && (
                      <p role="alert" className="error">
                        {error}
                      </p>
                    )}
                    {label === 'Chuỗi xoay' && future.length > 0 && (
                      <div className="simulation-playback">
                        <div className="row">
                          <strong>
                            Chuỗi xoay · {progress}/{progress + future.length}
                          </strong>
                          {playButton}
                        </div>
                        {timeline}
                      </div>
                    )}
                  </section>
                  {past.length > 0 && (
                    <details className="card history">
                      <summary>
                        <div className="history-head">
                          <span className="actions" style={{ display: 'inline-flex', alignItems: 'center' }}>
                            <History />
                            Lịch sử xoay · {past.length} nước
                          </span>
                          <button
                            type="button"
                            className="copy-btn"
                            onClick={(e) => {
                              e.preventDefault()
                              copyHistory()
                            }}
                          >
                            {copiedHistory ? <Check /> : <Copy />}
                            {copiedHistory ? 'Đã chép' : 'Chép chuỗi'}
                          </button>
                        </div>
                      </summary>
                      <div className="timeline">
                        {past.map((m, i) => (
                          <span key={i}>{m}</span>
                        ))}
                      </div>
                    </details>
                  )}
                </>
              )}
            </>
          )}
        </main>
      )}
      {modal && (
        <Modal title={modal} close={() => show('')}>
          {modal === 'Phím tắt' ? (
            <>
              <div className="kbd-group">
                <h3>Xoay mặt & Chiều xoay</h3>
                <div className="kbd-list">
                  <div className="kbd-row">
                    <span className="kbd-keys">
                      <kbd>R</kbd>
                      <kbd>L</kbd>
                      <kbd>U</kbd>
                      <kbd>D</kbd>
                      <kbd>F</kbd>
                      <kbd>B</kbd>
                    </span>
                    <span>Xoay 6 mặt ngoài</span>
                  </div>
                  <div className="kbd-row">
                    <span className="kbd-keys">
                      <kbd>M</kbd>
                      <kbd>E</kbd>
                      <kbd>S</kbd>
                      <kbd>x</kbd>
                      <kbd>y</kbd>
                      <kbd>z</kbd>
                    </span>
                    <span>Lớp giữa & xoay cả khối (Mô phỏng)</span>
                  </div>
                  <div className="kbd-row">
                    <span className="kbd-keys">
                      <kbd>Shift</kbd> + <kbd>Phím</kbd>
                    </span>
                    <span>Xoay ngược chiều kim đồng hồ (′)</span>
                  </div>
                  <div className="kbd-row">
                    <span className="kbd-keys">
                      <kbd>1</kbd>
                      <kbd>2</kbd>
                      <kbd>3</kbd>
                    </span>
                    <span>Chuyển chiều Thuận / Nghịch / 180°</span>
                  </div>
                </div>
              </div>

              <div className="kbd-group">
                <h3>Huấn luyện & Điều hướng</h3>
                <div className="kbd-list">
                  <div className="kbd-row">
                    <span className="kbd-keys">
                      <kbd>Space</kbd>
                    </span>
                    <span>Bắt đầu / Tạm dừng đồng hồ (hoặc Phát/Dừng)</span>
                  </div>
                  <div className="kbd-row">
                    <span className="kbd-keys">
                      <kbd>Backspace</kbd>
                    </span>
                    <span>Hoàn tác nước vừa xoay</span>
                  </div>
                  <div className="kbd-row">
                    <span className="kbd-keys">
                      <kbd>H</kbd>
                    </span>
                    <span>Bật / Tắt gợi ý lời giải (Huấn luyện)</span>
                  </div>
                  <div className="kbd-row">
                    <span className="kbd-keys">
                      <kbd>Enter</kbd>
                    </span>
                    <span>Chuyển bài tiếp theo sau khi hoàn thành</span>
                  </div>
                  <div className="kbd-row">
                    <span className="kbd-keys">
                      <kbd>←</kbd>
                      <kbd>→</kbd>
                    </span>
                    <span>Lùi / Tiến từng nước (Mô phỏng & Hướng dẫn)</span>
                  </div>
                  <div className="kbd-row">
                    <span className="kbd-keys">
                      <kbd>Esc</kbd>
                    </span>
                    <span>Thu nhỏ toàn màn hình hoặc bỏ chọn viên</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <p>
                Đọc từ trong ra ngoài, trục X gồm R, M, L. Trục Y gồm U, E, D. Trục Z gồm F, S, B. Ba vòng
                trong cùng ứng với ba mặt nhìn thấy ở góc nhìn mặc định.
              </p>
              <p>
                Mỗi cặp vòng khác trục giao nhau ở hai ô thuộc hai mặt đối diện. Điểm gần tâm nhóm vòng còn
                lại hơn thuộc mặt R, U hoặc F. Điểm xa hơn thuộc L, D hoặc B. Với hai nhóm X và Z, cụm trên là
                mặt U (mặc định {defaultFaceColorName('U')}), cụm dưới là mặt D (mặc định{' '}
                {defaultFaceColorName('D')}).
              </p>
              <p>
                Một lượt xoay 90° dịch 12 điểm trên vòng đi ba vị trí. Khi xoay mặt ngoài, tám ô bao quanh tâm
                của mặt đó cũng đổi chỗ.
              </p>
              <p>
                Nhấn đường tròn hoặc chữ trên vòng để xoay lớp đó. Chọn một điểm để tìm các ô cùng viên. Số ô
                từ 1 đến 9 được đọc theo hàng khi nhìn trực diện mỗi mặt. Biểu tượng lưới mở hình trải sáu mặt.
              </p>
            </>
          )}
        </Modal>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
