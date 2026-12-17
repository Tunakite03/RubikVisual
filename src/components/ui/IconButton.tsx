import type { ReactNode } from 'react'

export interface IconButtonProps {
  label: string
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}

export function IconButton({ label, children, onClick, disabled = false }: IconButtonProps) {
  return (
    <button className="icon" title={label} aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )
}
