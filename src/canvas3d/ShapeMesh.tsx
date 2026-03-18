import { Edges } from '@react-three/drei'
import { useMemo } from 'react'
import * as THREE from 'three'
import type { AnyShape } from '../canvas/types'

export function ShapeMesh({
  shape,
  selected,
  onSelect,
  objectRef,
  onDragStart,
  onObjectReady,
}: {
  shape: AnyShape
  selected: boolean
  onSelect: (shiftKey: boolean) => void
  objectRef?: React.RefObject<THREE.Object3D | null>
  onDragStart?: (e: any, shiftKey: boolean) => void
  onObjectReady?: (obj: THREE.Object3D) => void
}) {
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(shape.color),
        roughness: 0.55,
        metalness: 0.05,
      }),
    [shape.color],
  )

  const commonProps = {
    ref: (n: THREE.Object3D | null) => {
      if (objectRef) objectRef.current = n
      if (n) onObjectReady?.(n)
    },
    position: [shape.x, Math.max(0.05, shape.height / 2), shape.y] as const,
    rotation: [0, shape.rotation, 0] as const,
    scale: [shape.width, shape.height, shape.depth] as const,
    castShadow: true,
    onPointerDown: (e: any) => {
      e.stopPropagation()
      const shiftKey = !!(e?.shiftKey ?? e?.nativeEvent?.shiftKey)
      onSelect(shiftKey)
      onDragStart?.(e, shiftKey)
    },
  }

  switch (shape.type) {
    case 'rect':
    case 'cube':
      return (
        <mesh {...commonProps} material={material}>
          <boxGeometry args={[1, 1, 1]} />
          {selected ? <Edges scale={1.01} color="white" /> : null}
        </mesh>
      )
    case 'circle':
      return (
        <mesh
          {...commonProps}
          material={material}
          scale={[shape.width, shape.height, shape.depth] as const}
        >
          <sphereGeometry args={[0.5, 32, 20]} />
          {selected ? <Edges scale={1.01} color="white" /> : null}
        </mesh>
      )
    case 'cylinder':
      return (
        <mesh {...commonProps} material={material}>
          <cylinderGeometry args={[0.5, 0.5, 1, Math.max(6, shape.segments ?? 36)]} />
          {selected ? <Edges scale={1.01} color="white" /> : null}
        </mesh>
      )
    case 'polygon':
      return (
        <mesh {...commonProps} material={material}>
          <cylinderGeometry args={[0.5, 0.5, 1, Math.max(3, shape.sides)]} />
          {selected ? <Edges scale={1.01} color="white" /> : null}
        </mesh>
      )
    case 'triangle':
      return (
        <mesh {...commonProps} material={material}>
          <coneGeometry args={[0.6, 1, 3]} />
          {selected ? <Edges scale={1.01} color="white" /> : null}
        </mesh>
      )
    case 'star': {
      const geo = useMemo(() => {
        const outer = 0.6
        const inner = 0.28
        const pts: THREE.Vector2[] = []
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2
          const r = i % 2 === 0 ? outer : inner
          pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r))
        }
        const shape2d = new THREE.Shape(pts)
        return new THREE.ExtrudeGeometry(shape2d, { depth: 0.5, bevelEnabled: false })
      }, [])
      return (
        <mesh {...commonProps} material={material} geometry={geo}>
          {selected ? <Edges scale={1.01} color="white" /> : null}
        </mesh>
      )
    }
    case 'line':
      return (
        <mesh
          {...commonProps}
          material={material}
          scale={[shape.width, Math.max(0.12, shape.height), Math.max(0.12, shape.depth)] as const}
        >
          <boxGeometry args={[1, 1, 1]} />
          {selected ? <Edges scale={1.01} color="white" /> : null}
        </mesh>
      )
    default:
      return null
  }
}

