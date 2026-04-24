import { useGLTF } from '@react-three/drei'
import { ThreeEvent, useThree } from '@react-three/fiber'
import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react'
import * as THREE from 'three'

import { CATALOG, CATALOG_ORDER, ROOM } from '../catalog'
import { flattenGltf } from '../gltf'
import { snapAngle } from '../math'
import { useStore } from '../store'
import type { FurnitureType, Item, WallSide } from '../types'

const BASE = new THREE.Color('#ffffff')
const SELECTED = new THREE.Color('#6ee7ff')
const COLLIDING = new THREE.Color('#ff7a7a')

// Reusable scratch objects — no per-frame allocations.
const scratchPos = new THREE.Vector3()
const scratchQuat = new THREE.Quaternion()
const scratchOne = new THREE.Vector3(1, 1, 1)
const scratchItem = new THREE.Matrix4()
const scratchFinal = new THREE.Matrix4()
const Y_AXIS = new THREE.Vector3(0, 1, 0)

const CAPACITY = 64

// Preload all glTF-backed assets so the first mount doesn't hit the network.
CATALOG_ORDER.forEach((t) => {
  const url = CATALOG[t].gltfUrl
  if (url) useGLTF.preload(url)
})

interface TypeLayerProps {
  type: FurnitureType
  items: Item[]
  selectedId: string | null
  collisions: Set<string>
  onPointerDown: (e: ThreeEvent<PointerEvent>, item: Item) => void
}

/**
 * One furniture type → one render source → one or more InstancedMeshes.
 *
 * glTF-backed items use one InstancedMesh per sub-mesh:
 *   finalMatrix = itemTransform × normalization × part.worldMatrix
 *
 * Simple planner helpers such as the desk mirror can render as a box while
 * still taking part in the same placement, collision and selection system.
 */
function TypeLayer({
  type,
  items,
  selectedId,
  collisions,
  onPointerDown,
}: TypeLayerProps) {
  const def = CATALOG[type]
  const gltf = def.gltfUrl ? useGLTF(def.gltfUrl) : null

  const flat = useMemo(
    () => (gltf ? flattenGltf(gltf.scene, def.size) : null),
    [gltf, def.size]
  )

  const boxGeometry = useMemo(() => {
    if (def.render !== 'box') return null
    return new THREE.BoxGeometry(...def.size)
  }, [def])

  const boxMaterial = useMemo(() => {
    if (def.render !== 'box') return null
    return new THREE.MeshStandardMaterial({
      color: '#dbe6f2',
      metalness: 0.2,
      roughness: 0.45,
    })
  }, [def])

  const partCount = flat?.parts.length ?? 1
  const meshRefs = useRef<(THREE.InstancedMesh | null)[]>([])
  if (meshRefs.current.length !== partCount) {
    meshRefs.current = new Array(partCount).fill(null)
  }

  useLayoutEffect(() => {
    const count = Math.min(items.length, CAPACITY)

    for (let p = 0; p < partCount; p++) {
      const inst = meshRefs.current[p]
      if (!inst) continue
      inst.count = count

      for (let i = 0; i < count; i++) {
        const it = items[i]
        const y = def.placement === 'wall'
          ? (it.y ?? def.mountHeight ?? def.size[1] / 2) - (flat ? def.size[1] / 2 : 0)
          : flat
            ? 0
            : def.size[1] / 2
        scratchPos.set(it.x, y, it.z)
        scratchQuat.setFromAxisAngle(Y_AXIS, it.rotation)
        scratchItem.compose(scratchPos, scratchQuat, scratchOne)
        scratchFinal.copy(scratchItem)
        if (flat) {
          const part = flat.parts[p]
          scratchFinal.multiply(flat.normalization).multiply(part.worldMatrix)
        }
        inst.setMatrixAt(i, scratchFinal)

        const tint = collisions.has(it.id)
          ? COLLIDING
          : it.id === selectedId
            ? SELECTED
            : BASE
        inst.setColorAt(i, tint)
      }

      inst.instanceMatrix.needsUpdate = true
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true
      inst.computeBoundingSphere()
    }
  }, [items, selectedId, collisions, flat, partCount])

  const handleDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.instanceId === undefined) return
    const item = items[e.instanceId]
    if (!item) return
    onPointerDown(e, item)
  }

  return (
    <group>
      {flat
        ? flat.parts.map((part, p) => (
            <instancedMesh
              key={p}
              ref={(el) => {
                meshRefs.current[p] = el
              }}
              args={[part.geometry, part.material, CAPACITY]}
              castShadow
              receiveShadow
              onPointerDown={handleDown}
            >
              <instancedBufferAttribute
                attach="instanceColor"
                args={[new Float32Array(CAPACITY * 3).fill(1), 3]}
              />
            </instancedMesh>
          ))
        : boxGeometry &&
          boxMaterial && (
            <instancedMesh
              key="box"
              ref={(el) => {
                meshRefs.current[0] = el
              }}
              args={[boxGeometry, boxMaterial, CAPACITY]}
              castShadow
              receiveShadow
              onPointerDown={handleDown}
            >
              <instancedBufferAttribute
                attach="instanceColor"
                args={[new Float32Array(CAPACITY * 3).fill(1), 3]}
              />
            </instancedMesh>
          )}
    </group>
  )
}

