import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Grid, OrbitControls } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { readDraggedShapeType } from '../components/ShapesPanel'
import { useEditorStore } from '../canvas/editorStore.tsx'
import type { AnyShape, ShapeType } from '../canvas/types'
import { createShape } from '../shapes/createShape'
import { ShapeMesh } from './ShapeMesh'
import type { CameraControlsApi } from './cameraControls'
import { SelectionGizmo } from './SelectionGizmo'
import type { AnimationControlsApi, AnimationStep } from './animationControls.tsx'
import gsap from 'gsap'
import type { MotionPickApi } from './motionPickControls'

type DropRequest = { type: ShapeType; clientX: number; clientY: number } | null

export function Canvas3D({
  onControlsReady,
  onAnimControlsReady,
  onMotionPickReady,
}: {
  onControlsReady?: (api: CameraControlsApi) => void
  onAnimControlsReady?: (api: AnimationControlsApi) => void
  onMotionPickReady?: (api: MotionPickApi) => void
}) {
  const { state, api } = useEditorStore()
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [drop, setDrop] = useState<DropRequest>(null)
  const orbitRef = useRef<any>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const objectRefs = useRef(new Map<string, THREE.Object3D>())
  const sequenceTimelines = useRef(new Map<string, gsap.core.Timeline>())
  const sequenceBases = useRef(
    new Map<
      string,
      { pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3 }
    >(),
  )
  const pickMoveRef = useRef<{ onDelta: (dx: number, dz: number) => void; a?: THREE.Vector3 } | null>(null)
  const pickVizRef = useRef<{ a?: THREE.Vector3; b?: THREE.Vector3; current?: THREE.Vector3; done: boolean }>({
    done: false,
  })

  // expose for Scene handlers (keeps patch minimal)
  ;(globalThis as any).__shapeCraftPickVizRef = pickVizRef

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!state.selectedIds.length) return
      if (e.key === 'Delete' || e.key === 'Backspace') {
        for (const id of state.selectedIds) api.removeShape(id)
        api.clearSelection()
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'x' || e.key === 'X')) {
        for (const id of state.selectedIds) api.removeShape(id)
        api.clearSelection()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [api, state.selectedIds])

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const type = readDraggedShapeType(e.dataTransfer) as ShapeType | null
    if (!type) return
    setDrop({ type, clientX: e.clientX, clientY: e.clientY })
  }

  useEffect(() => {
    onControlsReady?.({
      zoomIn: () => {
        const ctrl = orbitRef.current
        ctrl?.dollyIn?.(1.2)
        ctrl?.update?.()
      },
      zoomOut: () => {
        const ctrl = orbitRef.current
        ctrl?.dollyOut?.(1.2)
        ctrl?.update?.()
      },
      resetView: () => {
        const cam = cameraRef.current
        const ctrl = orbitRef.current
        if (!cam || !ctrl) return
        cam.position.set(6, 6, 6)
        ctrl.target?.set?.(0, 0, 0)
        ctrl.update?.()
      },
    })
  }, [onControlsReady])

  useEffect(() => {
    onMotionPickReady?.({
      requestMoveDelta: (onDelta) => {
        pickMoveRef.current = { onDelta }
        pickVizRef.current = { done: false }
      },
      cancel: () => {
        pickMoveRef.current = null
        pickVizRef.current = { done: false }
      },
    })
  }, [onMotionPickReady])

  useEffect(() => {
    onAnimControlsReady?.({
      previewSequence: ({ steps, loop, bounce, speed }) => {
        // stop existing sequences for selected
        for (const id of state.selectedIds) {
          const tl = sequenceTimelines.current.get(id)
          if (tl) tl.kill()
          sequenceTimelines.current.delete(id)
          // restore base if we have it
          const base = sequenceBases.current.get(id)
          const obj = objectRefs.current.get(id)
          if (base && obj) {
            obj.position.copy(base.pos)
            obj.rotation.copy(base.rot)
            obj.scale.copy(base.scale)
          }
          sequenceBases.current.delete(id)
        }

        for (const id of state.selectedIds) {
          const obj = objectRefs.current.get(id)
          if (!obj) continue
          sequenceBases.current.set(id, {
            pos: obj.position.clone(),
            rot: obj.rotation.clone(),
            scale: obj.scale.clone(),
          })

          const tl = gsap.timeline({
            repeat: loop ? -1 : 0,
            yoyo: bounce,
            defaults: { ease: 'power1.inOut' },
          })
          tl.timeScale(Math.max(0.05, speed))

          for (const s of steps) applyStepToTimeline(tl, obj, s)

          tl.play(0)
          sequenceTimelines.current.set(id, tl)
        }
      },
      pauseSequence: () => {
        for (const id of state.selectedIds) {
          sequenceTimelines.current.get(id)?.pause()
        }
      },
      resumeSequence: () => {
        for (const id of state.selectedIds) {
          sequenceTimelines.current.get(id)?.resume()
        }
      },
      stopSequence: () => {
        for (const id of state.selectedIds) {
          const tl = sequenceTimelines.current.get(id)
          if (tl) tl.kill()
          sequenceTimelines.current.delete(id)
          const base = sequenceBases.current.get(id)
          const obj = objectRefs.current.get(id)
          if (base && obj) {
            obj.position.copy(base.pos)
            obj.rotation.copy(base.rot)
            obj.scale.copy(base.scale)
          }
          sequenceBases.current.delete(id)
        }
      },
    })
  }, [onAnimControlsReady, state.selectedIds])

  return (
    <div
      ref={hostRef}
      style={{ position: 'absolute', inset: 0 }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [6, 6, 6], fov: 45, near: 0.1, far: 2000 }}
        onCreated={({ camera }) => {
          cameraRef.current = camera as THREE.PerspectiveCamera
        }}
        onPointerMissed={() => {
          if (pickMoveRef.current) return
          api.clearSelection()
        }}
        gl={{ antialias: true, alpha: false }}
      >
        <color attach="background" args={['#e9f5fb']} />
        <Scene
          orbitRef={orbitRef}
          shapes={state.shapes}
          selectedIds={state.selectedIds}
          groups={state.groups}
          registerObject={(id, obj) => {
            objectRefs.current.set(id, obj)
          }}
          onPickPoint={(p) => {
            const pick = pickMoveRef.current
            if (!pick) return
            const p2 = p.clone()
            p2.y = 0.03
            if (!pick.a) {
              pick.a = p2.clone()
              pickVizRef.current = { a: p2.clone(), current: p2.clone(), done: false }
              return
            }
            const dx = p2.x - pick.a.x
            const dz = p2.z - pick.a.z
            pick.onDelta(dx, dz)
            // finalize line to green until user adds step
            pickVizRef.current = { a: pick.a.clone(), b: p2.clone(), current: p2.clone(), done: true }
            pickMoveRef.current = null
          }}
          onSelect={(id, additive) => {
            if (!id) return api.clearSelection()
            if (additive) return api.toggleSelection(id)
            // if this id is a member of a group, select the whole group
            for (const g of Object.values(state.groups)) {
              if (g.memberIds.includes(id)) {
                api.setSelection(g.memberIds)
                api.setActiveGroup(g.id)
                return
              }
            }
            api.setActiveGroup(null)
            api.setSelection([id])
          }}
          onPatch={api.patchShape}
          onConsumeDrop={(planePoint) => {
            if (!drop) return
            api.addShape(createShape(drop.type, { x: planePoint.x, y: planePoint.z }))
            setDrop(null)
          }}
          drop={drop}
          host={hostRef}
        />
      </Canvas>
    </div>
  )
}

