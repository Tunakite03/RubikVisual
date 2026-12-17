import Cube from 'cubejs'
import { cubeConfig } from './config'

const faces = 'URFDLB'
const centersOf = (state: string) => [4, 13, 22, 31, 40, 49].map((i) => state[i]).join('')
const orientations = new Set(
  ['', 'x', 'x2', "x'", 'z', "z'"].flatMap((tilt) =>
    ['', 'y', 'y2', "y'"].map((spin) => centersOf(new Cube().move(tilt).move(spin).asString())),
  ),
)

function parity(permutation: number[]) {
  let inversions = 0
  for (const [i, value] of permutation.entries()) {
    for (const previous of permutation.slice(0, i)) {
      if (previous > value) inversions++
    }
  }
  return inversions % 2
}

function parse(state: string): Cube | string {
  if (typeof state !== 'string' || state.length !== 54) return 'Cần nhập đủ 54 ô màu.'
  if (/[^URFDLB]/.test(state)) return 'Có ô chưa chọn màu hoặc màu không hợp lệ.'
  if ([...faces].some((color) => state.split(color).length - 1 !== 9)) {
    return 'Mỗi màu phải có đúng 9 ô.'
  }
  const centers = centersOf(state)
  if (!orientations.has(centers)) return 'Kiểm tra lại vị trí và màu của 6 ô tâm.'
  const normalized = [...state].map((color) => faces[centers.indexOf(color)]).join('')
  const cube = Cube.fromString(normalized)

  // cubejs can silently substitute a different piece for malformed stickers.
  const restored = cube.asString()
  const mismatch = [...normalized].findIndex((color, i) => color !== restored[i])
  if ((mismatch >= 0 && (mismatch % 9) % 2 === 0) || new Set(cube.cp).size !== 8) {
    return 'Có viên góc bị trùng hoặc sai thứ tự màu. Kiểm tra lại 8 góc.'
  }
  if (mismatch >= 0 || new Set(cube.ep).size !== 12) {
    return 'Có viên cạnh bị trùng hoặc sai màu. Kiểm tra lại 12 cạnh.'
  }
  if (cube.co.reduce((a, b) => a + b, 0) % 3) return 'Có góc bị xoắn sai hướng.'
  if (cube.eo.reduce((a, b) => a + b, 0) % 2) return 'Có cạnh bị lật sai hướng.'
  if (parity(cube.cp) !== parity(cube.ep)) {
    return 'Không thể hoán vị các góc và cạnh như vậy bằng cách xoay Rubik.'
  }
  return cube
}

export function validate(state: string): string | null {
  const result = parse(state)
  return typeof result === 'string' ? result : null
}

const turns = [...faces].flatMap((face) => [face, face + "'", face + '2'])
const paths = [...turns, ...turns.flatMap((a) => turns.filter((b) => b[0] !== a[0]).map((b) => a + ' ' + b))]
const nearSolved = new Map<string, string>()

// Meet in the middle to avoid long two-phase detours on simple positions.
function shortSolution(cube: Cube) {
  if (!nearSolved.size) {
    for (const path of paths) nearSolved.set(new Cube().move(path).asString(), Cube.inverse(path))
  }
  const direct = nearSolved.get(cube.asString())
  if (direct) return direct
  for (const path of paths) {
    const suffix = nearSolved.get(cube.clone().move(path).asString())
    if (suffix) return path + ' ' + suffix
  }
}

export function solve(state: string): string[] {
  const cube = parse(state)
  if (typeof cube === 'string') throw new Error(cube)
  if (cube.isSolved()) return []
  let algorithm = shortSolution(cube)
  if (!algorithm) {
    Cube.initSolver()
    algorithm = cube.solve(cubeConfig.solverMaxDepth)
  }
  if (!cube.move(algorithm).isSolved()) throw new Error('Không thể xác minh lời giải.')
  return algorithm.trim().split(/\s+/)
}
