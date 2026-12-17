import { useState, type Dispatch, type SetStateAction } from 'react'
import { RotateCcw } from 'lucide-react'
import type { CubeSession } from '@/hooks'
import ColorGuide from './ColorGuide'
import { BeginnerLessons, createLessonSession } from './BeginnerLessons'

export interface GuidePageProps {
  painted: string
  setPainted: (next: string) => void
  paused: boolean
  onOpenDiagramInfo: () => void
  onActiveChange?: (active: boolean) => void
  lesson: number
  setLesson: Dispatch<SetStateAction<number>>
  lessonSession: CubeSession
  setLessonSession: Dispatch<SetStateAction<CubeSession>>
}

export function GuidePage({
  painted,
  setPainted,
  paused,
  onOpenDiagramInfo,
  onActiveChange,
  lesson,
  setLesson,
  lessonSession,
  setLessonSession,
}: GuidePageProps) {
  const [theory, setTheory] = useState(false)
  const [lessonBusy, setLessonBusy] = useState(false)
  const [resetSignal, setResetSignal] = useState(0)

  function handleActiveChange(active: boolean) {
    setLessonBusy(active)
    onActiveChange?.(active)
  }

  return (
    <main className="wrap">
      <div className="title row guide-title">
        <div className="actions">
          <h1>Hướng dẫn giải</h1>
        </div>
        <div className="actions">
          <div className="seg" role="group" aria-label="Kiểu hướng dẫn">
            <button
              aria-pressed={!theory}
              disabled={lessonBusy}
              onClick={() => {
                setTheory(false)
                onActiveChange?.(false)
              }}
            >
              Giải theo màu
            </button>
            <button aria-pressed={theory} onClick={() => setTheory(true)}>
              7 bước cơ bản
            </button>
          </div>
          {theory && (
            <button onClick={() => setResetSignal((n) => n + 1)}>
              <RotateCcw />
              Làm lại
            </button>
          )}
        </div>
      </div>

      {!theory ? (
        <ColorGuide state={painted} change={setPainted} onOpenDiagramInfo={onOpenDiagramInfo} />
      ) : (
        <BeginnerLessons
          lesson={lesson}
          onSelectLesson={setLesson}
          session={lessonSession}
          setSession={setLessonSession}
          resetSignal={resetSignal}
          paused={paused}
          onOpenDiagramInfo={onOpenDiagramInfo}
          onActiveChange={handleActiveChange}
        />
      )}
    </main>
  )
}

export { createLessonSession }