function applyStepToTimeline(tl: gsap.core.Timeline, obj: THREE.Object3D, s: AnimationStep) {
  if (s.type === 'wait') {
    tl.to({}, { duration: Math.max(0, s.duration) })
    return
  }
  if (s.type === 'move') {
    tl.to(
      obj.position,
      {
        x: `+=${s.dx}`,
        z: `+=${s.dz}`,
        duration: Math.max(0.01, s.duration),
        ease: s.ease || 'power2.out',
      },
      '>',
    )
    return
  }
  if (s.type === 'rotate') {
    tl.to(
      obj.rotation,
      {
        y: `+=${(s.deg * Math.PI) / 180}`,
        duration: Math.max(0.01, s.duration),
        ease: s.ease || 'power1.inOut',
      },
      '>',
    )
    return
  }
  if (s.type === 'scale') {
    tl.to(
      obj.scale,
      {
        x: `*=${s.factor}`,
        y: `*=${s.factor}`,
        z: `*=${s.factor}`,
        duration: Math.max(0.01, s.duration),
        ease: s.ease || 'power2.out',
      },
      '>',
    )
  }
}

function Scene({
  orbitRef,
  shapes,
  selectedIds,
  groups,
  registerObject,
  onPickPoint,
  onSelect,
  onPatch,
  drop,
  host,
  onConsumeDrop,
}: {
  orbitRef: React.RefObject<any>
  shapes: AnyShape[]
  selectedIds: string[]
  groups: Record<string, { id: string; memberIds: string[] }>
  registerObject: (id: string, obj: THREE.Object3D) => void
  onPickPoint: (p: THREE.Vector3) => void
  onSelect: (id: string | null, additive: boolean) => void
  onPatch: (id: string, patch: Partial<AnyShape>) => void
  drop: DropRequest
  host: React.RefObject<HTMLDivElement | null>
  onConsumeDrop: (planePoint: THREE.Vector3) => void
}) {
  const { camera, gl } = useThree()
  const selectedMeshRef = useRef<THREE.Object3D>(null)
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), [])
  const dragRef = useRef<
    | {
      ids: string[]
      offsets: Record<string, { offsetX: number; offsetZ: number }>
    }
    | null
  >(null)

  // Resolve HTML drop point into 3D plane point once we have a renderer + camera.
  const onCreated = (state: any) => {
    if (!drop) return
    const el = host.current
    if (!el) return

    const rect = el.getBoundingClientRect()
    const ndc = new THREE.Vector2(
      ((drop.clientX - rect.left) / rect.width) * 2 - 1,
      -(((drop.clientY - rect.top) / rect.height) * 2 - 1),
    )
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(ndc, state.camera)
    const hit = new THREE.Vector3()
    const ok = raycaster.ray.intersectPlane(plane, hit)
    if (!ok) return
    onConsumeDrop(hit)
  }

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

  const onGroundPointerDown = (e: any) => {
    const hit = getPlanePointFromClient(e.clientX, e.clientY)
    if (!hit) return
    onPickPoint(hit)
  }

  const onGroundPointerMove = (e: any) => {
    // cursor tracking line while picking
    const pick = (globalThis as any).__shapeCraftPickVizRef as
      | { current: { a?: THREE.Vector3; b?: THREE.Vector3; current?: THREE.Vector3; done: boolean } }
      | undefined
    if (!pick?.current?.a || pick.current.done) return
    const hit = getPlanePointFromClient(e.clientX, e.clientY)
    if (!hit) return
    const h2 = hit.clone()
    h2.y = 0.03
    pick.current.current = h2
  }

  const endDrag = () => {
    dragRef.current = null
    if (orbitRef.current) orbitRef.current.enabled = true
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', endDrag)
  }

  const onPointerMove = (ev: PointerEvent) => {
    const drag = dragRef.current
    if (!drag) return
    const hit = getPlanePointFromClient(ev.clientX, ev.clientY)
    if (!hit) return
    for (const id of drag.ids) {
      const off = drag.offsets[id]
      if (!off) continue
      onPatch(id, { x: hit.x - off.offsetX, y: hit.z - off.offsetZ })
    }
  }

  const findGroupForMember = (id: string) => {
    for (const g of Object.values(groups)) {
      if (g.memberIds.includes(id)) return g
    }
    return null
  }

  const startDrag = (shape: AnyShape) => (e: any, shiftKey: boolean) => {
    const hit = getPlanePointFromClient(e.clientX, e.clientY)
    if (!hit) return
    const additive = shiftKey
    const group = !additive ? findGroupForMember(shape.id) : null

    const nextSelectedIds = additive
      ? selectedIds.includes(shape.id)
        ? selectedIds.filter((x) => x !== shape.id)
        : [...selectedIds, shape.id]
      : group
        ? group.memberIds.slice()
        : [shape.id]

    // apply selection
    if (additive) onSelect(shape.id, true)
    else onSelect(shape.id, false)

    const offsets: Record<string, { offsetX: number; offsetZ: number }> = {}
    for (const id of nextSelectedIds) {
      const s = shapes.find((x) => x.id === id)
      if (!s) continue
      offsets[id] = { offsetX: hit.x - s.x, offsetZ: hit.z - s.y }
    }
    dragRef.current = { ids: nextSelectedIds, offsets }
    if (orbitRef.current) orbitRef.current.enabled = false
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', endDrag, { once: true })
  }

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[10, 14, 6]} intensity={0.75} castShadow />

      <Grid
        infiniteGrid
        cellSize={0.5}
        sectionSize={2.5}
        sectionColor="#7bb8d9"
        cellColor="#b6d9ee"
        fadeDistance={85}
        fadeStrength={1}
      />

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        onPointerDown={onGroundPointerDown}
        onPointerMove={onGroundPointerMove}
      >
        <planeGeometry args={[2000, 2000]} />
        <meshStandardMaterial color="#e9f5fb" />
      </mesh>

      <PickLine />

      <OrbitControls ref={orbitRef} makeDefault enableDamping dampingFactor={0.08} />

      <DropResolver drop={drop} onCreated={onCreated} />

      {shapes
        .filter((s) => !selectedIds.includes(s.id))
        .map((shape) => (
          <ShapeMesh
            key={shape.id}
            shape={shape}
            selected={false}
            onSelect={(shiftKey) => onSelect(shape.id, shiftKey)}
            onDragStart={startDrag(shape)}
            onObjectReady={(obj) => registerObject(shape.id, obj)}
          />
        ))}

      {selectedIds.map((id) => {
        const shape = shapes.find((s) => s.id === id)
        if (!shape) return null
        return (
          <ShapeMesh
            key={id}
            shape={shape}
            selected
            onSelect={(shiftKey) => onSelect(shape.id, shiftKey)}
            objectRef={id === selectedIds[0] ? selectedMeshRef : undefined}
            onDragStart={startDrag(shape)}
            onObjectReady={(obj) => registerObject(shape.id, obj)}
          />
        )
      })}

      {selectedIds.length ? (
        <SelectionGizmo
          shapes={shapes.filter((s) => selectedIds.includes(s.id))}
          onPatch={onPatch}
        />
      ) : null}
    </>
  )
}

