import { test, expect } from 'vitest'
import Cube from 'cubejs'
import {
  apply,
  defaultFaceColor,
  defaultState,
  solved,
  slots,
  inverse,
  parse,
  rings,
  dots,
  destination,
  analyze,
  turn,
  arcDistance,
} from './cube'
import { cubeConfig } from '@/config'

test('default orientation matches cubeConfig.defaultOrientation', () => {
  expect(defaultState).toBe(new Cube().move(cubeConfig.defaultOrientation).asString())
  expect(defaultState.slice(0, 9)).toBe(defaultFaceColor('U').repeat(9))
  expect(defaultState.slice(18, 27)).toBe(defaultFaceColor('F').repeat(9))
  expect(defaultState.slice(27, 36)).toBe(defaultFaceColor('D').repeat(9))
})

test('the diagram matches the default camera: U above D, F left and R right', () => {
  const top = dots.slice(0, 9)
  const bottom = dots.slice(27, 36)
  expect(Math.max(...top.map(p => p.y))).toBeLessThan(Math.min(...bottom.map(p => p.y)))
  expect(defaultState.slice(18, 27)).toBe(defaultFaceColor('F').repeat(9))
  expect(defaultState.slice(9, 18)).toBe(defaultFaceColor('R').repeat(9))
  expect(dots.slice(18, 27).every((p) => p.x < 0)).toBe(true)
  expect(dots.slice(9, 18).every((p) => p.x > 0)).toBe(true)
  expect(dots[49].x).toBeGreaterThan(dots[13].x)
  expect(dots[40].x).toBeLessThan(dots[22].x)
})

test('rows and columns on U, R and F follow the default 3D view', () => {
  for (const start of [0, 9, 18]) {
    const face = dots.slice(start, start + 9)
    for (const [i, point] of face.entries()) {
      if (i % 3 < 2) {
        const right = face[i + 1]
        expect(right.x).toBeGreaterThan(point.x)
        // Moving right recedes on R, but approaches the camera on U and F.
        expect(Math.sign(right.y - point.y)).toBe(start === 9 ? -1 : 1)
      }
      if (i < 6) {
        const below = face[i + 3]
        expect(below.y).toBeGreaterThan(point.y)
        if (start === 0) expect(below.x).toBeLessThan(point.x)
      }
    }
  }
})

test('R moves the bottom column to the right side of the front face', () => {
  const state = apply(defaultState, 'R')
  const moved = dots.slice(18, 27).filter((_, i) => state[18 + i] === defaultFaceColor('D'))
  expect(moved).toHaveLength(3)
  expect(moved.every((p) => p.x > dots[22].x)).toBe(true)
})

test('54 unique stickers on exactly two rings each', () => {
  expect(new Set(slots.map((s) => JSON.stringify(s))).size).toBe(54)
  expect(dots).toHaveLength(54)
  for (const [i, p] of dots.entries()) {
    expect(dots.every((q, j) => i === j || Math.hypot(p.x - q.x, p.y - q.y) > 16)).toBe(true)
    const hits = rings.filter((r) => Math.abs(Math.hypot(p.x - r.x, p.y - r.y) - r.r) < 0.01)
    expect(hits).toHaveLength(2)
    for (const r of hits) {
      expect(slots[i].p[r.axis]).toBe(r.layer)
      expect(slots[i].n[r.axis]).toBe(0)
    }
  }
})
test('every ring cycles its 12 points by three places', () => {
  for (const r of rings) {
    const ids = dots.map((_, i) => i).filter((i) => slots[i].p[r.axis] === r.layer && !slots[i].n[r.axis])
    const theta = (i: number) => Math.atan2(dots[i].y - r.y, dots[i].x - r.x)
    ids.sort((a, b) => theta(a) - theta(b))
    expect(ids).toHaveLength(12)
    const distances = ids.map((id, i) => (ids.indexOf(destination(id, r.name)) - i + 12) % 12)
    expect(new Set(distances).size).toBe(1)
    expect([3, 9]).toContain(distances[0])
    for (const suffix of ['', "'", '2']) {
      const move = r.name + suffix
      const angle = turn(move).angle
      for (const i of ids) {
        const delta = arcDistance(theta(i), theta(destination(i, move)), angle)
        expect(Math.sign(delta)).toBe(-Math.sign(angle))
        const crossed = ids.filter((j) => {
          const travel = ((theta(j) - theta(i)) * Math.sign(delta) + 2 * Math.PI) % (2 * Math.PI)
          return travel > 1e-6 && travel <= Math.abs(delta) + 1e-6
        })
        expect(crossed).toHaveLength(suffix === '2' ? 6 : 3)
      }
    }
  }
})
test('all turns match cubejs, including slice and rotation conventions', () => {
  let state = solved
  const cube = new Cube()
  for (const m of 'RLFUBDMESxyz'.repeat(4))
    for (const suffix of ['', "'", '2', "'"]) {
      state = apply(state, m + suffix)
      cube.move(m + suffix)
      expect(state).toBe(cube.asString())
    }
  const seq = "R U' F2 M E S z y x2"
  expect(apply(apply(solved, seq), inverse(seq))).toBe(solved)
  expect(parse('R U’F2')).toEqual(['R', "U'", 'F2'])
  expect(() => parse('F0')).toThrow()
})
test('analysis respects center frame and separates position and orientation', () => {
  expect(analyze(apply(solved, 'x z')).correct).toBe(20)
  expect(analyze(apply(solved, 'R')).correct).toBe(12)
  expect(analyze(apply(solved, 'M')).correct).toBe(4)
})
