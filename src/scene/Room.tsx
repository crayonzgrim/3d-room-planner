import { memo, useMemo } from 'react'
import * as THREE from 'three'

import { ROOM } from '../catalog'

/**
 * Static room geometry: floor and four thin walls.
 * Memoized so React never rebuilds it on unrelated state changes.
 */
function RoomImpl() {
  const floorMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#e6e2d6',
        roughness: 0.9,
        metalness: 0,
      }),
    []
  )
  const wallMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f5f2ea',
        roughness: 0.95,
        metalness: 0,
      }),
    []
  )

  const t = 0.1
  const w = ROOM.width
  const d = ROOM.depth
  const h = ROOM.height

  return (
    <group>
      {/* Floor (non-raycastable — the dedicated Floor component handles that) */}
      <mesh
        position={[0, -0.001, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        material={floorMaterial}
      >
        <planeGeometry args={[w, d]} />
      </mesh>

      {/* Dollhouse layout: three walls, south side open to the camera. */}
      {/* North wall (-Z, far from default camera) */}
      <mesh
        position={[0, h / 2, -d / 2 - t / 2]}
        receiveShadow
        material={wallMaterial}
      >
        <boxGeometry args={[w + t * 2, h, t]} />
      </mesh>
      {/* East wall (+X) */}
      <mesh
        position={[w / 2 + t / 2, h / 2, 0]}
        receiveShadow
        material={wallMaterial}
      >
        <boxGeometry args={[t, h, d]} />
      </mesh>
      {/* West wall (-X) */}
      <mesh
        position={[-w / 2 - t / 2, h / 2, 0]}
        receiveShadow
        material={wallMaterial}
      >
        <boxGeometry args={[t, h, d]} />
      </mesh>
    </group>
  )
}

export const Room = memo(RoomImpl)
