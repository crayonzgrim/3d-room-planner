import { ThreeEvent, useThree } from '@react-three/fiber'
import { memo, useCallback, useRef } from 'react'
import * as THREE from 'three'

import { CATALOG, ROOM } from '../catalog'
import { useStore } from '../store'

/**
 * Dedicated raycast target for mouse → floor-plane intersections.
 * Used for both placement and drag-move. Kept invisible but receives pointer
 * events — split from the visible floor so a single mesh handles interactions.
 */
function FloorImpl() {
  const { invalidate } = useThree()
  const meshRef = useRef<THREE.Mesh>(null!)

  const placingType = useStore((s) => s.placingType)
  const placeAt = useStore((s) => s.placeAt)
  const select = useStore((s) => s.select)

  const onPointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      // Only respond to left-click
      if (e.button !== 0) return
      e.stopPropagation()

      if (placingType && CATALOG[placingType].placement === 'floor') {
        placeAt(e.point.x, e.point.z)
        invalidate()
      } else if (placingType) {
        return
      } else {
        // Clicking empty floor clears selection
        select(null)
        invalidate()
      }
    },
    [placingType, placeAt, select, invalidate]
  )

  return (
    <mesh
      ref={meshRef}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      onPointerDown={onPointerDown}
      /* Receive events but do not render — the Room component draws the floor */
      visible={false}
    >
      <planeGeometry args={[ROOM.width, ROOM.depth]} />
      <meshBasicMaterial />
    </mesh>
  )
}

export const Floor = memo(FloorImpl)
