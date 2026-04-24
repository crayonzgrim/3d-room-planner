import { CATALOG } from './catalog'
import type { FurnitureType, Item } from './types'

const KEY = 'tiny-room-planner:v1'
const EXPORT_VERSION = 2

const LEGACY_TYPE_MAP: Record<string, FurnitureType> = {
  chair: 'accentChair',
  table: 'diningTable',
  cabinet: 'dresser',
  lamp: 'floorLamp',
  tvStand: 'wallTv',
}

function normalizeType(value: unknown): FurnitureType | null {
  if (typeof value !== 'string') return null
  const type = (LEGACY_TYPE_MAP[value] ?? value) as FurnitureType
  return type in CATALOG ? type : null
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function normalizeItem(raw: unknown): Item | null {
  if (!raw || typeof raw !== 'object') return null
  const candidate = raw as Record<string, unknown>
  const type = normalizeType(candidate.type)
  if (
    !type ||
    typeof candidate.id !== 'string' ||
    !isFiniteNumber(candidate.x) ||
    !isFiniteNumber(candidate.z) ||
    !isFiniteNumber(candidate.rotation)
  ) {
    return null
  }

  const item: Item = {
    id: candidate.id,
    type,
    x: candidate.x,
    z: candidate.z,
    rotation: candidate.rotation,
  }

  if (isFiniteNumber(candidate.y)) item.y = candidate.y
  if (
    candidate.wall === 'north' ||
    candidate.wall === 'east' ||
    candidate.wall === 'west'
  ) {
    item.wall = candidate.wall
  }

  const def = CATALOG[type]
  if (def.placement === 'wall') {
    item.wall ??= 'north'
    item.y ??= def.mountHeight
  }

  return item
}

function normalizeItems(raw: unknown): Item[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map(normalizeItem)
    .filter((item): item is Item => item !== null)
}

export function loadItems(): Item[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return normalizeItems(parsed)
  } catch {
    return []
  }
}

export function createLayoutJson(items: Item[]): string {
  return JSON.stringify(
    {
      version: EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      items,
    },
    null,
    2
  )
}

export function parseLayoutJson(source: string): Item[] {
  const parsed = JSON.parse(source)
  if (Array.isArray(parsed)) return normalizeItems(parsed)
  if (parsed && typeof parsed === 'object') {
    return normalizeItems((parsed as { items?: unknown }).items)
  }
  return []
}

export function saveItems(items: Item[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items))
  } catch {
    // quota exceeded or private mode — silently ignore
  }
}

export function clearItems(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(KEY)
}
