import { expect, test } from 'vitest'
import Cube from 'cubejs'
import { readTraining, trainingUrl, randomSelection } from './trainingUrl'
import { apply, defaultState, inverse, parse } from '@/domain/cube'
import { cubeConfig } from '@/config'
import { randomDrill, drills, meetsGoal } from './training'

test('all CFOP setups preserve earlier stages and finish with the example moves', () => {
  expect(new Set(drills.map((d) => d.stage)).size).toBe(4)
  for (const drill of drills) {
    const start = new Cube().move(cubeConfig.defaultOrientation).move(inverse(drill.algorithm)).asString()
    expect(meetsGoal(start, drill.stage), drill.title).toBe(false)
    for (const earlier of ['Cross', 'F2L', 'OLL', 'PLL'] as const) {
      if (earlier === drill.stage) break
      expect(meetsGoal(start, earlier), drill.title).toBe(true)
    }
    expect(apply(start, drill.algorithm)).toBe(defaultState)
  }
})

const counts = { Cross: 6, F2L: 41, OLL: 57, PLL: 21 }
test('all 125 exercises are playable using only the six face buttons', () => {
  for (const [stage, count] of Object.entries(counts)) {
    const group = drills.filter((d) => d.stage === stage)
    const positions = new Set(group.map((d) => apply(defaultState, inverse(d.algorithm))))
    expect(positions.size, stage).toBe(count)
    expect(positions.size).toBe(group.length)
    for (const d of group) {
      const moves = parse(d.algorithm)
      expect(moves.every((m) => /^[URFDLB]['2]?$/.test(m))).toBe(true)
      let position = apply(defaultState, inverse(d.algorithm))
      for (const m of moves) {
        expect(meetsGoal(position, d.stage), d.title).toBe(false)
        position = apply(position, m)
      }
      expect(meetsGoal(position, d.stage)).toBe(true)
    }
  }
})

// Compare cases by the pieces that define the stage, ignoring irrelevant
// colors and all four ways to align the top layer before a solve.
function caseKey(stage: string, algorithm: string) {
  const cube = new Cube().move(inverse(algorithm))
  const variants: string[] = []
  for (let i = 0; i < 4; i++) {
    const { cp, co, ep, eo } = cube
    if (stage === 'F2L') {
      // Only the front-right slot may be open. DFR and FR may also be on U.
      for (const j of [5, 6, 7]) expect([cp[j], co[j]]).toEqual([j, 0])
      for (const j of [4, 5, 6, 7, 9, 10, 11]) expect([ep[j], eo[j]]).toEqual([j, 0])
      const corner = cp.indexOf(4),
        edge = ep.indexOf(8)
      variants.push([corner, co[corner], edge, eo[edge]].join(','))
    } else if (stage === 'OLL') {
      variants.push(co.slice(0, 4).join('') + eo.slice(0, 4).join(''))
    } else {
      // PLL also allows a final U adjustment, so side colors may be
      // cyclically relabeled together, never mirrored or independently swapped.
      for (let offset = 0; offset < 4; offset++) {
        variants.push([...cp.slice(0, 4), ...ep.slice(0, 4)].map((p) => (p + offset) % 4).join(''))
      }
    }
    cube.move('U')
  }
  return variants.sort()[0]
}

test.each(['F2L', 'OLL', 'PLL'] as const)('%s has no solved or equivalent cases', (stage) => {
  const seen = new Map([[caseKey(stage, ''), 'solved']])
  for (const d of drills.filter((d) => d.stage === stage)) {
    const key = caseKey(stage, d.algorithm)
    expect(seen.get(key), d.title).toBeUndefined()
    seen.set(key, d.title)
  }
  expect(seen.size - 1).toBe(counts[stage])
})

test('the goal accepts alternate solutions and checks the side colors of the cross', () => {
  expect(meetsGoal(apply(defaultState, 'U'), 'F2L')).toBe(true)
  expect(meetsGoal(apply(defaultState, 'U'), 'OLL')).toBe(true)
  expect(meetsGoal(apply(defaultState, 'U'), 'PLL')).toBe(false)
  expect(meetsGoal(apply(defaultState, 'D'), 'Cross')).toBe(false)
  expect(meetsGoal(apply(defaultState, 'E'), 'Cross')).toBe(false)
  expect(meetsGoal(apply(defaultState, 'R'), 'OLL')).toBe(false)
})

test('random setups reproduce legal, unfinished positions and keep earlier goals intact', () => {
  let seed = 19
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const stages = ['Cross', 'F2L', 'OLL', 'PLL'] as const
  for (const stage of stages) {
    const seen = new Set<string>()
    for (let i = 0; i < 40; i++) {
      const d = randomDrill(stage, rng)
      let state = new Cube().move(cubeConfig.defaultOrientation).move(d.setup).asString()
      seen.add(state)
      expect(state).toBe(apply(defaultState, d.setup))
      for (const prior of stages.slice(0, stages.indexOf(stage))) expect(meetsGoal(state, prior)).toBe(true)
      for (const m of parse(d.algorithm)) {
        expect(meetsGoal(state, stage)).toBe(false)
        state = apply(state, m)
      }
      expect(meetsGoal(state, stage)).toBe(true)
    }
    expect(seen.size).toBeGreaterThan(20)
  }
})

test('full solves reproduce the real scramble and require all six faces', () => {
  let seed = 83
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const seen = new Set<string>()
  for (let i = 0; i < 100; i++) {
    const drill = randomDrill('Full', rng)
    const moves = parse(drill.setup)
    expect(moves).toHaveLength(20)
    const axes = moves.map((m) => 'URFDLB'.indexOf(m[0]) % 3)
    expect(new Set(axes).size).toBe(3)
    expect(axes.every((a, j) => a !== axes[j - 1])).toBe(true)
    expect(moves.every((m) => /^[URFDLB]['2]?$/.test(m))).toBe(true)
    const state = apply(defaultState, drill.setup)
    expect(new Cube().move(cubeConfig.defaultOrientation).move(drill.setup).asString()).toBe(state)
    expect(meetsGoal(state, 'Cross')).toBe(false)
    expect(meetsGoal(state, 'Full')).toBe(false)
    expect(apply(state, drill.algorithm)).toBe(defaultState)
    seen.add(state)
  }
  expect(seen.size).toBe(100)
  expect(meetsGoal(apply(defaultState, 'U'), 'Full')).toBe(false)
  expect(meetsGoal(defaultState, 'Full')).toBe(true)
})

test('training links address every preset within its own group', () => {
  const url = new URL('https://example.org/lab?lang=vi#huan-luyen')
  for (const [index, drill] of drills.entries()) {
    const link = trainingUrl(url, { index })
    expect(link.searchParams.get('stage')).toBe(drill.stage.toLowerCase())
    expect(link.searchParams.get('lang')).toBe('vi')
    expect(link.hash).toBe('#huan-luyen')
    expect(readTraining(link)).toEqual({ index })
  }
  for (const [query, name] of [
    ['stage=pll&case=Aa', 'Aa'],
    ['stage=oll&case=57', 'OLL 57'],
    ['stage=f2l&case=42', 'F2L 1'],
    ['stage=bogus&case=3', 'Cạnh phải'],
    ['stage=PLL&case=ub', 'Ub'],
  ]) {
    url.search = query
    expect(drills[readTraining(url).index].title.split(' · ')[0]).toBe(name)
  }
  expect(trainingUrl(url).href).toBe('https://example.org/lab')
})

test('random links restore the same setup and never accept invalid seeds', () => {
  for (const stage of ['Full', 'Cross', 'F2L', 'OLL', 'PLL'] as const) {
    const selected = randomSelection(stage)
    const link = trainingUrl(new URL('https://example.org/?case=4#huan-luyen'), selected)
    expect(readTraining(link)).toEqual(selected)
    expect(link.searchParams.has('case')).toBe(false)
    expect(trainingUrl(link, { index: 0 }).searchParams.has('seed')).toBe(false)
  }
  expect(readTraining(new URL('https://example.org/?stage=cross&seed=1e99'))).toEqual({ index: 0 })
})
