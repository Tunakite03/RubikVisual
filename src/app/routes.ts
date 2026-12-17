import { BookOpen, Box, Target, type LucideIcon } from 'lucide-react'

export type PageId = 'simulation' | 'guide' | 'training'

export interface PageMeta {
  id: PageId
  label: string
  icon: LucideIcon
}

export const TRAINING_HASH = '#huan-luyen'

export const appPages: readonly PageMeta[] = [
  { id: 'simulation', label: 'Mô phỏng', icon: Box },
  { id: 'guide', label: 'Hướng dẫn giải', icon: BookOpen },
  { id: 'training', label: 'Huấn luyện', icon: Target },
] as const

export function pageFromHistoryState(state: unknown): PageId {
  const page = (state as { page?: unknown } | null)?.page
  if (page === 'guide' || page === 1) return 'guide'
  if (page === 'training' || page === 2) return 'training'
  return 'simulation'
}
