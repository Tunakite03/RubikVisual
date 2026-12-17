import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { colors, turn } from '@/domain/cube'
import { cubeConfig } from '@/config'
import { makeCube, paintFallback } from './modelGeometry'

type Props = {
  state: string
  move: string | null
  duration: number
  selected: number | null
  onSelect: (index: number) => void
  resetKey: number
}

function createModel(canvas: HTMLCanvasElement) {
  const cube = makeCube()
  const origins = cube.pieces.map((piece) => piece.position.clone())
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  const renderer = context ? new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true }) : null
  const fallback = renderer ? null : canvas.getContext('2d')
  const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 50)
  const defaultYaw = THREE.MathUtils.degToRad(cubeConfig.camera.yawDeg)
  const defaultPitch = THREE.MathUtils.degToRad(cubeConfig.camera.pitchDeg)
  let yaw = defaultYaw,
    pitch = defaultPitch
  let props: Props
  let frame = 0
  let started = 0
  let rotation: ReturnType<typeof turn> | null = null
  const axes = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]
  const ray = new THREE.Raycaster()

  function draw() {
    cancelAnimationFrame(frame)
    camera.position.setFromSphericalCoords(10, Math.PI / 2 - pitch, yaw)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    const progress =
      rotation && props.duration > 0 ? Math.min(1, (performance.now() - started) / props.duration) : 1
    const eased = progress * progress * (3 - 2 * progress)
    cube.pieces.forEach((piece, i) => {
      const origin = origins[i]
      piece.position.copy(origin)
      piece.quaternion.identity()
      if (rotation && (rotation.layer === null || origin.getComponent(rotation.axis) === rotation.layer)) {
        piece.quaternion.setFromAxisAngle(axes[rotation.axis], eased * rotation.angle)
        piece.position.applyQuaternion(piece.quaternion)
      }
    })
    if (renderer) renderer.render(cube.scene, camera)
    else if (fallback) {
      cube.scene.updateMatrixWorld()
      paintFallback(fallback, camera, cube)
    }
    if (progress < 1) frame = requestAnimationFrame(draw)
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    const ratio = Math.min(2.5, Math.max(1.5, window.devicePixelRatio))
    if (renderer) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
    } else {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    const scale = Math.min(w / 5.35, h / 5.92)
    camera.right = w / (2 * scale)
    camera.left = -camera.right
    camera.top = h / (2 * scale)
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    draw()
  }

  let drag: { id: number; x: number; y: number; yaw: number; pitch: number; moved: boolean } | null = null
  function down(event: PointerEvent) {
    if (drag || event.button !== 0) return
    canvas.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch, moved: false }
    canvas.style.cursor = 'grabbing'
  }
  function move(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    drag.moved = true
    yaw = drag.yaw - dx * 0.009
    pitch = THREE.MathUtils.clamp(drag.pitch + dy * 0.009, -1.56, 1.56)
    draw()
  }
  function up(event: PointerEvent) {
    if (event.pointerId !== drag?.id) return
    const click = !drag.moved && event.type === 'pointerup'
    canvas.style.cursor = 'grab'
    drag = null
    if (!click || rotation) return
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new THREE.Vector2(
        (2 * (event.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (event.clientY - rect.top)) / rect.height,
      ),
      camera,
    )
    const hit = ray.intersectObjects(cube.pieces, true)[0]?.object
    if (!hit) return
    const index = cube.stickers.findIndex(
      ({ face, ring, piece }) => hit === face || hit === ring || hit === piece,
    )
    if (index >= 0) props.onSelect(index)
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('lostpointercapture', up)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  return {
    update(next: Props) {
      if (next.resetKey !== props?.resetKey) {
        yaw = defaultYaw
        pitch = defaultPitch
      }
      if (next.move !== props?.move || next.state !== props?.state) {
        rotation = next.move ? turn(next.move) : null
        started = performance.now()
      }
      const selected = next.selected === null ? null : cube.stickers[next.selected]?.piece
      cube.stickers.forEach(({ face, ring, piece }, index) => {
        face.material.color.set(next.state[index] === 'U' ? cubeConfig.modelWhiteTint : colors[next.state[index]])
        ring.visible = piece === selected
      })
      const initial = !props
      props = next
      if (initial) resize()
      else draw()
    },
    dispose() {
      observer.disconnect()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('lostpointercapture', up)
      cube.dispose()
      renderer?.dispose()
    },
  }
}

export default function Model(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const model = useRef<ReturnType<typeof createModel> | null>(null)
  useLayoutEffect(() => {
    if (!canvas.current) return
    const instance = createModel(canvas.current)
    model.current = instance
    return () => {
      instance.dispose()
      model.current = null
    }
  }, [])
  useLayoutEffect(() => {
    model.current?.update(props)
  }, [props])
  return (
    <div className="cube-model" style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div
        aria-hidden
        style={{
          position: 'absolute',
          left: '18%',
          width: '64%',
          top: '80%',
          height: '16%',
          background: 'radial-gradient(ellipse,rgba(21,30,49,.21),rgba(21,30,49,.075) 36%,transparent 70%)',
          filter: 'blur(7px)',
          pointerEvents: 'none',
        }}
      />
      <canvas
        ref={canvas}
        aria-label="Rubik 3D"
        style={{
          display: 'block',
          position: 'relative',
          width: '100%',
          height: '100%',
          touchAction: 'none',
          cursor: 'grab',
        }}
      />
    </div>
  )
}
