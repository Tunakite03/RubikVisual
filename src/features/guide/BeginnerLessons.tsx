import { useEffect, useState } from 'react'
import {
  BookOpen,
  Box,
  Focus,
  Info,
  Maximize,
  Minimize,
  Mouse,
  Orbit,
  Pause,
  Play,
  StepBack,
  StepForward,
  Timer,
  X,
} from 'lucide-react'
import { playbackConfig } from '@/config'
import { apply, defaultState, inverse, parse, pieces, solved } from '@/domain/cube'
import { CubeModel, Diagram, axes } from '@/components/cube'
import { IconButton } from '@/components/ui'
import { createCubeSession, useCubePlayback, type CubeSession } from '@/hooks'
import { lessons } from './lessons'

export function createLessonSession(index: number): CubeSession {
  const algorithm = lessons[index].algorithm
  return createCubeSession(apply(defaultState, inverse(algorithm)), parse(algorithm), 'Ví dụ')
}

export interface BeginnerLessonsProps {
  lesson: number
  onSelectLesson: (index: number) => void
  session: CubeSession
  setSession: React.Dispatch<React.SetStateAction<CubeSession>>
  resetSignal: number
  paused: boolean
  onOpenDiagramInfo: () => void
  onActiveChange?: (active: boolean) => void
}

export function BeginnerLessons({
  lesson,
  onSelectLesson,
  session,
  setSession,
  resetSignal,
  paused,
  onOpenDiagramInfo,
  onActiveChange,
}: BeginnerLessonsProps) {
  const [showRings, setShowRings] = useState(false)
  const [expanded, setExpanded] = useState('')

  const playback = useCubePlayback({
    session,
    setSession,
    onReset: () => setExpanded(''),
  })

  const {
    state,
    past,
    future,
    progress,
    offset,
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
    reset,
  } = playback

  useEffect(() => {
    onActiveChange?.(!!active)
  }, [active, onActiveChange])

  useEffect(() => {
    if (resetSignal > 0) reset(createLessonSession(lesson))
  }, [resetSignal])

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
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })

  const current = lessons[lesson]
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
    <>
      <div className="steps">
        {lessons.map((item, i) => (
          <button
            key={item.title}
            className={i === lesson ? 'chosen' : ''}
            aria-pressed={i === lesson}
            onClick={() => {
              onSelectLesson(i)
              reset(createLessonSession(i))
            }}
          >
            <b>{i + 1}</b>
            {item.title}
          </button>
        ))}
      </div>

      <div className="visuals">
        {!showRings ? (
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
        ) : (
          <article className={'card view ' + (expanded === 'diagram' ? 'expanded' : '')}>
            <div className="row bar">
              <h2>
                <Orbit />
                Sơ đồ 9 vòng
                <IconButton label="Cách đọc sơ đồ" onClick={onOpenDiagramInfo}>
                  <Info />
                </IconButton>
              </h2>
              <div className="actions">{fullscreen('diagram')}</div>
            </div>
            <div className="stage">
              <Diagram {...shared} hover="" disabled={busy} />
            </div>
            <div className="foot legend">
              {[0, 1, 2].map((i) => (
                <span key={i}>
                  <i style={{ background: axes[i] }} />
                  Trục {'XYZ'[i]}
                </span>
              ))}
            </div>
          </article>
        )}

        <section className="card study-panel">
          <div className="row">
            <h2>
              <BookOpen />
              {lesson + 1}. {current.title}
            </h2>
            <IconButton
              label={showRings ? 'Xem mô hình 3D' : 'Xem sơ đồ 9 vòng'}
              onClick={() => setShowRings(!showRings)}
            >
              {showRings ? <Box /> : <Orbit />}
            </IconButton>
          </div>
          <p>{current.goal}</p>
          <h3>Cách cầm khối</h3>
          <p>{current.setup}</p>
          <div className="example">
            <div className="row">
              <h3>Ví dụ</h3>
              <div className="actions">
                <IconButton label="Lùi một nước" disabled={busy || !past.length} onClick={() => step(true)}>
                  <StepBack />
                </IconButton>
                <button
                  className="primary"
                  disabled={!playing && (!future.length || !!active)}
                  onClick={() => setPlaying(!playing)}
                >
                  {playing ? <Pause /> : <Play />}
                  {playing ? 'Tạm dừng' : 'Phát'}
                </button>
                <IconButton label="Tiến một nước" disabled={busy || !future.length} onClick={() => step()}>
                  <StepForward />
                </IconButton>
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
              </div>
            </div>
            <div className="timeline">
              {[...past.slice(offset), ...future].map((m, i) => (
                <span key={i} className={i < progress ? 'played' : i === progress ? 'next' : ''}>
                  {m}
                </span>
              ))}
            </div>
          </div>
          <h3>Cách thực hiện</h3>
          <p>{current.explanation}</p>
        </section>
      </div>
    </>
  )
}
