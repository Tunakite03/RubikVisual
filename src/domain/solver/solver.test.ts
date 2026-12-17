import Cube from 'cubejs'
import { describe, expect, it } from 'vitest'
import { solve, validate } from './solver'

const solved = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'

function cycle(...indices: number[]) {
  const stickers = [...solved]
  indices.forEach((target, i) => {
    stickers[target] = solved[indices[(i + 1) % indices.length]]
  })
  return stickers.join('')
}

describe('physical constraints', () => {
  it.each([
    [solved.slice(1), /54/],
    ['?' + solved.slice(1), /màu/],
    ['F' + solved.slice(1), /9/],
    [cycle(4, 9), /tâm/],
    [cycle(4, 13), /tâm/],
    [cycle(9, 20), /góc/],
    [cycle(8, 9, 20), /xoắn/],
    [cycle(19, 16), /cạnh/],
    [cycle(7, 19), /lật/],
    [cycle(10, 19), /hoán vị/],
  ] as const)('rejects %s', (state, message) => {
    expect(validate(state)).toMatch(message)
    expect(() => solve(state)).toThrow(message)
  })
})

describe('solution replay', () => {
  it.each(['D', 'R', 'B2', "R U R' U'"])('keeps short solutions short for %s', (scramble) => {
    const cube = new Cube().move(scramble)
    const moves = solve(cube.asString())
    expect(moves.length).toBeLessThanOrEqual(scramble.split(' ').length)
    expect(cube.move(moves.join(' ')).isSolved()).toBe(true)
  })

  it('returns no turns for a solved cube in any orientation', () => {
    for (const rotation of ['', 'x', "y'", 'z2', 'x y z']) {
      expect(solve(new Cube().move(rotation).asString())).toEqual([])
    }
  })

  it.each(['R', 'M', "M E S' R F2", "F2 D R' B L2 F R D2 U' B2 L' R2", "x y F L' U D B2 R F' U2"])(
    'solves %s from facelets alone',
    (scramble) => {
      const cube = new Cube().move(scramble)
      expect(validate(cube.asString())).toBeNull()
      const moves = solve(cube.asString())
      expect(moves.length).toBeGreaterThan(0)
      for (const move of moves) expect(move).toMatch(/^[URFDLB]['2]?$/)
      expect(cube.move(moves.join(' ')).isSolved()).toBe(true)
    },
    30_000,
  )
})
