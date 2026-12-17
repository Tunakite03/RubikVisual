export type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B'

export const cubeConfig = {
  /**
   * Hướng đặt mặc định của cả khối so với trạng thái gốc (U=Trắng, R=Đỏ, F=Xanh lá, D=Vàng, L=Cam, B=Xanh dương).
   * - "x2" : U=Vàng, R=Đỏ, F=Xanh dương (ở giữa sơ đồ), D=Trắng, L=Cam, B=Xanh lá
   * - "x'" : U=Xanh dương, R=Đỏ, F=Trắng, D=Xanh lá, L=Cam, B=Vàng
   * - ""   : U=Trắng, R=Đỏ, F=Xanh lá, D=Vàng, L=Cam, B=Xanh dương
   */
  defaultOrientation: 'x2',

  /** Mã màu 6 mặt theo ký hiệu sticker gốc (U/R/F/D/L/B). */
  colors: {
    U: '#fcfdff',
    R: '#f3383d',
    F: '#10b975',
    D: '#ffda27',
    L: '#ff8724',
    B: '#2878fa',
  } as Record<Face, string>,

  /** Màu trắng hơi ngả xanh nhẹ dùng cho mặt 3D để nổi trên nền sáng. */
  modelWhiteTint: '#eaf0fa',

  /** Tên tiếng Việt của 6 màu theo ký hiệu sticker gốc. */
  colorNames: {
    U: 'Trắng',
    R: 'Đỏ',
    F: 'Xanh lá',
    D: 'Vàng',
    L: 'Cam',
    B: 'Xanh dương',
  } as Record<Face, string>,

  /** Màu 3 trục X, Y, Z trên sơ đồ 9 vòng. */
  axisColors: ['#8960ec', '#3986ff', '#0cb59d'] as readonly [string, string, string],

  /** Góc camera mặc định của mô hình 3D (độ). */
  camera: {
    yawDeg: 37,
    pitchDeg: 27,
  },

  /** Màu cọ chọn sẵn khi mở màn Giải theo màu. */
  defaultBrushColor: 'R' as Face,

  /** Số nước trộn mặc định ở từng chế độ. */
  scrambleLength: {
    simulation: 20,
    colorGuide: 12,
    trainingFull: 20,
    trainingCross: 8,
  },

  /** Giới hạn tối đa số nước khi nhập chuỗi thuật toán và độ sâu bộ giải. */
  maxAlgorithmMoves: 500,
  solverMaxDepth: 30,
} as const

export const playbackConfig = {
  speeds: [0.5, 1, 1.5, 2] as const,
  defaultSpeed: 1,
  reducedMotionMs: 30,
  simulationTurnMs: 360,
  simulationStepDelayMs: 120,
  playerTurnMs: 340,
  playerStepDelayMs: 950,
  trainingTurnMs: 160,
  guideTurnMs: 200,
  guideStepDelayMs: 45,
} as const

export const algorithmPresets = [
  { name: 'Sexy Move', alg: "R U R' U'" },
  { name: 'Sune', alg: "R U R' U R U2 R'" },
  { name: 'T-Perm', alg: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  { name: 'Caro', alg: 'M2 E2 S2' },
  { name: '6 chấm tâm', alg: "U D' R L' F B' U D'" },
] as const

export const storageKeys = {
  theme: 'rubiklab-theme-v1',
  trainingResults: 'rubiklab-training-results-v1',
  trainingAutoTimer: 'rubiklab-auto-timer-v1',
  maxTrainingResults: 200,
} as const
