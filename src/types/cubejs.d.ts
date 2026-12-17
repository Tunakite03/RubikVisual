declare module 'cubejs' {
  export default class Cube {
    readonly cp: number[]
    readonly ep: number[]
    readonly co: number[]
    readonly eo: number[]
    static fromString(state: string): Cube
    static initSolver(): void
    static inverse(algorithm: string): string
    asString(): string
    clone(): Cube
    isSolved(): boolean
    move(algorithm: string): this
    solve(maxDepth?: number): string
  }
}
