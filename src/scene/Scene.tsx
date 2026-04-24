import { Canvas } from '@react-three/fiber'
import { Grid, OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import { memo, Suspense, useEffect, useRef } from 'react'
import * as THREE from 'three'

import { ROOM } from '../catalog'
import { useStore } from '../store'
import { Floor } from './Floor'
import { Furniture } from './Furniture'
import { Ghost } from './Ghost'
import { Room } from './Room'
import { WallTargets } from './WallTargets'

function Lights() {
  const dirRef = useRef<THREE.DirectionalLight>(null)

  useEffect(() => {
    const l = dirRef.current
    if (!l) return
    l.shadow.camera.left = -6
    l.shadow.camera.right = 6
    l.shadow.camera.top = 6
    l.shadow.camera.bottom = -6
    l.shadow.camera.near = 0.1
    l.shadow.camera.far = 20
    l.shadow.mapSize.set(1024, 1024)
    l.shadow.bias = -0.0005
    l.shadow.camera.updateProjectionMatrix()
  }, [])

  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#ffffff', '#b8c0ce', 0.35]} />
      <directionalLight
        ref={dirRef}
        position={[4, 8, 5]}
        intensity={1.1}
        castShadow
      />
    </>
  )
}

/**
 * Triggers R3F re-renders (and thus redraws under frameloop="demand") whenever
 * scene-relevant state changes.
 */
function Invalidator() {
  useStore((s) => s.items)
  useStore((s) => s.selectedId)
  useStore((s) => s.collisions)
  useStore((s) => s.placingType)
  useStore((s) => s.cameraMode)
  useStore((s) => s.gridSnap)
  return null
}

function CamerasAndControls() {
  const mode = useStore((s) => s.cameraMode)
  const placingType = useStore((s) => s.placingType)
  const manipulating = useStore((s) => s.manipulating)

  // Left-drag on empty space orbits the camera. When the pointer lands on an
  // item, Furniture's handler calls `stopImmediatePropagation()` so this
  // listener never receives the event — no hover-state dance required.
  const leftCanOrbit = placingType === null && !manipulating
  const orbitEnabled = !manipulating

  // `key` forces React to fully remount the camera + controls on mode change
  // so OrbitControls never holds a dangling ref to the previous camera.
  if (mode === 'top') {
    return (
      <group key="top">
        <OrthographicCamera
          makeDefault
          position={[0, 12, 0]}
          zoom={60}
          near={0.1}
          far={100}
        />
        <OrbitControls
          enabled={orbitEnabled}
          enableRotate={false}
          enablePan
          enableZoom
          mouseButtons={{
            ...(leftCanOrbit ? { LEFT: THREE.MOUSE.PAN } : {}),
            MIDDLE: THREE.MOUSE.PAN,
            RIGHT: THREE.MOUSE.PAN,
          }}
        />
      </group>
    )
  }

  return (
    <group key="persp">
      <PerspectiveCamera makeDefault position={[4, 5.5, 7]} fov={45} />
      <OrbitControls
        enabled={orbitEnabled}
        target={[0, 0.8, 0]}
        enableRotate
        enablePan
        enableZoom
        maxPolarAngle={Math.PI / 2.05}
        minDistance={3}
        maxDistance={20}
        mouseButtons={{
          ...(leftCanOrbit ? { LEFT: THREE.MOUSE.ROTATE } : {}),
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE,
        }}
      />
    </group>
  )
}

function SceneImpl() {
  return (
    <Canvas
      shadows
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      scene={{ background: new THREE.Color('#0b0f14') }}
    >
      <Invalidator />
      <CamerasAndControls />
      <Lights />

      <Grid
        args={[ROOM.width * 2, ROOM.depth * 2]}
        cellSize={0.25}
        cellColor="#26324a"
        sectionSize={1}
        sectionColor="#394660"
        sectionThickness={1.2}
        fadeDistance={20}
        fadeStrength={1}
        infiniteGrid={false}
        position={[0, 0.001, 0]}
      />

      <Room />
      <Floor />
      <WallTargets />
      {/* glTF models load asynchronously — Suspense keeps the rest of the
          scene on-screen while they stream in. */}
      <Suspense fallback={null}>
        <Furniture />
      </Suspense>
      <Ghost />
    </Canvas>
  )
}

export const Scene = memo(SceneImpl)
