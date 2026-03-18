import { Html } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { AnyShape } from '../canvas/types'

type ResizeHandle = 'nw' | 'ne' | 'se' | 'sw' | 'n' | 'e' | 's' | 'w'
type DragKind = 'resize' | 'rotate' | 'height'

type DragState =
  | {
      kind: 'resize'
      handle: ResizeHandle
      startWidth: number
      startDepth: number
    }
  | { kind: 'rotate' }
  | { kind: 'height'; startHeight: number; startClientY: number }
  | null

const minPlanar = 0.2
const minHeight = 0.1

export function SelectionGizmo({
  shapes,
  onPatch,
}: {
  shapes: AnyShape[]
  onPatch: (id: string, patch: Partial<AnyShape>) => void
}) {
  const { camera, gl } = useThree()
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), [])
  const dragRef = useRef<DragState>(null)

  const bounds = useMemo(() => {
    if (!shapes.length) return null
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
    let maxH = 0
    for (const s of shapes) {
      minX = Math.min(minX, s.x - s.width / 2)
      maxX = Math.max(maxX, s.x + s.width / 2)
      minZ = Math.min(minZ, s.y - s.depth / 2)
      maxZ = Math.max(maxZ, s.y + s.depth / 2)
      maxH = Math.max(maxH, s.height)
    }
    const cx = (minX + maxX) / 2
    const cz = (minZ + maxZ) / 2
    return { minX, maxX, minZ, maxZ, cx, cz, width: maxX - minX, depth: maxZ - minZ, height: maxH }
  }, [shapes])

  const center = useMemo(() => {
    if (!bounds) return new THREE.Vector3(0, 0, 0)
    return new THREE.Vector3(bounds.cx, Math.max(0.05, bounds.height / 2), bounds.cz)
  }, [bounds])

  const localPoints = useMemo(() => {
    const hw = (bounds?.width ?? 1) / 2
    const hd = (bounds?.depth ?? 1) / 2
    return {
      nw: new THREE.Vector3(-hw, 0, -hd),
      ne: new THREE.Vector3(hw, 0, -hd),
      se: new THREE.Vector3(hw, 0, hd),
      sw: new THREE.Vector3(-hw, 0, hd),
      n: new THREE.Vector3(0, 0, -hd),
      e: new THREE.Vector3(hw, 0, 0),
      s: new THREE.Vector3(0, 0, hd),
      w: new THREE.Vector3(-hw, 0, 0),
    } satisfies Record<ResizeHandle, THREE.Vector3>
  }, [bounds?.width, bounds?.depth])

  const rotMatrix = useMemo(() => new THREE.Matrix4().makeRotationY(0), [])

  const handles = useMemo(() => {
    const out: Record<ResizeHandle, THREE.Vector3> = {} as any
    ;(Object.keys(localPoints) as ResizeHandle[]).forEach((k) => {
      out[k] = localPoints[k].clone().applyMatrix4(rotMatrix).add(center).setY(0.06)
    })
    return out
  }, [localPoints, rotMatrix, center])

  const rotateHandlePos = useMemo(() => {
    const v = new THREE.Vector3(0, 0, -((bounds?.depth ?? 1) / 2 + 0.7))
    v.applyMatrix4(rotMatrix)
    return center.clone().add(v).setY(0.06)
  }, [center, rotMatrix, bounds?.depth])

  const heightHandlePos = useMemo(() => {
    if (!bounds) return new THREE.Vector3(0, 0, 0)
    return new THREE.Vector3(bounds.cx, bounds.height + 0.2, bounds.cz)
  }, [bounds])

  const getPlanePointFromClient = (clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1),
    )
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(ndc, camera)
    const hit = new THREE.Vector3()
    const ok = raycaster.ray.intersectPlane(plane, hit)
    return ok ? hit : null
  }

  const onPointerMove = (ev: PointerEvent) => {
    const drag = dragRef.current
    if (!drag) return

    if (drag.kind === 'height') {
      const dy = drag.startClientY - ev.clientY
      const nextHeight = Math.max(minHeight, drag.startHeight + dy * 0.01)
      for (const s of shapes) onPatch(s.id, { height: nextHeight })
      return
    }

    const hit = getPlanePointFromClient(ev.clientX, ev.clientY)
    if (!hit) return

    if (!bounds) return
    const v = hit.clone().sub(new THREE.Vector3(bounds.cx, 0, bounds.cz))

    if (drag.kind === 'rotate') {
      const angle = Math.atan2(v.x, v.z)
      // rotate all shapes around selection center
      for (const s of shapes) {
        const dx = s.x - bounds.cx
        const dz = s.y - bounds.cz
        const cos = Math.cos(angle)
        const sin = Math.sin(angle)
        const rx = dx * cos - dz * sin
        const rz = dx * sin + dz * cos
        onPatch(s.id, { x: bounds.cx + rx, y: bounds.cz + rz, rotation: s.rotation + angle })
      }
      return
    }

    // resize (planar)
    const nextW = Math.max(minPlanar, Math.abs(v.x) * 2)
    const nextD = Math.max(minPlanar, Math.abs(v.z) * 2)
    const scaleX = nextW / Math.max(minPlanar, bounds.width)
    const scaleZ = nextD / Math.max(minPlanar, bounds.depth)

    switch (drag.handle) {
      case 'e':
      case 'w':
        for (const s of shapes) {
          const dx = s.x - bounds.cx
          onPatch(s.id, { x: bounds.cx + dx * scaleX, width: Math.max(minPlanar, s.width * scaleX) })
        }
        return
      case 'n':
      case 's':
        for (const s of shapes) {
          const dz = s.y - bounds.cz
          onPatch(s.id, { y: bounds.cz + dz * scaleZ, depth: Math.max(minPlanar, s.depth * scaleZ) })
        }
        return
      default:
        for (const s of shapes) {
          const dx = s.x - bounds.cx
          const dz = s.y - bounds.cz
          onPatch(s.id, {
            x: bounds.cx + dx * scaleX,
            y: bounds.cz + dz * scaleZ,
            width: Math.max(minPlanar, s.width * scaleX),
            depth: Math.max(minPlanar, s.depth * scaleZ),
          })
        }
        return
    }
  }

  const endDrag = () => {
    dragRef.current = null
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', endDrag)
  }

  const startDrag = (kind: DragKind, handle?: ResizeHandle) => (e: any) => {
    e.stopPropagation()
    if (kind === 'resize' && handle) {
      dragRef.current = { kind: 'resize', handle, startWidth: bounds?.width ?? 1, startDepth: bounds?.depth ?? 1 }
    } else if (kind === 'height') {
      dragRef.current = { kind: 'height', startHeight: bounds?.height ?? 1, startClientY: e.clientY }
    } else {
      dragRef.current = { kind: 'rotate' }
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', endDrag, { once: true })
  }

  return (
    <>
      {(Object.keys(handles) as ResizeHandle[]).map((k) => (
        <Html key={k} position={handles[k]} center occlude={false}>
          <div className="gizmoHandle" onPointerDown={startDrag('resize', k)} />
        </Html>
      ))}

      <Html position={rotateHandlePos} center occlude={false}>
        <div className="gizmoRotate" onPointerDown={startDrag('rotate')} />
      </Html>

      <Html position={heightHandlePos} center occlude={false}>
        <div className="gizmoHeight" onPointerDown={startDrag('height')} />
      </Html>

      {/* Dimension labels (simple) */}
      {bounds ? (
        <>
          <Html position={new THREE.Vector3(bounds.cx, 0.06, bounds.cz + bounds.depth / 2 + 0.35)} center>
            <div className="dimLabel">{bounds.width.toFixed(2)}</div>
          </Html>
          <Html position={new THREE.Vector3(bounds.cx + bounds.width / 2 + 0.35, 0.06, bounds.cz)} center>
            <div className="dimLabel">{bounds.depth.toFixed(2)}</div>
          </Html>
          <Html position={new THREE.Vector3(bounds.cx, bounds.height + 0.55, bounds.cz)} center>
            <div className="dimLabel">{bounds.height.toFixed(2)}</div>
          </Html>
        </>
      ) : null}
    </>
  )
}

