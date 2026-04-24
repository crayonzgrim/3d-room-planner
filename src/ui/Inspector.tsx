import { memo } from 'react'

import { CATALOG } from '../catalog'
import { useStore } from '../store'

function InspectorImpl() {
  const selectedId = useStore((s) => s.selectedId)
  const items = useStore((s) => s.items)
  const collisions = useStore((s) => s.collisions)
  const rotate = useStore((s) => s.rotateStep)
  const remove = useStore((s) => s.remove)

  const item = items.find((it) => it.id === selectedId)
  if (!item) return null

  const def = CATALOG[item.type]
  const colliding = collisions.has(item.id)
  const wallMounted = def.placement === 'wall'

  return (
    <aside className="pointer-events-auto w-64 rounded-lg border border-ink-700 bg-ink-800/90 p-4 text-ink-100 backdrop-blur-sm">
      <header className="mb-3 flex items-center justify-between">
        <h3 className="font-mono text-sm uppercase tracking-widest text-ink-300">
          Selection
        </h3>
        <span
          className="h-3 w-3 rounded-sm"
          style={{ background: def.color }}
        />
      </header>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-xs">
        <dt className="text-ink-300">type</dt>
        <dd>{def.label}</dd>
        <dt className="text-ink-300">x</dt>
        <dd>{item.x.toFixed(2)} m</dd>
        <dt className="text-ink-300">z</dt>
        <dd>{item.z.toFixed(2)} m</dd>
        {wallMounted ? (
          <>
            <dt className="text-ink-300">height</dt>
            <dd>{(item.y ?? def.mountHeight ?? 0).toFixed(2)} m</dd>
            <dt className="text-ink-300">wall</dt>
            <dd>{item.wall ?? 'north'}</dd>
          </>
        ) : (
          <>
            <dt className="text-ink-300">rot</dt>
            <dd>{((item.rotation * 180) / Math.PI).toFixed(1)}°</dd>
          </>
        )}
        <dt className="text-ink-300">size</dt>
        <dd>
          {def.size[0]} × {def.size[2]} m
        </dd>
        <dt className="text-ink-300">status</dt>
        <dd className={colliding ? 'text-accent-hot' : 'text-accent'}>
          {colliding ? 'overlap' : 'ok'}
        </dd>
      </dl>

      <div className="mt-4 flex gap-2">
        <button
          onClick={() => rotate(item.id)}
          disabled={wallMounted}
          className="flex-1 rounded-md bg-ink-700 px-2 py-1.5 text-sm hover:bg-ink-600"
        >
          {wallMounted ? 'Wall fixed' : 'Rotate 90°'}
        </button>
        <button
          onClick={() => remove(item.id)}
          className="flex-1 rounded-md border border-accent-hot/60 px-2 py-1.5 text-sm text-accent-hot hover:bg-accent-hot/10"
        >
          Delete
        </button>
      </div>
    </aside>
  )
}

export const Inspector = memo(InspectorImpl)
