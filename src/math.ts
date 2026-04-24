import { CATALOG, GRID_SIZE, ROOM } from './catalog'
import type { Item, WallSide } from './types'

/** Angle snap increment for dial-drag rotation — 15° in radians. */
export const ROTATION_SNAP = Math.PI / 12

/** 2D point on the floor plane. */
export type Vec2 = readonly [number, number]

/**
 * The four world-space corners of an item's footprint, in floor-plane XZ.
 * Local corners at [±w/2, ±d/2] are rotated by the item's Y rotation and
 * translated to its (x, z) position.
 */
export function worldCorners(item: Item): Vec2[] {
  const [w, , d] = CATALOG[item.type].size
  const hw = w / 2
  const hd = d / 2
  const c = Math.cos(item.rotation)
  const s = Math.sin(item.rotation)
  // Rotation matrix in XZ plane: [ cos -sin ; sin cos ]
  // We treat (x, z) as (x, y) for the rotation — Y rotation in 3D acts on XZ.
  const local: Vec2[] = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ]
  return local.map(([lx, lz]) => [
    item.x + lx * c - lz * s,
    item.z + lx * s + lz * c,
  ])
}

export function wallRotation(wall: WallSide): number {
  switch (wall) {
    case 'north':
      return 0
    case 'east':
      return Math.PI / 2
    case 'west':
      return -Math.PI / 2
  }
}

/** Snap a scalar to the nearest multiple of `size`. */
export function snapToGrid(v: number, size = GRID_SIZE): number {
  return Math.round(v / size) * size
}

/** Snap an angle (radians) to the nearest multiple of `step`. */
export function snapAngle(angle: number, step = ROTATION_SNAP): number {
  return Math.round(angle / step) * step
}

/**
 * SAT (Separating Axis Theorem) overlap test for two oriented rectangles
 * in 2D. Four candidate axes: the edge normals of both boxes. If any axis
 * separates the projections, the boxes do not overlap.
 *
 * Classic technique from real-time collision detection — for axis-aligned
 * boxes the 4 axes reduce to 2 world axes and we get the simple AABB test
 * as a special case.
 */
export function obbOverlap(a: Item, b: Item): boolean {
  if (CATALOG[a.type].placement === 'wall' || CATALOG[b.type].placement === 'wall') {
    return false
  }

  const axes: Vec2[] = [
    [Math.cos(a.rotation), Math.sin(a.rotation)],
    [-Math.sin(a.rotation), Math.cos(a.rotation)],
    [Math.cos(b.rotation), Math.sin(b.rotation)],
    [-Math.sin(b.rotation), Math.cos(b.rotation)],
  ]
  const ca = worldCorners(a)
  const cb = worldCorners(b)
  for (const [ax, az] of axes) {
    let aMin = Infinity
    let aMax = -Infinity
    let bMin = Infinity
    let bMax = -Infinity
    for (const [x, z] of ca) {
      const p = x * ax + z * az
      if (p < aMin) aMin = p
      if (p > aMax) aMax = p
    }
    for (const [x, z] of cb) {
      const p = x * ax + z * az
      if (p < bMin) bMin = p
      if (p > bMax) bMax = p
    }
    if (aMax < bMin || bMax < aMin) return false
  }
  return true
}

/**
 * O(n²) pairwise collision check. Fine for dozens of items — for thousands
 * we'd use a spatial hash or BVH.
 */
export function computeCollisions(items: Item[]): Set<string> {
  const hit = new Set<string>()
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (obbOverlap(items[i], items[j])) {
        hit.add(items[i].id)
        hit.add(items[j].id)
      }
    }
  }
  return hit
}

/**
 * Clamp an item's (x, z) so all 4 rotated corners stay inside the room.
 * We compute the footprint's axis-aligned extent at the origin, then bound
 * the center by (room_half - extent).
 */
export function clampInsideRoom(item: Item): { x: number; z: number } {
  if (CATALOG[item.type].placement === 'wall') {
    return { x: item.x, z: item.z }
  }

  const [w, , d] = CATALOG[item.type].size
  const hw = w / 2
  const hd = d / 2
  const c = Math.cos(item.rotation)
  const s = Math.sin(item.rotation)

  // AABB of the rotated footprint centered at the origin.
  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  for (const [lx, lz] of [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ] as const) {
    const rx = lx * c - lz * s
    const rz = lx * s + lz * c
    if (rx < minX) minX = rx
    if (rx > maxX) maxX = rx
    if (rz < minZ) minZ = rz
    if (rz > maxZ) maxZ = rz
  }

  const roomHw = ROOM.width / 2
  const roomHd = ROOM.depth / 2
  const x = Math.max(-roomHw - minX, Math.min(roomHw - maxX, item.x))
  const z = Math.max(-roomHd - minZ, Math.min(roomHd - maxZ, item.z))
  return { x, z }
}

export function clampOnWall(
  item: Item,
  wall: WallSide
): { x: number; y: number; z: number } {
  const [w, h, d] = CATALOG[item.type].size
  const halfWidth = w / 2
  const halfHeight = h / 2
  const minY = halfHeight
  const maxY = ROOM.height - halfHeight
  const y = Math.max(minY, Math.min(maxY, item.y ?? ROOM.height / 2))

  if (wall === 'north') {
    return {
      x: Math.max(-ROOM.width / 2 + halfWidth, Math.min(ROOM.width / 2 - halfWidth, item.x)),
      y,
      z: -ROOM.depth / 2 + d / 2 + 0.01,
    }
  }

  const z = Math.max(
    -ROOM.depth / 2 + halfWidth,
    Math.min(ROOM.depth / 2 - halfWidth, item.z)
  )
  const x = wall === 'east'
    ? ROOM.width / 2 - d / 2 - 0.01
    : -ROOM.width / 2 + d / 2 + 0.01
  return { x, y, z }
}

/** Keep an angle in (-π, π] — useful for display and to avoid drift. */
export function wrapAngle(a: number): number {
  const twoPi = Math.PI * 2
  let r = a % twoPi
  if (r > Math.PI) r -= twoPi
  if (r <= -Math.PI) r += twoPi
  return r
}
