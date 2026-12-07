import { solve } from './solver'

self.onmessage = ({ data }: MessageEvent<string>) => {
  try {
    self.postMessage({ moves: solve(data) })
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Không thể tìm lời giải.' })
  }
}
