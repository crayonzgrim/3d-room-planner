import { useFrame, useThree } from '@react-three/fiber'
import { memo, useMemo, useRef } from 'react'
import * as THREE from 'three'

import { CATALOG } from '../catalog'
import { snapToGrid } from '../math'
import { useStore } from '../store'

const Y_AXIS = new THREE.Vector3(0, 1, 0)

/**
 * Translucent preview that follows the cursor while placement mode is active.
 * Reads the mouse position via useFrame → no React re-renders on pointer move.
 */
function GhostImpl() {
  const placingType = useStore((s) => s.placingType)
  const gridSnap = useStore((s) => s.gridSnap)
  const { pointer, camera } = useThree()

  const group = useRef<THREE.Group>(null!)
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const plane = useMemo(() => new THREE.Plane(Y_AXIS, 0), [])
  const hit = useMemo(() => new THREE.Vector3(), [])

  const def = placingType ? CATALOG[placingType] : null
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: def?.color ?? '#ffffff',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    [def?.color]
  )

  useFrame(() => {
    const g = group.current
    if (!g || !def || def.placement === 'wall') {
      if (g) g.visible = false
      return
    }
    ray.setFromCamera(pointer, camera)
    if (!ray.ray.intersectPlane(plane, hit)) {
      g.visible = false
      return
    }
    g.visible = true
    const x = gridSnap ? snapToGrid(hit.x) : hit.x
    const z = gridSnap ? snapToGrid(hit.z) : hit.z
    // The placement ghost is a simple box preview — center it so its bottom
    // sits on the floor (half the item's height above y=0).
    g.position.set(x, def.size[1] / 2, z)
  })

  if (!def || def.placement === 'wall') return null

  return (
    <group ref={group}>
      <mesh material={material}>
        <boxGeometry args={def.size} />
      </mesh>
    </group>
  )
}

export const Ghost = memo(GhostImpl)
