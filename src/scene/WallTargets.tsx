import { ThreeEvent, useThree } from '@react-three/fiber'
import { memo, useCallback } from 'react'
import * as THREE from 'three'

import { CATALOG, ROOM } from '../catalog'
import { useStore } from '../store'
import type { WallSide } from '../types'

interface WallTargetProps {
  wall: WallSide
  position: [number, number, number]
  rotation: [number, number, number]
  size: [number, number]
}

function WallTarget({ wall, position, rotation, size }: WallTargetProps) {
  const { invalidate } = useThree()
  const placingType = useStore((s) => s.placingType)
  const placeOnWall = useStore((s) => s.placeOnWall)

  const onPointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (e.button !== 0 || !placingType) return
      if (CATALOG[placingType].placement !== 'wall') return
      e.stopPropagation()
      placeOnWall(wall, e.point.x, e.point.y, e.point.z)
      invalidate()
    },
    [placingType, placeOnWall, wall, invalidate]
  )

  return (
    <mesh
      position={position}
      rotation={rotation}
      onPointerDown={onPointerDown}
      visible={false}
    >
      <planeGeometry args={size} />
      <meshBasicMaterial side={THREE.DoubleSide} />
    </mesh>
  )
}

function WallTargetsImpl() {
  return (
    <group>
      <WallTarget
        wall="north"
        position={[0, ROOM.height / 2, -ROOM.depth / 2]}
        rotation={[0, 0, 0]}
        size={[ROOM.width, ROOM.height]}
      />
      <WallTarget
        wall="east"
        position={[ROOM.width / 2, ROOM.height / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        size={[ROOM.depth, ROOM.height]}
      />
      <WallTarget
        wall="west"
        position={[-ROOM.width / 2, ROOM.height / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        size={[ROOM.depth, ROOM.height]}
      />
    </group>
  )
}

export const WallTargets = memo(WallTargetsImpl)
