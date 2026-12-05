import React from 'react'
import { getShortcutPlatform } from '@/lib/keyboard/shortcut-platform'

export function useCtrlHeld(): boolean {
  const [held, setHeld] = React.useState(false)
  React.useEffect(() => {
    const modifierKey = getShortcutPlatform() === 'darwin' ? 'Meta' : 'Control'
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === modifierKey) {
        setHeld(true)
      }
    }
    const onKeyUp = (event: KeyboardEvent): void => {
      if (event.key === modifierKey) {
        setHeld(false)
      }
    }
    const release = (): void => setHeld(false)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', release)
    }
  }, [])
  return held
}
