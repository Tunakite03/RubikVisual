import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { slots } from '@/domain/cube'

export function makeCube() {
  const scene = new THREE.Scene()
  const shell = new RoundedBoxGeometry(0.987, 0.987, 0.987, 4, 0.065)
  const plastic = new THREE.MeshPhongMaterial({ color: 0x16181e, specular: 0x414249, shininess: 25 })
  const highlight = new THREE.MeshBasicMaterial({ color: 0xffb21d })
  const outline = new THREE.Shape()
  const a = 0.422,
    b = 0.305
  outline.moveTo(-b, -a)
  outline.lineTo(b, -a)
  outline.quadraticCurveTo(a, -a, a, -b)
  outline.lineTo(a, b)
  outline.quadraticCurveTo(a, a, b, a)
  outline.lineTo(-b, a)
  outline.quadraticCurveTo(-a, a, -a, b)
  outline.lineTo(-a, -b)
  outline.quadraticCurveTo(-a, -a, -b, -a)
  const tile = new THREE.ExtrudeGeometry(outline, {
    depth: 0.012,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 4,
    curveSegments: 8,
  })
  const vertices = tile.getAttribute('position')
  const tones = []
  for (let i = 0; i < vertices.count; i++) {
    const light = 0.96 + 0.14 * vertices.getY(i) - 0.08 * vertices.getX(i)
    tones.push(light, light, light)
  }
  tile.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3))
  const pieces = new Map<string, THREE.Mesh>()
  const stickers = slots.map(({ p, n }) => {
    let piece = pieces.get(p.join())
    if (!piece) {
      piece = new THREE.Mesh(shell, plastic)
      piece.position.set(...p)
      pieces.set(p.join(), piece)
      scene.add(piece)
    }
    const face = new THREE.Mesh(
      tile,
      new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x252529, shininess: 28 }),
    )
    const normal = new THREE.Vector3(...n)
    face.position.copy(normal).multiplyScalar(0.472)
    face.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal)
    const ring = new THREE.Mesh(tile, highlight)
    ring.scale.set(1.069, 1.069, 0.94)
    ring.position.z = -0.001
    face.add(ring)
    piece.add(face)
    return { face, ring, piece }
  })
  const key = new THREE.DirectionalLight(0xffffff, 1.08)
  key.position.set(-3, 4, 6)
  const rim = new THREE.DirectionalLight(0xf8fbff, 0.83)
  rim.position.set(6, 1, -4)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe7ecff, 2.19), key, rim)
  return {
    scene,
    stickers,
    pieces: [...pieces.values()],
    dispose() {
      for (const resource of [shell, plastic, highlight, tile]) resource.dispose()
      for (const { face } of stickers) face.material.dispose()
    },
  }
}

// Keep the same projection and picking behavior on devices without WebGL2.
export function paintFallback(
  ctx: CanvasRenderingContext2D,
  camera: THREE.OrthographicCamera,
  cube: ReturnType<typeof makeCube>,
) {
  const { width, height } = ctx.canvas
  const view = new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse, cube.scene.matrixWorld)
  const unit = width / (camera.right - camera.left)
  const planes: { matrix: THREE.Matrix4; fill: string; selected: boolean }[] = []
  const forward = new THREE.Vector3(0, 0, 1)
  const directions = [0, 9, 18, 27, 36, 45].map((i) => new THREE.Vector3(...slots[i].n))
  for (const piece of cube.pieces) {
    for (const n of directions) {
      const m = new THREE.Matrix4().makeRotationFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(forward, n),
      )
      m.setPosition(n.clone().multiplyScalar(0.493)).premultiply(piece.matrixWorld).premultiply(view)
      if (m.elements[10] > 0) planes.push({ matrix: m, fill: '', selected: false })
    }
  }
  for (const { face, ring } of cube.stickers) {
    const m = new THREE.Matrix4()
      .multiplyMatrices(view, face.matrixWorld)
      .multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.027))
    if (m.elements[10] > 0)
      planes.push({ matrix: m, fill: face.material.color.getStyle(), selected: ring.visible })
  }
  ctx.resetTransform()
  ctx.clearRect(0, 0, width, height)
  planes.sort((a, b) => a.matrix.elements[14] - b.matrix.elements[14])
  for (const { matrix, fill, selected } of planes) {
    const e = matrix.elements
    ctx.setTransform(
      unit * e[0],
      -unit * e[1],
      unit * e[4],
      -unit * e[5],
      width / 2 + unit * e[12],
      height / 2 - unit * e[13],
    )
    const half = fill ? 0.45 : 0.5
    ctx.beginPath()
    ctx.roundRect(-half, -half, 2 * half, 2 * half, fill ? 0.105 : 0.055)
    ctx.fillStyle = fill || '#17191e'
    ctx.fill()
    ctx.lineWidth = selected ? 0.052 : 0.012
    ctx.strokeStyle = selected ? '#ffb21d' : fill ? '#ffffff40' : '#121418'
    ctx.stroke()
  }
}
