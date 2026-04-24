import { memo, useRef } from 'react'

import { createLayoutJson, parseLayoutJson } from '../storage'
import { useStore } from '../store'

function Pill({
  active,
  onClick,
  children,
}: {
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={[
        'rounded-md px-3 py-1.5 text-sm font-medium transition',
        active
          ? 'bg-accent text-ink-900'
          : 'bg-ink-700/80 text-ink-100 hover:bg-ink-600',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

function ToolbarImpl() {
  const cameraMode = useStore((s) => s.cameraMode)
  const gridSnap = useStore((s) => s.gridSnap)
  const items = useStore((s) => s.items)
  const itemCount = useStore((s) => s.items.length)
  const collisionCount = useStore((s) => s.collisions.size)

  const setCamera = useStore((s) => s.setCamera)
  const toggleSnap = useStore((s) => s.toggleSnap)
  const replaceAll = useStore((s) => s.replaceAll)
  const clearAll = useStore((s) => s.clearAll)
  const toggleHelp = useStore((s) => s.toggleHelp)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const exportLayout = () => {
    const blob = new Blob([createLayoutJson(items)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'tiny-room-layout.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const importLayout = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        replaceAll(parseLayoutJson(String(reader.result ?? '')))
      } catch {
        window.alert('Could not import this layout JSON.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-ink-700 bg-ink-800/90 px-3 py-2 backdrop-blur-sm">
      <div className="flex items-center gap-1 rounded-md bg-ink-900/60 p-1">
        <Pill active={cameraMode === 'perspective'} onClick={() => setCamera('perspective')}>
          3D
        </Pill>
        <Pill active={cameraMode === 'top'} onClick={() => setCamera('top')}>
          Top
        </Pill>
      </div>

      <div className="h-6 w-px bg-ink-700" />

      <Pill active={gridSnap} onClick={toggleSnap}>
        Snap
      </Pill>

      <div className="h-6 w-px bg-ink-700" />

      <button
        onClick={exportLayout}
        className="rounded-md border border-ink-600 px-3 py-1.5 text-sm text-ink-100 transition hover:border-accent hover:text-accent"
      >
        Export
      </button>
      <button
        onClick={() => fileInputRef.current?.click()}
        className="rounded-md border border-ink-600 px-3 py-1.5 text-sm text-ink-100 transition hover:border-accent hover:text-accent"
      >
        Import
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          importLayout(e.currentTarget.files?.[0])
          e.currentTarget.value = ''
        }}
      />

      <div className="h-6 w-px bg-ink-700" />

      <button
        onClick={clearAll}
        className="rounded-md border border-ink-600 px-3 py-1.5 text-sm text-ink-100 transition hover:border-accent-hot hover:text-accent-hot"
      >
        Clear
      </button>
      <button
        onClick={toggleHelp}
        className="rounded-md border border-ink-600 px-3 py-1.5 text-sm text-ink-300 transition hover:border-accent hover:text-accent"
      >
        ?
      </button>

      <div className="h-6 w-px bg-ink-700" />

      <div className="flex items-center gap-3 font-mono text-xs text-ink-300">
        <span>
          items: <span className="text-ink-100">{itemCount}</span>
        </span>
        <span>
          collisions:{' '}
          <span className={collisionCount > 0 ? 'text-accent-hot' : 'text-ink-100'}>
            {collisionCount}
          </span>
        </span>
      </div>
    </div>
  )
}

export const Toolbar = memo(ToolbarImpl)
