import * as THREE from 'three'

/**
 * A single renderable piece extracted from a glTF scene.
 * `worldMatrix` is the mesh's transform relative to the glTF scene root,
 * baked from the full parent chain. Instancing composes:
 *
 *   finalMatrix = itemTransform × normalization × part.worldMatrix
 */
export interface GltfPart {
  geometry: THREE.BufferGeometry
  material: THREE.Material
  worldMatrix: THREE.Matrix4
}

/**
 * A glTF scene flattened for InstancedMesh rendering.
 * `parts` — one entry per Mesh in the scene (multi-submesh glTFs produce
 * multiple parts; each becomes its own InstancedMesh, so N copies of the
 * same furniture type still render in `parts.length` draw calls).
 * `normalization` — a scale + translate matrix that fits the combined
 * bounding box into the caller's target dimensions and lifts its bottom
 * onto y=0 so items sit naturally on the floor.
 */
export interface FlattenedGltf {
  parts: GltfPart[]
  normalization: THREE.Matrix4
}

/**
 * Walks a glTF scene, collects each Mesh's geometry + material + world
 * matrix, and computes a single normalization matrix that maps the whole
 * bounding box onto the requested target size.
 *
 * Non-uniform scaling is used so catalog dimensions (and thus the OBB
 * collision footprint) always match the visible mesh exactly. For most
 * furniture, glTF proportions and catalog proportions are close enough
 * that the distortion is imperceptible.
 */
export function flattenGltf(
  scene: THREE.Object3D,
  target: readonly [number, number, number]
): FlattenedGltf {
  // Ensure matrixWorld reflects the current scene hierarchy.
  scene.updateMatrixWorld(true)

  const box = new THREE.Box3().setFromObject(scene)
  const size = new THREE.Vector3()
  box.getSize(size)
  const center = new THREE.Vector3()
  box.getCenter(center)

  // Guard against degenerate axes (flat sheet, empty scene).
  const sx = size.x > 1e-6 ? target[0] / size.x : 1
  const sy = size.y > 1e-6 ? target[1] / size.y : 1
  const sz = size.z > 1e-6 ? target[2] / size.z : 1

  // After scaling, place center on (0,0) in the XZ plane and the bottom
  // of the mesh on y = 0. `box.min.y` is pre-scale, multiply by `sy`.
  const tx = -center.x * sx
  const ty = -box.min.y * sy
  const tz = -center.z * sz

  const normalization = new THREE.Matrix4().compose(
    new THREE.Vector3(tx, ty, tz),
    new THREE.Quaternion(),
    new THREE.Vector3(sx, sy, sz)
  )

  const parts: GltfPart[] = []
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    parts.push({
      geometry: mesh.geometry,
      material,
      // Clone so we don't alias the mesh's live matrix if the scene ever
      // updates again.
      worldMatrix: mesh.matrixWorld.clone(),
    })
  })

  return { parts, normalization }
}
