export type ShapeType =
  | 'rect'
  | 'circle'
  | 'triangle'
  | 'star'
  | 'line'
  | 'cylinder'
  | 'cube'
  | 'polygon'

export type BaseShape = {
  id: string
  type: ShapeType
  x: number
  y: number
  width: number
  depth: number
  height: number
  rotation: number
  color: string
}

export type RectShape = BaseShape & {
  type: 'rect'
}

export type CircleShape = BaseShape & {
  type: 'circle'
}

export type TriangleShape = BaseShape & {
  type: 'triangle'
}

export type StarShape = BaseShape & {
  type: 'star'
  numPoints: number
  innerRadius: number
  outerRadius: number
}

export type LineShape = BaseShape & {
  type: 'line'
  points: number[] // local points, translated by x/y
  stroke: string
  strokeWidth: number
}

export type CylinderShape = BaseShape & {
  type: 'cylinder'
  segments: number
}

export type CubeShape = BaseShape & {
  type: 'cube'
}

export type PolygonShape = BaseShape & {
  type: 'polygon'
  sides: number
}

export type AnyShape =
  | RectShape
  | CircleShape
  | TriangleShape
  | StarShape
  | LineShape
  | CylinderShape
  | CubeShape
  | PolygonShape

export type Viewport = {
  x: number
  y: number
  scale: number
}

export type EditorState = {
  viewport: Viewport
  shapes: AnyShape[]
  selectedIds: string[]
  activeGroupId: string | null
  groups: Record<string, { id: string; memberIds: string[] }>
}

export type EditorAction =
  | { type: 'shape.add'; shape: AnyShape }
  | { type: 'shape.patch'; id: string; patch: Partial<AnyShape> }
  | { type: 'shape.remove'; id: string }
  | { type: 'selection.set'; ids: string[] }
  | { type: 'selection.toggle'; id: string }
  | { type: 'selection.clear' }
  | { type: 'group.createFromSelection' }
  | { type: 'group.select'; id: string | null }
  | { type: 'viewport.set'; viewport: Viewport }

