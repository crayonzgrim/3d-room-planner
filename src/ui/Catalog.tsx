import { memo } from 'react'

import { CATEGORY_LABELS, CATALOG, CATALOG_ORDER } from '../catalog'
import { useStore } from '../store'
import type { FurnitureCategory, FurnitureType } from '../types'

function Thumb({ type, selected }: { type: FurnitureType; selected: boolean }) {
  const def = CATALOG[type]
  const [w, h, d] = def.size
  const aspect = w / d
  return (
    <div
      className="relative flex h-16 w-full items-center justify-center overflow-hidden rounded border transition"
      style={{
        borderColor: selected ? '#6ee7ff' : 'rgba(138,155,184,0.25)',
        background: 'linear-gradient(180deg, #111826 0%, #0b0f14 100%)',
      }}
    >
      {def.thumbnailUrl && (
        <img
          src={def.thumbnailUrl}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover opacity-85"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-white/5 via-transparent to-ink-900/40" />
      <div
        className={[
          'relative rounded-sm shadow',
          def.thumbnailUrl ? 'border border-white/25 bg-white/10 backdrop-blur-[1px]' : '',
        ].join(' ')}
        style={{
          background: def.thumbnailUrl ? 'rgba(255,255,255,0.08)' : def.color,
          width: Math.min(50, 50 * aspect),
          height: Math.min(36, 36 * (h / 1.5)),
        }}
      />
    </div>
  )
}

function CatalogImpl() {
  const placingType = useStore((s) => s.placingType)
  const startPlacing = useStore((s) => s.startPlacing)
  const cancelPlacing = useStore((s) => s.cancelPlacing)

  const groups = CATALOG_ORDER.reduce(
    (acc, type) => {
      acc[CATALOG[type].category].push(type)
      return acc
    },
    {
      sleep: [],
      living: [],
      work: [],
      storage: [],
      decor: [],
    } as Record<FurnitureCategory, FurnitureType[]>
  )

  return (
    <aside className="pointer-events-auto flex h-screen w-80 flex-col gap-3 border-r border-ink-700 bg-ink-800/90 p-4 text-ink-100 backdrop-blur-sm">
      <header className="flex items-center justify-between">
        <h2 className="font-mono text-sm uppercase tracking-widest text-ink-300">
          Catalog
        </h2>
        {placingType && (
          <button
            onClick={cancelPlacing}
            className="rounded border border-ink-500 px-2 py-0.5 text-xs text-ink-300 hover:border-accent hover:text-accent"
          >
            cancel
          </button>
        )}
      </header>

      <div className="space-y-4 overflow-y-auto pr-1">
        {(Object.keys(groups) as FurnitureCategory[]).map((category) => (
          <section key={category} className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-400">
                {CATEGORY_LABELS[category]}
              </h3>
              <span className="text-[10px] text-ink-500">
                {groups[category].length} items
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {groups[category].map((type) => {
                const def = CATALOG[type]
                const active = placingType === type
                return (
                  <button
                    key={type}
                    onClick={() => (active ? cancelPlacing() : startPlacing(type))}
                    className={[
                      'flex flex-col gap-1 rounded-md p-2 text-left transition',
                      active
                        ? 'bg-accent/15 ring-1 ring-accent'
                        : 'hover:bg-ink-700/70',
                    ].join(' ')}
                  >
                    <Thumb type={type} selected={active} />
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm leading-tight">{def.label}</span>
                      <span className="shrink-0 font-mono text-[10px] text-ink-300">
                        {def.size[0]}x{def.size[2]}m
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      <p className="mt-auto text-[11px] leading-snug text-ink-300">
        Pick an item, then click the floor or wall to place. Left-drag to move,
        right-drag to rotate (<kbd className="font-mono">Shift</kbd> = free
        angle for floor items). Left-drag the background to orbit the camera.
      </p>
    </aside>
  )
}

export const Catalog = memo(CatalogImpl)
