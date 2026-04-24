import { useKeyboard } from './hooks/useKeyboard'
import { Scene } from './scene/Scene'
import { Catalog } from './ui/Catalog'
import { Help } from './ui/Help'
import { Inspector } from './ui/Inspector'
import { Toolbar } from './ui/Toolbar'

export default function App() {
  useKeyboard()

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-ink-900 text-ink-100">
      <Catalog />

      <main className="relative flex-1">
        <div className="absolute inset-0">
          <Scene />
        </div>

        {/* Overlay UI — pointer-events:none at the container level so the
            canvas receives clicks by default. Individual panels opt in. */}
        <div className="pointer-events-none absolute inset-0 p-4">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-2">
              <h1 className="pointer-events-auto select-none font-mono text-sm uppercase tracking-[0.3em] text-ink-300">
                Tiny Room Planner
              </h1>
              <p className="pointer-events-auto max-w-xs text-[11px] text-ink-300">
                Three.js + R3F · InstancedMesh · AABB collision · demand-driven
                render loop.
              </p>
            </div>
            <Toolbar />
          </div>

          <div className="mt-4 flex justify-end">
            <Inspector />
          </div>

          <Help />
        </div>
      </main>
    </div>
  )
}
