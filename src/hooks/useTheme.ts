import { useEffect, useState } from 'react'
import { storageKeys } from '@/config'

function loadTheme(): boolean {
  try {
    const saved = localStorage.getItem(storageKeys.theme)
    if (saved === 'dark') return true
    if (saved === 'light') return false
  } catch {
    // Ignore storage errors
  }
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches
}

export function useTheme() {
  const [dark, setDark] = useState<boolean>(loadTheme)

  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem(storageKeys.theme, dark ? 'dark' : 'light')
    } catch {
      // Ignore storage errors
    }
  }, [dark])

  return { dark, setDark, toggleDark: () => setDark((prev) => !prev) }
}
