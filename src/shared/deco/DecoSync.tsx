import { useEffect } from 'react'
import { useToday } from '../lib/useToday'
import { usePerson } from '../person'
import { useTheme } from '../theme'
import { cssVars } from './logic'
import { useDeco } from './useDeco'

/** Pose les couleurs et le fond choisis sur <html> : les écrans suivent par leurs variables CSS. */
export function DecoSync() {
  const { me } = usePerson()
  const { theme } = useTheme()
  const { mine, theirs } = useDeco()
  const today = useToday()
  const key = JSON.stringify(cssVars({ me, mine, theirs, theme, today }))

  useEffect(() => {
    const root = document.documentElement
    const vars = Object.entries(JSON.parse(key) as Record<string, string>)
    const recolorBar = () => {
      const bg = getComputedStyle(root).getPropertyValue('--color-bg-top').trim()
      if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
    }
    vars.forEach(([name, value]) => root.style.setProperty(name, value))
    recolorBar()
    return () => {
      vars.forEach(([name]) => root.style.removeProperty(name))
      recolorBar()
    }
  }, [key])
  return null
}
