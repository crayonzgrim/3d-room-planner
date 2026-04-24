import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'

import { CATALOG } from './catalog'
import type { CameraMode, FurnitureType, Item, WallSide } from './types'
import {
  clampOnWall,
  clampInsideRoom,
  computeCollisions,
  snapToGrid,
  wallRotation,
  wrapAngle,
} from './math'
import { clearItems, loadItems, saveItems } from './storage'

let uid = 0
const makeId = () => `i_${Date.now().toString(36)}_${(uid++).toString(36)}`

interface State {
  items: Item[]
  collisions: Set<string>
  selectedId: string | null
  placingType: FurnitureType | null
  gridSnap: boolean
  cameraMode: CameraMode
  showHelp: boolean
  /** True while the user is actively dragging/rotating an item. Scene
   *  orbit is disabled during this window so gestures don't fight. */
  manipulating: boolean
}

interface Actions {
  startPlacing: (type: FurnitureType) => void
  cancelPlacing: () => void
  placeAt: (x: number, z: number) => void
  placeOnWall: (wall: WallSide, x: number, y: number, z: number) => void
  select: (id: string | null) => void
  move: (id: string, x: number, z: number) => void
  moveOnWall: (id: string, wall: WallSide, x: number, y: number, z: number) => void
  /** Step rotation by 90° (keyboard R). */
  rotateStep: (id: string) => void
  /** Set an absolute rotation in radians (drag gesture). */
  setRotation: (id: string, rotation: number) => void
  remove: (id: string) => void
  replaceAll: (items: Item[]) => void
  clearAll: () => void
  toggleSnap: () => void
  setCamera: (mode: CameraMode) => void
  toggleHelp: () => void
  setManipulating: (v: boolean) => void
}

export type StoreState = State & Actions

const initialItems = loadItems()

export const useStore = create<StoreState>()(
  subscribeWithSelector((set, get) => ({
    items: initialItems,
    collisions: computeCollisions(initialItems),
    selectedId: null,
    placingType: null,
    gridSnap: true,
    cameraMode: 'perspective',
    showHelp: true,
    manipulating: false,

    startPlacing: (type) => set({ placingType: type, selectedId: null }),

    cancelPlacing: () => set({ placingType: null }),

    placeAt: (x, z) => {
      const { placingType, gridSnap, items } = get()
      if (!placingType) return
      const def = CATALOG[placingType]
      if (def.placement !== 'floor') return
      const sx = gridSnap ? snapToGrid(x) : x
      const sz = gridSnap ? snapToGrid(z) : z
      const draft: Item = {
        id: makeId(),
        type: placingType,
        x: sx,
        z: sz,
        rotation: 0,
      }
      const clamped = clampInsideRoom(draft)
      const next = [...items, { ...draft, ...clamped }]
      set({
        items: next,
        collisions: computeCollisions(next),
        selectedId: draft.id,
        placingType: null,
      })
    },

    placeOnWall: (wall, x, y, z) => {
      const { placingType, gridSnap, items } = get()
      if (!placingType) return
      const def = CATALOG[placingType]
      if (def.placement !== 'wall') return
      const sx = gridSnap ? snapToGrid(x) : x
      const sy = gridSnap ? snapToGrid(y) : y
      const sz = gridSnap ? snapToGrid(z) : z
      const draft: Item = {
        id: makeId(),
        type: placingType,
        x: sx,
        y: sy || def.mountHeight,
        z: sz,
        wall,
        rotation: wallRotation(wall),
      }
      const clamped = clampOnWall(draft, wall)
      const next = [...items, { ...draft, ...clamped }]
      set({
        items: next,
        collisions: computeCollisions(next),
        selectedId: draft.id,
        placingType: null,
      })
    },

    select: (id) => set({ selectedId: id, placingType: null }),

    move: (id, x, z) => {
      const { items, gridSnap } = get()
      const idx = items.findIndex((it) => it.id === id)
      if (idx < 0) return
      const target = items[idx]
      if (CATALOG[target.type].placement !== 'floor') return
      const sx = gridSnap ? snapToGrid(x) : x
      const sz = gridSnap ? snapToGrid(z) : z
      const clamped = clampInsideRoom({ ...target, x: sx, z: sz })
      if (clamped.x === target.x && clamped.z === target.z) return
      const next = items.slice()
      next[idx] = { ...target, ...clamped }
      set({ items: next, collisions: computeCollisions(next) })
    },

    moveOnWall: (id, wall, x, y, z) => {
      const { items, gridSnap } = get()
      const idx = items.findIndex((it) => it.id === id)
      if (idx < 0) return
      const target = items[idx]
      if (CATALOG[target.type].placement !== 'wall') return
      const sx = gridSnap ? snapToGrid(x) : x
      const sy = gridSnap ? snapToGrid(y) : y
      const sz = gridSnap ? snapToGrid(z) : z
      const clamped = clampOnWall(
        { ...target, x: sx, y: sy, z: sz, wall, rotation: wallRotation(wall) },
        wall
      )
      if (
        clamped.x === target.x &&
        clamped.y === target.y &&
        clamped.z === target.z
      ) {
        return
      }
      const next = items.slice()
      next[idx] = { ...target, wall, rotation: wallRotation(wall), ...clamped }
      set({ items: next, collisions: computeCollisions(next) })
    },

    rotateStep: (id) => {
      const { items } = get()
      const idx = items.findIndex((it) => it.id === id)
      if (idx < 0) return
      const target = items[idx]
      if (CATALOG[target.type].placement === 'wall') return
      const rotation = wrapAngle(target.rotation + Math.PI / 2)
      const rotated = { ...target, rotation }
      const clamped = clampInsideRoom(rotated)
      const next = items.slice()
      next[idx] = { ...rotated, ...clamped }
      set({ items: next, collisions: computeCollisions(next) })
    },

    setRotation: (id, rotation) => {
      const { items } = get()
      const idx = items.findIndex((it) => it.id === id)
      if (idx < 0) return
      const target = items[idx]
      if (CATALOG[target.type].placement === 'wall') return
      const wrapped = wrapAngle(rotation)
      if (wrapped === target.rotation) return
      const rotated = { ...target, rotation: wrapped }
      const clamped = clampInsideRoom(rotated)
      const next = items.slice()
      next[idx] = { ...rotated, ...clamped }
      set({ items: next, collisions: computeCollisions(next) })
    },

    remove: (id) => {
      const { items, selectedId } = get()
      const next = items.filter((it) => it.id !== id)
      set({
        items: next,
        collisions: computeCollisions(next),
        selectedId: selectedId === id ? null : selectedId,
      })
    },

    replaceAll: (items) => {
      set({
        items,
        collisions: computeCollisions(items),
        selectedId: null,
        placingType: null,
      })
    },

    clearAll: () => {
      clearItems()
      set({ items: [], collisions: new Set(), selectedId: null })
    },

    toggleSnap: () => set((s) => ({ gridSnap: !s.gridSnap })),
    setCamera: (mode) => set({ cameraMode: mode }),
    toggleHelp: () => set((s) => ({ showHelp: !s.showHelp })),
    setManipulating: (v) => set({ manipulating: v }),
  }))
)

useStore.subscribe(
  (s) => s.items,
  (items) => saveItems(items)
)
