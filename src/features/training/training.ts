import { cases, type CaseStage } from './cfop'
import { cubeConfig } from '@/config'
import {
  apply,
  defaultFaceColor,
  defaultFaceColorName,
  defaultState,
  inverse,
  parse,
  pieces,
  solved,
} from '@/domain/cube'

const topColor = defaultFaceColorName('U')
const bottomColor = defaultFaceColorName('D')
const frontColor = defaultFaceColorName('F')
const rightColor = defaultFaceColorName('R')
const f2lCornerKey = [defaultFaceColor('D'), defaultFaceColor('F'), defaultFaceColor('R')].sort().join('')
const f2lEdgeKey = [defaultFaceColor('F'), defaultFaceColor('R')].sort().join('')

export const goals = {
  Full: 'Giải cả khối từ đầu đến khi cả 6 mặt đồng màu.',
  Cross: `Ghép dấu cộng ${bottomColor} ở đáy, khớp bốn cạnh với tâm bên.`,
  F2L: `Ghép đúng hai tầng dưới, kể cả mặt ${bottomColor}.`,
  OLL: `Giữ hai tầng dưới và đưa cả chín ô ${topColor} lên trên.`,
  PLL: 'Đưa các viên tầng cuối về đúng vị trí để hoàn thành khối.',
}
type Stage = keyof typeof goals
export type Drill = { setup?: string; stage: Stage; title: string; algorithm: string; tip: string }
export const drills: Drill[] = [
  {
    stage: 'Cross',
    title: 'Cạnh phải',
    algorithm: "R'",
    tip: `Tìm cạnh ${bottomColor} – ${rightColor} ở mặt trước. Nhìn theo tâm ${rightColor} khi đưa cạnh về đáy.`,
  },
  {
    stage: 'Cross',
    title: 'Hai cạnh',
    algorithm: "F2 L'",
    tip: `Tìm hai cạnh ${bottomColor} còn thiếu. Lên kế hoạch cho cả hai trước khi xoay.`,
  },
  {
    stage: 'Cross',
    title: 'Cạnh ở tầng trên',
    algorithm: 'F2',
    tip: `Căn màu bên hông của cạnh ${bottomColor} với tâm trước rồi xoay nửa vòng.`,
  },
  {
    stage: 'Cross',
    title: 'Hai cạnh đối diện',
    algorithm: 'R2 L2',
    tip: 'Quan sát cả hai cạnh ở tầng trên. Hai mặt đối diện có thể xoay theo bất kỳ thứ tự nào.',
  },
  {
    stage: 'Cross',
    title: 'Ba cạnh',
    algorithm: "L F2 R'",
    tip: `Theo dõi ba cạnh ${bottomColor} ở bên trái, phía trước và bên phải. Giữ nguyên cạnh đáy phía sau.`,
  },
  {
    stage: 'Cross',
    title: 'Bốn cạnh',
    algorithm: 'F2 R2 B2 L2',
    tip: 'Kiểm tra màu bên hông của từng cạnh trên trước khi đưa cả bốn cạnh xuống đáy.',
  },
  ...makeCases('F2L'),
  ...makeCases('OLL'),
  ...makeCases('PLL'),
]