function PickLine() {
  const lineRef = useRef<THREE.Mesh | null>(null)
  const matRef = useRef<THREE.MeshBasicMaterial | null>(null)

  useFrame(() => {
    const v = (globalThis as any).__shapeCraftPickVizRef as
      | { current: { a?: THREE.Vector3; b?: THREE.Vector3; current?: THREE.Vector3; done: boolean } }
      | undefined
    const a = v?.current?.a
    const c = v?.current?.current
    const b = v?.current?.b
    const done = !!v?.current?.done
    const end = done ? b : c

    const mesh = lineRef.current
    const mat = matRef.current
    if (!mesh || !mat) return

    if (!a || !end) {
      mesh.visible = false
      return
    }

    mesh.visible = true
    mat.color.set(done ? '#22c55e' : '#f97316')

    const start = a
    const finish = end
    const dir = new THREE.Vector3().subVectors(finish, start)
    const len = dir.length()
    if (len < 0.0001) {
      mesh.visible = false
      return
    }
    dir.normalize()

    const mid = new THREE.Vector3().addVectors(start, finish).multiplyScalar(0.5)
    mesh.position.copy(mid)

    // cylinder default is aligned with Y axis
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    mesh.quaternion.copy(quat)

    // scale y to length, x/z to thickness
    mesh.scale.set(1, len, 1)
  })

  return (
    <>
      <mesh ref={lineRef} frustumCulled={false} renderOrder={999}>
        <cylinderGeometry args={[0.03, 0.03, 1, 12]} />
        <meshBasicMaterial ref={matRef} depthTest={false} toneMapped={false} />
      </mesh>
    </>
  )
}

function DropResolver({ drop, onCreated }: { drop: DropRequest; onCreated: (state: any) => void }) {
  const three = useThree()
  useFrame(() => {
    if (!drop) return
    onCreated(three)
  })
  return null
}

