import { useEffect, useRef } from 'react'
import { Keyboard, Moon, Sun } from 'lucide-react'
import { IconButton } from '@/components/ui'
import { appPages, type PageId } from './routes'

export interface HeaderProps {
  page: PageId
  disabled: boolean
  dark: boolean
  onNavigate: (page: PageId) => void
  onOpenShortcuts: () => void
  onToggleTheme: () => void
}

export function Header({
  page,
  disabled,
  dark,
  onNavigate,
  onOpenShortcuts,
  onToggleTheme,
}: HeaderProps) {
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const syncHeader = () => headerRef.current?.classList.toggle('compact', window.scrollY > 16)
    syncHeader()
    window.addEventListener('scroll', syncHeader, { passive: true })
    return () => window.removeEventListener('scroll', syncHeader)
  }, [])

  return (
    <header ref={headerRef}>
      <div className="wrap top">
        <div className="brand">
          <img src="./cube.svg" alt="" />
          Rubik<span>Lab</span>
        </div>
        <nav aria-label="Điều hướng chính">
          {appPages.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              disabled={disabled}
              aria-current={page === id ? 'page' : undefined}
              onClick={() => onNavigate(id)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        <div className="actions tools">
          <button className="shortcut" aria-label="Phím tắt" onClick={onOpenShortcuts}>
            <Keyboard />
            <span>Phím tắt</span>
          </button>
          <div className="divider" />
          <IconButton label={dark ? 'Giao diện sáng' : 'Giao diện tối'} onClick={onToggleTheme}>
            {dark ? <Sun /> : <Moon />}
          </IconButton>
        </div>
      </div>
    </header>
  )
}
