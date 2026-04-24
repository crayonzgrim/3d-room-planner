import { useEffect } from 'react'

import { useStore } from '../store'

/**
 * Global keyboard shortcuts for the planner.
 * Lives outside the Canvas so we can freely read/write Zustand state.
 */
export function useKeyboard(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Don't hijack typing in text inputs
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return
      }

      const s = useStore.getState()

      switch (e.key) {
        case 'Escape':
          if (s.placingType) s.cancelPlacing()
          else s.select(null)
          break
        case 'Delete':
        case 'Backspace':
          if (s.selectedId) {
            e.preventDefault()
            s.remove(s.selectedId)
          }
          break
        case 'r':
        case 'R':
          if (s.selectedId) s.rotateStep(s.selectedId)
          break
        case 'g':
        case 'G':
          s.toggleSnap()
          break
        case '?':
          s.toggleHelp()
          break
        default:
          break
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
