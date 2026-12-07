import { useLayoutEffect, useRef } from 'react'
import { colors, dots, faces, pieces, rings, slots, solved, turn, destination, arcDistance } from './cube'
export const axes = ['#8960ec', '#3986ff', '#0cb59d']
type Props = { state: string; selected: number | null; onSelect: (i: number) => void }
const faceNames: Record<string, string> = {
  U: 'trắng',
  R: 'đỏ',
  F: 'xanh lá',
  D: 'vàng',
  L: 'cam',
  B: 'xanh dương',
}
function description(state: string, i: number) {
  return 'Ô ' + solved[i] + ((i % 9) + 1) + ' · ' + faceNames[state[i]]
}
export function Net({ state, selected, onSelect }: Props) {
  return (
    <div className="net">
      {[...faces].map((f, k) => (
        <div className="face" key={f} style={{ gridArea: f }}>
          {Array.from({ length: 9 }, (_, j) => {
            const i = k * 9 + j
            return (
              <button
                key={j}
                aria-label={description(state, i)}
                title={description(state, i)}
                className={selected !== null && pieces[selected].includes(i) ? 'pick' : ''}
                onClick={() => onSelect(i)}
                style={{ background: colors[state[i]] }}
              >
                {j === 4 && f}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
export function Diagram({
  state,
  selected,
  onSelect,
  move,
  duration,
  hover,
  onTurn,
  disabled,
  outerOnly = false,
}: Props & {
  move: string | null
  duration: number
  hover: string
  onTurn?: (m: string) => void
  disabled: boolean
  outerOnly?: boolean
}) {
  const container = useRef<SVGGElement>(null)
  const active = move || hover
  const t = active ? turn(active) : null
  useLayoutEffect(() => {
    if (!move || !container.current) return
    const { axis, layer, angle } = turn(move)
    const paths = dots.map((from, i) => {
      const to = dots[destination(i, move)]
      const ring = rings.find((r) => r.axis === axis && r.layer === slots[i].p[axis])
      if (!ring || (layer !== null && slots[i].p[axis] !== layer)) return () => [from.x, from.y]
      if (slots[i].n[axis]) {
        const mid = dots[destination(i, move[0])]
        return (v: number) => {
          const [a, b, t] =
            Math.abs(angle) < 2 ? [from, to, v] : v < 0.5 ? [from, mid, v * 2] : [mid, to, 2 * v - 1]
          return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]
        }
      }
      const theta = (p: typeof from) => Math.atan2(p.y - ring.y, p.x - ring.x)
      const start = theta(from)
      const delta = arcDistance(start, theta(to), angle)
      return (v: number) => [
        ring.x + ring.r * Math.cos(start + v * delta),
        ring.y + ring.r * Math.sin(start + v * delta),
      ]
    })
    const points = Array.from(container.current.children)
    const start = performance.now()
    let id = 0
    function draw() {
      const v = Math.min(1, (performance.now() - start) / duration)
      points.forEach((el, i) =>
        el.setAttribute('transform', 'translate(' + paths[i](v * v * (3 - 2 * v)).join(' ') + ')'),
      )
      if (v < 1) id = requestAnimationFrame(draw)
    }
    draw()
    return () => {
      cancelAnimationFrame(id)
      points.forEach((el, i) =>
        el.setAttribute('transform', 'translate(' + dots[i].x + ' ' + dots[i].y + ')'),
      )
    }
  }, [move, duration, state])
  return (
    <svg className="diagram" viewBox="-186 -131 372 358" aria-label="9 vòng tròn và 54 ô màu">
      {rings.map((r) => {
        const interactive = onTurn && (!outerOnly || r.layer !== 0)
        const hot = t && t.axis === r.axis && (t.layer === null || t.layer === r.layer)
        const a = [0.45, -Math.PI / 2, Math.PI - 0.45][r.axis]
        const activate = () => {
          if (interactive && !disabled) onTurn(r.name)
        }
        return (
          <g
            key={r.name}
            className={interactive && !disabled ? 'ring-control' : ''}
            opacity={t && !hot ? 0.28 : 1}
          >
            {interactive && (
              <circle
                cx={r.x}
                cy={r.y}
                r={r.r}
                fill="none"
                stroke="transparent"
                strokeWidth="11"
                onClick={activate}
              />
            )}
            <circle
              className="track"
              pointerEvents="none"
              cx={r.x}
              cy={r.y}
              r={r.r}
              fill="none"
              stroke={axes[r.axis]}
              strokeWidth={hot ? 2.8 : 1.45}
              opacity={hot ? 1 : 0.81}
            />
            <g
              role={interactive ? 'button' : undefined}
              aria-label={interactive ? 'Xoay vòng ' + r.name : undefined}
              aria-disabled={disabled}
              tabIndex={interactive ? 0 : undefined}
              onClick={activate}
              onKeyDown={(e) => {
                if (interactive && ['Enter', ' '].includes(e.key)) {
                  e.preventDefault()
                  activate()
                }
              }}
              transform={'translate(' + (r.x + r.r * Math.cos(a)) + ' ' + (r.y + r.r * Math.sin(a)) + ')'}
            >
              <circle r="8" className="paper" />
              <text fill={axes[r.axis]} textAnchor="middle" dy=".35em" fontSize="11" fontWeight="700">
                {r.name}
              </text>
            </g>
          </g>
        )
      })}
      <g ref={container}>
        {dots.map(({ x, y }, i) => {
          const pick = selected !== null && pieces[selected].includes(i)
          return (
            <g
              key={i}
              className="dot"
              role="button"
              tabIndex={0}
              aria-label={description(state, i)}
              transform={'translate(' + x + ' ' + y + ')'}
              onClick={() => onSelect(i)}
              onKeyDown={(e) => {
                if (['Enter', ' '].includes(e.key)) {
                  e.preventDefault()
                  onSelect(i)
                }
              }}
            >
              <title>{description(state, i)}</title>
              <circle r={pick ? 9 : 7.6} fill={pick ? '#132339' : 'var(--paper)'} />
              <circle
                r="6.15"
                fill={colors[state[i]]}
                stroke={state[i] === 'U' ? '#8795ab' : '#14294a40'}
                strokeWidth="1"
              />
            </g>
          )
        })}
      </g>
    </svg>
  )
}
