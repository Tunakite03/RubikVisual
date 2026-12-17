import { cubeConfig, type Face } from '@/config'

type Vec = [number, number, number]
type Axis = 0 | 1 | 2
export const faces = 'URFDLB'
export const solved = [...faces].map((f) => f.repeat(9)).join('')
export const colors: Record<string, string> = cubeConfig.colors
export const colorNames: Record<string, string> = cubeConfig.colorNames
export const names: Record<string, string> = {
  U: 'Trên',
  R: 'Phải',
  F: 'Trước',
  D: 'Dưới',
  L: 'Trái',
  B: 'Sau',
  M: 'Giữa dọc',
  E: 'Giữa ngang',
  S: 'Giữa trước',
  x: 'Trục X',
  y: 'Trục Y',
  z: 'Trục Z',
}
const axes: Axis[] = [0, 1, 2]
const position = [
  (u: number, v: number) => [u, 1, v],
  (u: number, v: number) => [1, -v, -u],
  (u: number, v: number) => [u, -v, 1],
  (u: number, v: number) => [u, -1, -v],
  (u: number, v: number) => [-1, -v, u],
  (u: number, v: number) => [-u, -v, -1],
]
export const slots = Array.from({ length: 54 }, (_, i) => {
  const point = position[Math.floor(i / 9)]
  return {
    p: point((i % 3) - 1, Math.floor((i % 9) / 3) - 1).map((v) => v || 0) as Vec,
    n: point(0, 0).map((v) => v || 0) as Vec,
  }
})
export function parse(input: string) {
  const compact = input.replace(/[’′]/g, "'").replace(/\s/g, '')
  const tokens = compact.match(/[URFDLBMESxyz]['2]?/g) ?? []
  if (tokens.join('') !== compact || tokens.length > cubeConfig.maxAlgorithmMoves)
    throw Error(`Dùng U R F D L B M E S x y z, có thể thêm ’ hoặc 2. Tối đa ${cubeConfig.maxAlgorithmMoves} nước.`)
  return tokens
}
export function inverse(input: string) {
  return parse(input)
    .reverse()
    .map((m) => (m.endsWith('2') ? m : m.length === 2 ? m[0] : m + "'"))
    .join(' ')
}
export function turn(move: string) {
  const m = move[0]
  const axis: Axis = 'RLMx'.includes(m) ? 0 : 'UDEy'.includes(m) ? 1 : 2
  const sign = 'LDBME'.includes(m) ? 1 : -1
  const layer = 'xyz'.includes(m) ? null : 'MES'.includes(m) ? 0 : -sign
  return { axis, layer, angle: ((sign * Math.PI) / 2) * (move[1] === '2' ? 2 : move[1] === "'" ? -1 : 1) }
}
const cache = new Map<string, number[]>()
function permutation(move: string) {
  const hit = cache.get(move)
  if (hit) return hit
  const { axis, layer, angle } = turn(move)
  const a = (axis + 1) % 3,
    b = (axis + 2) % 3,
    c = Math.round(Math.cos(angle)),
    s = Math.round(Math.sin(angle))
  function rotate(v: Vec) {
    const w: Vec = [...v]
    w[a] = c * v[a] - s * v[b]
    w[b] = s * v[a] + c * v[b]
    return w
  }
  const result = slots.map(({ p, n }, i) => {
    if (layer !== null && p[axis] !== layer) return i
    const q = rotate(p),
      t = rotate(n)
    return slots.findIndex((slot) => axes.every((k) => slot.p[k] === q[k] && slot.n[k] === t[k]))
  })
  cache.set(move, result)
  return result
}
export const destination = (i: number, move: string) => permutation(move)[i]
export function apply(state: string, algorithm: string) {
  for (const move of parse(algorithm)) {
    const next: string[] = []
    permutation(move).forEach((to, from) => (next[to] = state[from]))
    state = next.join('')
  }
  return state
}
// Rotate the entire solved cube according to cubeConfig.defaultOrientation, preserving handedness.
export const defaultState = apply(solved, cubeConfig.defaultOrientation)
export const faceColor = (state: string, face: Face) => state[faces.indexOf(face) * 9 + 4] as Face
export const faceColorName = (state: string, face: Face) => colorNames[faceColor(state, face)].toLowerCase()
export const defaultFaceColor = (face: Face) => faceColor(defaultState, face)
export const defaultFaceColorName = (face: Face) => faceColorName(defaultState, face)

// Match the default camera: the F cluster sits left of R, with U above D.
const centers = [
  [55, (110 * Math.sqrt(3)) / 2],
  [0, 0],
  [-55, (110 * Math.sqrt(3)) / 2],
]
// The dots are not equally spaced. Follow the ring order even across a gap larger than pi.
export function arcDistance(from: number, to: number, angle: number) {
  const direction = -Math.sign(angle)
  return direction * ((direction * (to - from) + 2 * Math.PI) % (2 * Math.PI))
}
export const rings = axes.flatMap((axis) =>
  [-1, 0, 1].map((layer) => ({
    axis,
    layer,
    name: ['LMR', 'DEU', 'BSF'][axis][layer + 1],
    x: centers[axis][0],
    y: centers[axis][1],
    // R, U and F are nearest the default camera and use the inner rings.
    r: 100 - layer * 20,
  })),
)
export const dots = slots.map(({ p, n }) => {
  const normal = n.findIndex(Boolean)
  const i = (normal + 1) % 3,
    j = (normal + 2) % 3
  const a = rings[i * 3 + p[i] + 1],
    b = rings[j * 3 + p[j] + 1]
  const dx = (b.x - a.x) / 110,
    dy = (b.y - a.y) / 110
  const along = (a.r * a.r - b.r * b.r + 110 * 110) / 220
  // Positive normals use the intersection nearer the remaining axis center.
  const h = -Math.sqrt(a.r * a.r - along * along) * n[normal]
  return { x: a.x + along * dx - h * dy, y: a.y + along * dy + h * dx }
})
export const pieces = slots.map(({ p }) => slots.flatMap((s, i) => (s.p.join() === p.join() ? [i] : [])))
const groups = pieces.filter((ids, i) => ids[0] === i && ids.length > 1)
export function analyze(state: string) {
  const target = [...faces].map((_, i) => state[i * 9 + 4].repeat(9)).join('')
  const key = (s: string, ids: number[]) =>
    ids
      .map((i) => s[i])
      .sort()
      .join('')
  const rows = groups.map((ids) => ({
    ids,
    home: groups.findIndex((g) => key(target, g) === key(state, ids)),
    correct: ids.every((i) => state[i] === target[i]),
    label: ids.map((i) => solved[i]).join(''),
  }))
  const cycles: string[] = []
  const seen = new Set<number>()
  rows.forEach((_, i) => {
    const path: string[] = []
    while (i >= 0 && !seen.has(i)) {
      seen.add(i)
      path.push(rows[i].label)
      i = rows[i].home
    }
    if (path.length > 1) cycles.push('(' + path.join(' → ') + ')')
  })
  return { rows, cycles, correct: rows.filter((r) => r.correct).length }
}

export function generateScramble(length: number, random = Math.random): string[] {
  const moves: string[] = []
  while (moves.length < length) {
    const face = faces[Math.floor(random() * 6)]
    if (moves.at(-1)?.[0] !== face) moves.push(face + ['', "'", '2'][Math.floor(random() * 3)])
  }
  return moves
}
