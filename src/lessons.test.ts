import Cube from 'cubejs'
import { describe, expect, it } from 'vitest'
import { lessons } from './lessons'
import { cubeConfig } from './config'

const solved = new Cube().move(cubeConfig.defaultOrientation).asString()
const sides = [9, 18, 36, 45]
const topCorners = [
  [8, 9, 20],
  [6, 18, 38],
  [0, 36, 47],
  [2, 45, 11],
]

function milestones(state: string) {
  const matches = (i: number) => state[i] === solved[i]
  const colors = (facelets: string, indices: number[]) =>
    indices
      .map((i) => facelets[i])
      .sort()
      .join('')
  return [
    [28, 30, 32, 34].every(matches) && sides.every((i) => matches(i + 7)),
    state.slice(27, 36) === solved.slice(27, 36) &&
      sides.every((i) => [6, 7, 8].every((j) => matches(i + j))),
    sides.every((i) => [3, 5].every((j) => matches(i + j))),
    [1, 3, 5, 7].every(matches),
    sides.every((i) => matches(i + 1)),
    topCorners.every((corner) => colors(state, corner) === colors(solved, corner)),
    state === solved,
  ]
}

describe('beginner lessons', () => {
  it('covers all seven milestones in order', () => {
    expect(lessons).toHaveLength(7)
    lessons.forEach(({ algorithm, title }, index) => {
      expect(algorithm, title).toMatch(/^[URFDLB]['2]?( [URFDLB]['2]?)*$/)
      const cube = new Cube().move(cubeConfig.defaultOrientation).move(Cube.inverse(algorithm))
      const progress = milestones(cube.asString())
      expect(progress.slice(0, index).every(Boolean), title).toBe(true)
      expect(progress[index], title).toBe(false)
      expect(cube.move(algorithm).asString(), title).toBe(solved)
    })
  })
})
