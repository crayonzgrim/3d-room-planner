export type FurnitureType =
  | 'bed'
  | 'bunkBed'
  | 'sofa'
  | 'loveseat'
  | 'accentChair'
  | 'diningChair'
  | 'coffeeTable'
  | 'diningTable'
  | 'desk'
  | 'vanity'
  | 'deskMirror'
  | 'nightstand'
  | 'dresser'
  | 'wardrobe'
  | 'bookshelf'
  | 'wallTv'
  | 'sideboard'
  | 'shoeRack'
  | 'floorLamp'
  | 'deskLamp'

export type FurnitureCategory =
  | 'sleep'
  | 'living'
  | 'work'
  | 'storage'
  | 'decor'

export type PlacementMode = 'floor' | 'wall'
export type WallSide = 'north' | 'east' | 'west'

export interface FurnitureDef {
  type: FurnitureType
  label: string
  category: FurnitureCategory
  /** Target dimensions in meters (x = width, y = height, z = depth). The
   *  glTF model is non-uniformly scaled to fit these bounds so collision
   *  (which uses `size`) always matches what's visible. */
  size: [number, number, number]
  /** Hex color — used for the catalog thumbnail and placement-ghost box. */
  color: string
  /** Optional thumbnail image shown in the catalog. */
  thumbnailUrl?: string
  /** Rendering mode for this catalog item. */
  render: 'gltf' | 'box'
  /** Whether the item is placed on the floor or mounted on a wall. */
  placement: PlacementMode
  /** Default center height for wall-mounted items. */
  mountHeight?: number
  /** URL (served from /public) to the glTF scene for this furniture type. */
  gltfUrl?: string
}

export interface Item {
  id: string
  type: FurnitureType
  /** Floor-plane position (x, z). Y is derived from the def. */
  x: number
  /** Center height for wall-mounted items. Floor items derive Y from meshes. */
  y?: number
  z: number
  /** Wall side for wall-mounted items. */
  wall?: WallSide
  /** Y-axis rotation in radians. Free angle. */
  rotation: number
}

export type CameraMode = 'perspective' | 'top'

export interface RoomDim {
  width: number
  depth: number
  height: number
}
