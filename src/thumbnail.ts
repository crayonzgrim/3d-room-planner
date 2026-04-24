import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

import { CATALOG } from './catalog'
import type { FurnitureType } from './types'

const WIDTH = 512
const HEIGHT = 384

document.body.style.margin = '0'
document.body.style.overflow = 'hidden'
document.body.style.background = '#0b0f14'

const params = new URLSearchParams(window.location.search)
const type = params.get('type') as FurnitureType | null
const def = (() => {
  if (!type) {
    throw new Error('Unknown furniture type: (missing)')
  }

  const entry = CATALOG[type]
  if (!entry) {
    throw new Error(`Unknown furniture type: ${type}`)
  }

  return entry
})()

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
})
renderer.setPixelRatio(1)
renderer.setSize(WIDTH, HEIGHT)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.shadowMap.enabled = true
document.body.appendChild(renderer.domElement)

const scene = new THREE.Scene()
scene.background = new THREE.Color('#0b0f14')

const camera = new THREE.PerspectiveCamera(34, WIDTH / HEIGHT, 0.01, 100)
camera.position.set(2.4, 1.8, 3.0)
camera.lookAt(0, 0.55, 0)

scene.add(new THREE.AmbientLight('#ffffff', 1.2))

const key = new THREE.DirectionalLight('#ffffff', 2.2)
key.position.set(3, 4, 5)
key.castShadow = true
scene.add(key)

const fill = new THREE.DirectionalLight('#bcd5ff', 0.9)
fill.position.set(-4, 2, -3)
scene.add(fill)

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(1.8, 64),
  new THREE.MeshStandardMaterial({
    color: '#151d2b',
    roughness: 0.95,
    metalness: 0,
  })
)
floor.rotation.x = -Math.PI / 2
floor.position.y = -0.01
floor.receiveShadow = true
scene.add(floor)

function frameObject(root: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(root)
  const size = new THREE.Vector3()
  const center = new THREE.Vector3()
  box.getSize(size)
  box.getCenter(center)

  root.position.sub(center)
  const maxAxis = Math.max(size.x, size.y, size.z)
  if (maxAxis > 0) root.scale.multiplyScalar(1.65 / maxAxis)

  const normalizedBox = new THREE.Box3().setFromObject(root)
  root.position.y -= normalizedBox.min.y

  const framedBox = new THREE.Box3().setFromObject(root)
  const framedSize = new THREE.Vector3()
  framedBox.getSize(framedSize)
  const framedCenter = new THREE.Vector3()
  framedBox.getCenter(framedCenter)

  const distance = Math.max(2.6, Math.max(framedSize.x, framedSize.y, framedSize.z) * 2.15)
  camera.position.set(distance * 0.78, distance * 0.52, distance)
  camera.lookAt(framedCenter.x, framedCenter.y * 0.9, framedCenter.z)
}

function createFallbackBox() {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...def.size),
    new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: 0.6,
      metalness: 0.05,
    })
  )
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function markReady() {
  document.body.dataset.ready = 'true'
  renderer.render(scene, camera)
}

async function main() {
  let model: THREE.Object3D

  if (def.gltfUrl) {
    const gltf = await new GLTFLoader().loadAsync(def.gltfUrl)
    model = gltf.scene
  } else {
    model = createFallbackBox()
  }

  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = true
    mesh.receiveShadow = true
  })

  model.rotation.y = def.placement === 'wall' ? 0 : -Math.PI / 5
  scene.add(model)
  frameObject(model)

  renderer.render(scene, camera)
  markReady()
}

await main().catch((error) => {
  document.body.dataset.error = String(error)
  throw error
})
