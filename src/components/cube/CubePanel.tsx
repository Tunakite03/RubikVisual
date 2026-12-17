import { useState } from 'react'
import { Box, Orbit, Info, Focus } from 'lucide-react'
import CubeModel from './CubeModel'
import { Diagram, axes } from './CubeDiagrams'

export interface CubePanelProps {
  state: string
  move?: string | null
  duration?: number
  onPaint?: (i: number) => void
  diagram?: boolean
  onDiagramChange?: (next: boolean) => void
  onOpenDiagramInfo?: () => void
}

export function CubePanel({
  state,
  move = null,
  duration = 0,
  onPaint,
  diagram: controlledDiagram,
  onDiagramChange,
  onOpenDiagramInfo,
}: CubePanelProps) {
  const [camera, reset] = useState(0)
  const [internalDiagram, setInternalDiagram] = useState(false)
  const diagram = controlledDiagram ?? internalDiagram
  const setDiagram = onDiagramChange ?? setInternalDiagram

  return (
    <article className="card view guide-model">
      <div className="bar row">
        <h2>
          {diagram ? <Orbit /> : <Box />}
          {diagram ? 'Sơ đồ 9 vòng' : onPaint ? 'Tô màu trên khối' : 'Mô hình 3D'}
          {diagram && onOpenDiagramInfo && (
            <button
              className="icon"
              title="Cách đọc sơ đồ"
              aria-label="Cách đọc sơ đồ"
              onClick={onOpenDiagramInfo}
            >
              <Info />
            </button>
          )}
        </h2>
        <div className="actions">
          {!diagram && (
            <button
              className="icon"
              title="Đặt lại góc nhìn"
              aria-label="Đặt lại góc nhìn"
              onClick={() => reset((c) => c + 1)}
            >
              <Focus />
            </button>
          )}
          <div className="seg bar-seg" role="group" aria-label="Chế độ hiển thị">
            <button aria-pressed={!diagram} title="Xem mô hình 3D" onClick={() => setDiagram(false)}>
              <Box />
              3D
            </button>
            <button aria-pressed={diagram} title="Xem sơ đồ 9 vòng" onClick={() => setDiagram(true)}>
              <Orbit />
              Sơ đồ
            </button>
          </div>
        </div>
      </div>
      <div className="stage">
        {diagram ? (
          <Diagram
            state={state}
            selected={null}
            move={move}
            duration={duration}
            hover=""
            disabled
            onSelect={onPaint ?? (() => {})}
          />
        ) : (
          <CubeModel
            state={state}
            selected={null}
            move={move}
            duration={duration}
            onSelect={onPaint ?? (() => {})}
            resetKey={camera}
          />
        )}
      </div>
      <div className={'foot' + (diagram && !onPaint ? ' legend' : '')}>
        {diagram ? (
          onPaint ? (
            'Nhấn vào chấm màu trên sơ đồ để tô màu'
          ) : (
            [0, 1, 2].map((i) => (
              <span key={i}>
                <i style={{ background: axes[i] }} />
                Trục {'XYZ'[i]}
              </span>
            ))
          )
        ) : onPaint ? (
          'Kéo để xem các mặt · Nhấn vào ô để tô màu'
        ) : (
          'Kéo để xem các mặt · Giữ nguyên theo cầm Rubik thật'
        )}
      </div>
    </article>
  )
}