export function randomDrill(stage: Stage, rng = Math.random, previous?: string): Drill & { setup: string } {
  const pick = <T>(values: T[]) => values[Math.floor(rng() * values.length)]
  if (stage === 'Full') {
    const axes = ['UD', 'RL', 'FB']
    const moves: string[] = []
    let previousAxis = ''
    for (let i = 0; i < cubeConfig.scrambleLength.trainingFull; i++) {
      // Start on all three axes and avoid adjacent turns that commute or cancel.
      const axis = pick(axes.filter((a) => a !== previousAxis && (i !== 2 || !a.includes(moves[0][0]))))
      moves.push(pick([...axis]) + pick(['', "'", '2']))
      previousAxis = axis
    }
    // If the cross survived, change the last non-U turn without adding a step.
    if (meetsGoal(apply(defaultState, moves.join(' ')), 'Cross')) {
      const j = moves.at(-1)?.[0] === 'U' ? moves.length - 2 : moves.length - 1
      moves[j] = moves[j].length === 1 ? moves[j] + '2' : moves[j][0]
    }
    const setup = moves.join(' ')
    return {
      stage,
      setup,
      title: 'Cả khối',
      algorithm: inverse(setup),
      tip: `Đây là chuỗi đảo ngược các nước trộn. Khi tự giải, hãy bắt đầu từ dấu cộng ${bottomColor} rồi tiếp tục với F2L, OLL và PLL.`,
    }
  }
  const base = pick(drills.filter((d) => d.stage === stage && d.title !== previous))
  const moves: string[] = []
  if (stage === 'Cross') {
    for (let i = 0; i < cubeConfig.scrambleLength.trainingCross; i++) {
      const options = [...'RFLBDU'].filter((f) => f !== moves.at(-1)?.[0] && !(i === 0 && f === 'U'))
      moves.push(pick(options) + pick(['', "'", '2']))
    }
    if (meetsGoal(apply(defaultState, moves.join(' ')), stage)) moves.push('R')
  } else {
    // Vary the top layer before and after the case without adjacent U turns.
    const turns = ['', 'U', 'U2', "U'"]
    moves.push(...parse(inverse(base.algorithm)))
    const first = moves[0][0] === 'U' ? moves.shift() : ''
    const last = moves.at(-1)?.[0] === 'U' ? moves.pop() : ''
    moves.unshift(pick(turns.filter((m) => m !== first)))
    moves.push(pick(turns.filter((m) => m !== last)))
  }
  const setup = moves.filter(Boolean).join(' ')
  const initial = apply(defaultState, setup)
  let state = initial
  const solution: string[] = []
  for (const move of parse(inverse(setup))) {
    if (meetsGoal(state, stage)) break
    solution.push(move)
    state = apply(state, move)
  }
  return {
    stage,
    setup,
    title: stage === 'Cross' ? 'Cross' : base.title,
    algorithm: solution.join(' '),
    tip:
      stage === 'Cross'
        ? `Căn từng cạnh ${bottomColor} với tâm bên trước khi đưa xuống đáy.`
        : caseTip(stage, initial),
  }
}

function makeCases(stage: CaseStage): Drill[] {
  return cases[stage].map(([name, pattern, algorithm]) => ({
    stage,
    title: name + ' · ' + pattern,
    algorithm,
    tip: caseTip(stage, apply(defaultState, inverse(algorithm))),
  }))
}

function caseTip(stage: CaseStage, state: string) {
  if (stage === 'F2L') {
    const location = (colors: string) => {
      const ids = pieces.find(
        (group) =>
          group
            .map((i) => state[i])
            .sort()
            .join('') === colors,
      )
      if (!ids) throw new Error('Missing front-right pair')
      return ids.map((i) => solved[i]).join('')
    }
    return (
      `Tìm góc ${bottomColor} – ${frontColor} – ${rightColor} ở ` +
      location(f2lCornerKey) +
      ` và cạnh ${frontColor} – ${rightColor} ở ` +
      location(f2lEdgeKey) +
      '. Ghép cặp vào khe trước bên phải, giữ nguyên ba khe còn lại.'
    )
  }
  if (stage === 'OLL') {
    const up = state.slice(0, 9)
    const count = (cells: number[]) => cells.filter((i) => up[i] === defaultState[4]).length
    return (
      'Nhìn từ trên xuống, có ' +
      count([1, 3, 5, 7]) +
      ' cạnh và ' +
      count([0, 2, 6, 8]) +
      ` góc đã ngửa ${topColor}. Dùng các ô ${topColor} ở mặt bên để xác định hướng cầm.`
    )
  }
  const sides = [9, 18, 36, 45]
  const bars = sides.filter((i) => state[i] === state[i + 2]).map((i) => solved[i])
  return bars.length
    ? 'Hai góc ở hàng trên cùng màu với nhau trên các mặt ' +
        bars.join(', ') +
        '. So màu cạnh nằm giữa với hai góc này.'
    : 'Không có mặt bên nào có hai góc trên cùng màu. Tìm các cặp ô liền màu để nhận biết hướng cầm.'
}
const cross = [28, 30, 32, 34, 16, 25, 43, 52]
export function meetsGoal(state: string, stage: Stage) {
  if ([4, 13, 22, 31, 40, 49].some((i) => state[i] !== defaultState[i])) return false
  if (stage === 'Cross') return cross.every((i) => state[i] === defaultState[i])
  if (stage === 'PLL' || stage === 'Full') return state === defaultState
  return [...state].every((c, i) => {
    if (solved[i] === 'U') return stage === 'F2L' || c === defaultState[i]
    return (solved[i] !== 'D' && i % 9 < 3) || c === defaultState[i]
  })
}
