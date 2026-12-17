import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import {
  Box,
  Check,
  CheckCircle2,
  Copy,
  Focus,
  Grid2X2,
  History,
  Info,
  Maximize,
  Minimize,
  Mouse,
  Orbit,
  Pause,
  Play,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Timer,
  Undo2,
  X,
} from 'lucide-react'
import { algorithmPresets, cubeConfig, playbackConfig } from '@/config'
import {
  analyze,
  apply,
  colors,
  faces,
  generateScramble,
  names,
  parse,
  pieces,
  solved,
} from '@/domain/cube'
import { CubeModel, Diagram, Net, axes } from '@/components/cube'
import { IconButton } from '@/components/ui'
import { createCubeSession, useCubePlayback, type CubeSession } from '@/hooks'

const orientations = ['Thuận', 'Nghịch', '180°']

export interface SimulationPageProps {
  session: CubeSession
  setSession: Dispatch<SetStateAction<CubeSession>>
  paused: boolean
  onOpenDiagramInfo: () => void
  onActiveChange?: (active: boolean) => void
}

export function SimulationPage({
  session,
  setSession,
  paused,
  onOpenDiagramInfo,
  onActiveChange,
}: SimulationPageProps) {
  const [mode, setMode] = useState(0)
  const [hover, setHover] = useState('')
  const [expanded, setExpanded] = useState('')
  const [flat, setFlat] = useState(false)
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [copiedHistory, setCopiedHistory] = useState(false)

  const playback = useCubePlayback({
    session,
    setSession,
    onReset: () => {
      setError('')
      setHover('')
    },
  })

  const {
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
  } = playback

  useEffect(() => {
    onActiveChange?.(!!active)
  }, [active, onActiveChange])

  const stats = analyze(state)
  const done = stats.correct === 20

  function runSequence(tokens: string[], title: string) {
    if (busy || !tokens.length) return
    setError('')
    run(tokens, title)
  }

  function rotate(move: string) {
    runSequence([move + ['', "'", '2'][mode]], 'Nước xoay')
  }

  function mix() {
    const moves = generateScramble(cubeConfig.scrambleLength.simulation)
    reset({ ...createCubeSession(apply(state, moves.join(' '))), past: [...past, ...moves] })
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
        paused ||
        e.defaultPrevented ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return
      if (e.key === 'Escape') {
        setExpanded('')
        setSelected(null)
        return
      }
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement) && future.length) {
        e.preventDefault()
        setPlaying((p) => !p)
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
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        setMode(Number(e.key) - 1)
        return
      }
      const key = /^[xyz]$/i.test(e.key) ? e.key.toLowerCase() : e.key.toUpperCase()
      if (Object.hasOwn(names, key)) {
        const mod = e.shiftKey ? "'" : ['', "'", '2'][mode]
        runSequence([key + mod], 'Nước xoay')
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
    <IconButton label={expanded ? 'Thu nhỏ' : 'Phóng to'} onClick={() => setExpanded(expanded ? '' : id)}>
      {expanded ? <Minimize /> : <Maximize />}
    </IconButton>
  )

  return (
    <main className="wrap">
      <div className="title row guide-title">
        <div className="actions">
          <h1>Rubik 3×3</h1>
          <span className={'status ' + (done ? 'complete' : '')} role="status">
            {done ? <CheckCircle2 /> : <RefreshCw />}
            {done ? 'Đã giải' : `${stats.correct}/20 viên đúng`}
          </span>
        </div>
        <div className="actions">
          <button onClick={() => reset()}>
            <RotateCcw />
            Đặt lại
          </button>
          <button className="primary" disabled={busy} onClick={mix}>
            <Shuffle />
            Trộn khối
          </button>
        </div>
      </div>

      <div className="visuals">
        <article className={'card view ' + (expanded === 'model' ? 'expanded' : '')}>
          <div className="row bar">
            <h2>
              <Box />
              Mô hình 3D
            </h2>
            <div className="actions">
              <IconButton label="Đặt lại góc nhìn" onClick={resetCamera}>
                <Focus />
              </IconButton>
              {fullscreen('model')}
            </div>
          </div>
          <div className="stage">
            <CubeModel {...shared} resetKey={cameraKey} />
          </div>
          <div className="foot">
            {selection ? (
              <button onClick={() => setSelected(null)}>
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

        <article className={'card view ' + (expanded === 'diagram' ? 'expanded' : '')}>
          <div className="row bar">
            <h2>
              {flat ? <Grid2X2 /> : <Orbit />}
              {flat ? 'Sơ đồ trải phẳng' : 'Sơ đồ 9 vòng'}
              <IconButton label="Cách đọc sơ đồ" onClick={onOpenDiagramInfo}>
                <Info />
              </IconButton>
            </h2>
            <div className="actions">
              <IconButton label={flat ? 'Xem 9 vòng' : 'Xem hình trải phẳng'} onClick={() => setFlat(!flat)}>
                {flat ? <Orbit /> : <Grid2X2 />}
              </IconButton>
              {fullscreen('diagram')}
            </div>
          </div>
          <div className="stage">
            {flat ? (
              <Net {...shared} />
            ) : (
              <Diagram {...shared} hover={hover} disabled={busy} onTurn={rotate} />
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
      </div>

      <section className="card control">
        <div className="row control-head">
          <h2>
            <SlidersHorizontal />
            Điều khiển
          </h2>
          <div className="actions">
            <label className="speed" title="Tốc độ xoay">
              <Timer />
              <select aria-label="Tốc độ xoay" value={speed} onChange={(e) => setSpeed(+e.target.value)}>
                {playbackConfig.speeds.map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
            </label>
            <div className="divider" />
            <IconButton label="Hoàn tác (Backspace)" disabled={busy || !past.length} onClick={() => step(true)}>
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
                  {colors[m] && <i style={{ background: colors[state[faces.indexOf(m) * 9 + 4]] }} />}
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
                  runSequence(moves, 'Chuỗi xoay')
                  setInput('')
                }
              } catch (err) {
                if (err instanceof Error) setError(err.message)
              }
            }}
          >
            <input
              aria-label="Nhập chuỗi xoay"
              placeholder="Nhập chuỗi xoay, ví dụ R U R' U'"
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                setError('')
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
              onClick={() => runSequence(parse(preset.alg), 'Chuỗi xoay')}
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
              <button
                className="primary"
                disabled={!playing && (!future.length || !!active)}
                onClick={() => setPlaying(!playing)}
              >
                {playing ? <Pause /> : <Play />}
                {playing ? 'Tạm dừng' : 'Phát'}
              </button>
            </div>
            <div className="timeline">
              {[...past.slice(offset), ...future].map((m, i) => (
                <span key={i} className={i < progress ? 'played' : i === progress ? 'next' : ''}>
                  {m}
                </span>
              ))}
            </div>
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
    </main>
  )
}