const MemoTypeLayer = memo(TypeLayer)

type DragMode = 'none' | 'move' | 'rotate'

interface DragState {
  mode: DragMode
  id: string | null
  pointerId: number | null
  offsetX: number
  offsetY: number
  offsetZ: number
  wall: WallSide | null
  startCursorAngle: number
  startRotation: number
  itemCenterX: number
  itemCenterZ: number
}

function emptyDrag(): DragState {
  return {
    mode: 'none',
    id: null,
    pointerId: null,
    offsetX: 0,
    offsetY: 0,
    offsetZ: 0,
    wall: null,
    startCursorAngle: 0,
    startRotation: 0,
    itemCenterX: 0,
    itemCenterZ: 0,
  }
}

/**
 * Top-level furniture manager — partitions items by type and owns the drag
 * gestures. Left button = move, right button = dial rotate, Shift disables
 * the 15° snap.
 */
function FurnitureImpl() {
  const { invalidate, camera, gl } = useThree()
  const items = useStore((s) => s.items)
  const selectedId = useStore((s) => s.selectedId)
  const collisions = useStore((s) => s.collisions)
  const selectAction = useStore((s) => s.select)
  const moveAction = useStore((s) => s.move)
  const moveOnWallAction = useStore((s) => s.moveOnWall)
  const setRotationAction = useStore((s) => s.setRotation)
  const setManipulating = useStore((s) => s.setManipulating)

  const byType = useMemo(() => {
    const map = Object.fromEntries(
      CATALOG_ORDER.map((type) => [type, [] as Item[]])
    ) as Record<FurnitureType, Item[]>
    for (const it of items) map[it.type].push(it)
    return map
  }, [items])

  const drag = useRef<DragState>(emptyDrag())

  const localRay = useMemo(() => new THREE.Raycaster(), [])
  const floorPlane = useMemo(() => new THREE.Plane(Y_AXIS, 0), [])
  const wallPlane = useMemo(() => new THREE.Plane(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const hit = useMemo(() => new THREE.Vector3(), [])

  const rayToFloor = (clientX: number, clientY: number): THREE.Vector3 | null => {
    const rect = gl.domElement.getBoundingClientRect()
    ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    )
    localRay.setFromCamera(ndc, camera)
    return localRay.ray.intersectPlane(floorPlane, hit) ? hit : null
  }

  const rayToWall = (
    wall: WallSide,
    clientX: number,
    clientY: number
  ): THREE.Vector3 | null => {
    const rect = gl.domElement.getBoundingClientRect()
    ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    )
    localRay.setFromCamera(ndc, camera)

    if (wall === 'north') {
      wallPlane.setFromNormalAndCoplanarPoint(
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 0, -ROOM.depth / 2)
      )
    } else {
      const normal = wall === 'east'
        ? new THREE.Vector3(-1, 0, 0)
        : new THREE.Vector3(1, 0, 0)
      wallPlane.setFromNormalAndCoplanarPoint(
        normal,
        new THREE.Vector3(wall === 'east' ? ROOM.width / 2 : -ROOM.width / 2, 0, 0)
      )
    }

    return localRay.ray.intersectPlane(wallPlane, hit) ? hit : null
  }

  const handleDown = (e: ThreeEvent<PointerEvent>, item: Item) => {
    // During placement, don't intercept clicks — let them fall through to
    // the floor so the user can drop a new item on top of an existing one.
    if (useStore.getState().placingType) return
    const def = CATALOG[item.type]
    if (def.placement === 'wall' && e.button !== 0) return
    if (def.placement === 'floor' && e.button !== 0 && e.button !== 2) return

    // Stop the native event before OrbitControls' canvas listener runs.
    // R3F's listener is registered earlier in the mount order, so we win
    // the race and OrbitControls never sees this pointerdown.
    e.stopPropagation()
    e.nativeEvent.stopImmediatePropagation()

    selectAction(item.id)
    const p = def.placement === 'wall' && item.wall
      ? rayToWall(item.wall, e.clientX, e.clientY)
      : rayToFloor(e.clientX, e.clientY)
    if (!p) {
      invalidate()
      return
    }

    if (e.button === 0) {
      drag.current = {
        mode: 'move',
        id: item.id,
        pointerId: e.pointerId,
        offsetX: item.x - p.x,
        offsetY: (item.y ?? def.size[1] / 2) - p.y,
        offsetZ: item.z - p.z,
        wall: item.wall ?? null,
        startCursorAngle: 0,
        startRotation: 0,
        itemCenterX: item.x,
        itemCenterZ: item.z,
      }
    } else {
      drag.current = {
        mode: 'rotate',
        id: item.id,
        pointerId: e.pointerId,
        offsetX: 0,
        offsetY: 0,
        offsetZ: 0,
        wall: null,
        startCursorAngle: Math.atan2(p.z - item.z, p.x - item.x),
        startRotation: item.rotation,
        itemCenterX: item.x,
        itemCenterZ: item.z,
      }
    }

    try {
      gl.domElement.setPointerCapture?.(e.pointerId)
    } catch {
      // Synthetic/test events can't be captured — harmless.
    }
    setManipulating(true)
    invalidate()
  }

  useEffect(() => {
    const dom = gl.domElement

    const onMove = (e: PointerEvent) => {
      const d = drag.current
      if (d.mode === 'none' || !d.id) return
      const item = useStore.getState().items.find((it) => it.id === d.id)
      if (!item) return
      const def = CATALOG[item.type]
      const p = def.placement === 'wall' && d.wall
        ? rayToWall(d.wall, e.clientX, e.clientY)
        : rayToFloor(e.clientX, e.clientY)
      if (!p) return

      if (d.mode === 'move') {
        if (def.placement === 'wall' && d.wall) {
          moveOnWallAction(
            d.id,
            d.wall,
            p.x + d.offsetX,
            p.y + d.offsetY,
            p.z + d.offsetZ
          )
        } else {
          moveAction(d.id, p.x + d.offsetX, p.z + d.offsetZ)
        }
      } else if (d.mode === 'rotate') {
        const cursorAngle = Math.atan2(p.z - d.itemCenterZ, p.x - d.itemCenterX)
        const delta = cursorAngle - d.startCursorAngle
        let next = d.startRotation + delta
        if (!e.shiftKey) next = snapAngle(next)
        setRotationAction(d.id, next)
      }
      invalidate()
    }

    const onUp = () => {
      if (drag.current.pointerId !== null) {
        try {
          dom.releasePointerCapture?.(drag.current.pointerId)
        } catch {
          // ignore
        }
      }
      if (drag.current.mode !== 'none') {
        setManipulating(false)
      }
      drag.current = emptyDrag()
    }

    // Suppress the native context menu on right-click so rotate isn't
    // interrupted by the browser's menu popping up.
    const onContext = (e: MouseEvent) => {
      e.preventDefault()
    }

    dom.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    dom.addEventListener('contextmenu', onContext)
    return () => {
      dom.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      dom.removeEventListener('contextmenu', onContext)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    gl,
    moveAction,
    moveOnWallAction,
    setRotationAction,
    setManipulating,
    invalidate,
  ])

  return (
    <group>
      {CATALOG_ORDER.map((type) => (
        <MemoTypeLayer
          key={type}
          type={type}
          items={byType[type]}
          selectedId={selectedId}
          collisions={collisions}
          onPointerDown={handleDown}
        />
      ))}
    </group>
  )
}

export const Furniture = memo(FurnitureImpl)
