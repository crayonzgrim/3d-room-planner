import { memo } from 'react'

import { useStore } from '../store'

const KEYS: Array<[string, string]> = [
  ['Click catalog + floor', 'Place furniture'],
  ['Click item', 'Select'],
  ['Left-drag item', 'Move on floor'],
  ['Right-drag item', 'Rotate (Shift = free angle)'],
  ['Left-drag empty', 'Orbit camera'],
  ['Right-drag empty', 'Orbit (3D) / Pan (Top)'],
  ['R', 'Rotate 90°'],
  ['Del / Backspace', 'Delete selection'],
  ['G', 'Toggle grid snap'],
  ['Esc', 'Deselect / cancel placing'],
  ['Wheel', 'Zoom'],
]

function HelpImpl() {
  const show = useStore((s) => s.showHelp)
  const toggle = useStore((s) => s.toggleHelp)
  if (!show) return null

  return (
    <div className="pointer-events-auto absolute bottom-4 right-4 w-72 rounded-lg border border-ink-700 bg-ink-800/90 p-4 text-ink-100 backdrop-blur-sm">
      <header className="mb-2 flex items-center justify-between">
        <h3 className="font-mono text-sm uppercase tracking-widest text-ink-300">
          Controls
        </h3>
        <button
          onClick={toggle}
          className="text-ink-300 hover:text-accent"
          aria-label="close"
        >
          ×
        </button>
      </header>
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-xs">
        {KEYS.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-mono text-ink-300">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export const Help = memo(HelpImpl)
