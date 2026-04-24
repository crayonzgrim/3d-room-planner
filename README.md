# Tiny Room Planner

Browser-based 3D room planning prototype for arranging home furniture in a
6m x 6m room. It focuses on practical interaction design: place furniture,
move and rotate it, mount a TV on the wall, detect overlaps, switch camera
modes, and save or share the layout as JSON.

Built as a portfolio project to demonstrate **Three.js/WebGL rendering**,
**3D math**, **real-time interaction**, and **frontend state architecture**.

## Demo Checklist

- 20 home-planning catalog items: bed, bunk bed, sofa, desk, vanity,
  bookshelf, wardrobe, wall-mounted TV, lamps, tables, storage, and chairs.
- Floor placement for standard furniture and wall placement for `Wall TV`.
- Left-drag to move; right-drag floor items to rotate with 15 degree snapping.
- Perspective orbit camera and orthographic top-down planning camera.
- OBB collision detection for floor furniture.
- Autosave to `localStorage` plus JSON export/import for sharing layouts.
- glTF asset pipeline with instanced rendering and primitive fallback items.

## Run

```sh
pnpm install
pnpm dev      # http://localhost:5173
pnpm build    # type-checks + production bundle
```

## Core Implementation

### Three.js / WebGL

- Scene is built with `@react-three/fiber`: cameras, lights, shadows, floor,
  three-wall dollhouse room, invisible raycast targets, and furniture layers.
- glTF furniture is loaded with `drei/useGLTF`, flattened into reusable mesh
  parts, normalized to catalog dimensions, and rendered with `InstancedMesh`.
- Non-glTF planner helpers, such as the wall TV and desk mirror, use primitive
  instanced boxes so they share the same selection and drag pipeline.
- `frameloop="demand"` keeps the renderer idle until state changes require a
  new frame.

### Interaction And 3D Math

- Floor placement uses ray-plane intersection against the `y=0` floor plane.
- Wall-mounted TV placement uses invisible wall planes and stores wall side,
  height, and wall-aligned rotation.
- Dragging reads pointer movement imperatively from DOM events and projects it
  back to the active floor or wall plane.
- Floor items use quaternion Y-axis rotation and matrix composition per
  instance.
- Collision uses SAT/OBB overlap checks for rotated floor footprints.
- Boundary clamping keeps rotated furniture inside the room.

### State And Persistence

- Zustand is the single source of truth for items, selection, placement mode,
  grid snapping, camera mode, collisions, and manipulation state.
- `localStorage` autosave runs as a store subscription.
- Save loading includes migration for legacy catalog names so old browser data
  cannot blank the app.
- Export/import uses a versioned JSON shape:

```json
{
  "version": 2,
  "exportedAt": "2026-04-23T00:00:00.000Z",
  "items": []
}
```

## Architecture

```text
React UI
Catalog · Toolbar · Inspector · Help
        |
        v
Zustand Store
items · selectedId · placingType · cameraMode · collisions
        |
        v
R3F Canvas
Room · FloorTargets · WallTargets · Furniture · Ghost
        |
        v
localStorage / JSON export
```

## Controls

| Action | Result |
|---|---|
| Catalog item -> floor click | Place floor furniture |
| Wall TV -> wall click | Mount TV on north/east/west wall |
| Click item | Select item |
| Left-drag item | Move item on floor or wall |
| Right-drag floor item | Rotate item; hold Shift for free angle |
| `R` | Rotate selected floor item 90 degrees |
| `Delete` / `Backspace` | Remove selected item |
| `G` | Toggle grid snap |
| `Esc` | Deselect or cancel placement |
| Toolbar Export / Import | Save or restore layout JSON |

## File Map

```text
src/
  catalog.ts        20-item catalog, dimensions, placement metadata
  store.ts          Zustand actions and derived collision updates
  math.ts           snapping, wall alignment, OBB/SAT, room clamping
  gltf.ts           glTF flattening and normalization
  storage.ts        localStorage, migration, JSON import/export
  scene/
    Scene.tsx       Canvas, cameras, lights, render composition
    Room.tsx        visible room geometry
    Floor.tsx       invisible floor placement target
    WallTargets.tsx invisible wall placement targets
    Furniture.tsx   instanced rendering, selection, drag gestures
    Ghost.tsx       floor placement preview
  ui/
    Catalog.tsx     categorized furniture catalog
    Toolbar.tsx     camera, snap, import/export, clear, stats
    Inspector.tsx   selected item details
    Help.tsx        shortcut reference
```

## Engineering Notes

- Catalog dimensions intentionally drive both visual normalization and collision
  footprints, so the layout tool remains dimension-oriented even when assets are
  reused.
- Wall-mounted items are excluded from floor collision checks because their
  interaction surface and physical constraints are different from furniture
  footprints.
- The current asset pack contains a limited number of glTF models; several
  catalog items reuse those assets with different dimensions. This keeps the
  prototype focused on planning behavior while leaving room for visual asset
  replacement later.

## Tech Stack

React 18 · TypeScript · Vite · Three.js · @react-three/fiber ·
@react-three/drei · Zustand · Tailwind CSS
