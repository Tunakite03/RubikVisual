import { cases } from './cfop'
import { drills, randomDrill, type Drill } from './training'

type Stage = Drill['stage']
type Selection =
  { index: number; custom?: undefined; seed?: undefined } | { index: number; custom: Drill; seed: number }
const stages: Stage[] = ['Full', 'Cross', 'F2L', 'OLL', 'PLL']
const modulus = 2147483647

// Reuse the exercise generator with a reproducible Park–Miller sequence.
function seeded(stage: Stage, seed: number) {
  let value = seed
  const custom = randomDrill(stage, () => (value = (value * 16807) % modulus) / modulus)
  return { index: -1, custom, seed }
}

export function randomSelection(stage: Stage, previous?: Drill): Selection {
  const draw = () => seeded(stage, 1 + Math.floor(Math.random() * (modulus - 1)))
  let selected = draw()
  for (let retry = 0; previous && retry < 8; retry++) {
    const repeat =
      stage === 'Full' || stage === 'Cross'
        ? selected.custom.setup === previous.setup
        : selected.custom.title === previous.title
    if (!repeat) break
    selected = draw()
  }
  return selected
}

function caseId(stage: Stage, position: number) {
  return stage === 'PLL' ? cases.PLL[position][0] : String(position + 1)
}

export function readTraining(url: URL): Selection {
  const params = url.searchParams
  const stage = stages.find((s) => s.toLowerCase() === params.get('stage')?.toLowerCase())
  if (!stage) return { index: 0 }
  const seed = params.get('seed') ?? ''
  if (/^[1-9]\d{0,9}$/.test(seed) && Number(seed) < modulus) return seeded(stage, Number(seed))
  if (stage === 'Full') return randomSelection(stage)
  const group = drills.filter((d) => d.stage === stage)
  const item = group.find((_, i) => caseId(stage, i).toLowerCase() === params.get('case')?.toLowerCase())
  return { index: drills.indexOf(item ?? group[0]) }
}

export function trainingUrl(current: URL, selection?: Selection) {
  const url = new URL(current)
  const params = url.searchParams
  for (const key of ['stage', 'case', 'seed']) params.delete(key)
  url.hash = selection ? 'huan-luyen' : ''
  if (selection) {
    const drill = selection.custom ?? drills[selection.index]
    params.set('stage', drill.stage.toLowerCase())
    if (selection.custom) params.set('seed', String(selection.seed))
    else params.set('case', caseId(drill.stage, drills.filter((d) => d.stage === drill.stage).indexOf(drill)))
  }
  return url
}
