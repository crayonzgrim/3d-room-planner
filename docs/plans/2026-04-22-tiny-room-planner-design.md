# Tiny Room Planner — Design

**Date:** 2026-04-22
**Owner:** crayonzgrim
**Scope:** 2–3 day toy project for portfolio / resume

## 1. Purpose

A minimal interior layout tool: place furniture in a room, move, rotate, snap to
grid, detect overlaps, toggle top-down vs. perspective, save/load. The project
is deliberately small but engineered to demonstrate four skills on a resume:

1. Three.js / WebGL visualization
2. 3D linear algebra (vector, matrix, ray)
3. Real-time rendering optimization
4. Architecture / interior domain fit

## 2. Feature list (MVP)

- Fixed 6m × 6m × 2.7m room (floor + 4 walls, 1 opening)
- Catalog of ~6 furniture presets (bed, sofa, chair, table, cabinet, lamp)
- Click catalog → click floor to place (ghost follows cursor while placing)
- Click placed item to select (highlight via per-instance color)
- Drag selected item to reposition on the floor plane
- Keyboard: `R` rotate 90°, `Del` delete, `Esc` deselect, `G` toggle grid snap
- AABB overlap detection; overlapping items tint red
- Camera toggle: perspective orbit ↔ top-down orthographic
- Persist layout to `localStorage` (autosave on change)
- Reset / clear-all button

## 3. Tech stack

| Layer | Choice | Reason |
|---|---|---|
| Build | Vite + TS | Fast dev loop, standard |
| UI | React 18 | Component model for sidebar/overlay |
| 3D | three.js via @react-three/fiber + drei | Declarative scene, memo-friendly |
| State | Zustand | Minimal, works with R3F without re-render storms |
| Styling | Tailwind CSS | Fast, utility-first |

## 4. Architecture

```
┌────────────────────────────┐       ┌────────────────────────────┐
│  UI (React DOM)            │       │  Scene (R3F Canvas)        │
│  - Catalog                 │       │  - Room (floor, walls)     │
│  - Toolbar                 │       │  - InstancedFurniture      │
│  - Inspector               │       │  - PlacementGhost          │
└──────────────┬─────────────┘       └──────────────┬─────────────┘
               │                                    │
               ▼                                    ▼
        ┌──────────────────── Zustand store ───────────────────┐
        │  items, selectedId, placingType,                     │
        │  gridSnap, cameraMode, collisions, hoverPoint        │
        └──────────────────────────────────────────────────────┘
                               │
                               ▼
                         localStorage
```

State is the single source of truth. The Canvas and DOM UI both subscribe to
relevant slices. Inside `useFrame` we read from refs rather than subscribing,
to avoid React re-renders during animation.

## 5. Optimization strategies

1. **`InstancedMesh` per furniture type** — N chairs = 1 draw call, not N.
   Selection highlight done via `instanceColor` buffer (no extra draw call).
2. **`frameloop="demand"`** — idle scene does not repaint. `invalidate()` is
   called only when state changes (placement, drag, camera).
3. **Geometry / material caching** — one `BoxGeometry` + one
   `MeshStandardMaterial` per furniture type, shared across all instances.
4. **Raycast layer filtering** — only furniture meshes receive furniture
   raycasts; floor gets its own layer for placement raycasts.
5. **Memoization** — static scene nodes (room walls, grid helper) are memoized
   so React does not rebuild them on unrelated state changes.
6. **Shadow budget** — a single directional light with a tight shadow camera
   (`shadow.camera.left/right/top/bottom`) to keep the shadow map tight.

## 6. Math notes (resume-facing)

- **Placement raycast:** mouse NDC → `Raycaster.setFromCamera` → intersect
  with the floor plane (`y = 0`). Uses parametric ray-plane intersection
  `t = -(r.o · n + d) / (r.d · n)`.
- **Grid snap:** `floor(x / s + 0.5) * s` with `s = 0.25m`.
- **AABB in world space:** base AABB rotated by Y-quaternion becomes a new
  axis-aligned box: for 90°-multiple rotations we swap width/depth, for
  arbitrary rotations we compute it from the 8 transformed corners. MVP uses
  90°-multiple rotations only.
- **Overlap test:** two world AABBs overlap iff they overlap on X and Z.
- **Instance matrix:** `Matrix4.compose(position, quaternion, scale)` per
  instance, written with `InstancedMesh.setMatrixAt(i, matrix)` + flag
  `instanceMatrix.needsUpdate = true`.

## 7. File layout

```
src/
  main.tsx, App.tsx, index.css
  types.ts            # Item, FurnitureDef, CameraMode
  store.ts            # Zustand: state + actions
  catalog.ts          # Furniture presets
  math.ts             # AABB, snap, world-AABB-from-item
  storage.ts          # localStorage load/save
  scene/
    Scene.tsx         # Canvas + lights + camera logic
    Room.tsx          # floor + walls
    Floor.tsx         # raycastable plane (placement target)
    Furniture.tsx     # InstancedMesh per type, selection color
    Ghost.tsx         # translucent preview during placing
  ui/
    Catalog.tsx
    Toolbar.tsx
    Inspector.tsx
    Help.tsx
  hooks/
    useKeyboard.ts
```

## 8. Out of scope (deliberate)

- GLB/GLTF asset loading (primitives only — keeps scope, still looks readable)
- Free-angle rotation (90° steps only — simplifies AABB)
- Wall-aware placement (furniture can overlap walls; only furniture-furniture
  collision is checked)
- Multi-room, doors/windows, textures beyond flat materials
- Undo/redo (could be added later via Zustand middleware)

## 9. Success criteria

- Place, move, rotate, delete 10+ furniture items smoothly
- Switch camera modes, toggle snap, autosave/restore works
- Frame time stays < 16ms with 50 items on a mid-range laptop
- `pnpm build` passes with 0 type errors (type check + vite build)
