import type { ShapeType } from '../canvas/types'

export type ShapeCatalogItem = {
  type: ShapeType
  title: string
}

export const shapeCatalog: ShapeCatalogItem[] = [
  { type: 'rect', title: 'Rectangle' },
  { type: 'circle', title: 'Circle' },
  { type: 'triangle', title: 'Triangle' },
  { type: 'star', title: 'Star' },
  { type: 'line', title: 'Line' },
  { type: 'cylinder', title: 'Cylinder' },
  { type: 'cube', title: 'Cube' },
  { type: 'polygon', title: 'Polygon' },
]

