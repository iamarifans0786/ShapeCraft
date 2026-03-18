import type { AnyShape, ShapeType } from '../canvas/types'
import { createId } from '../utils/id.ts'

export function createShape(type: ShapeType, at: { x: number; y: number }): AnyShape {
  switch (type) {
    case 'rect':
      return {
        id: createId('rect'),
        type: 'rect',
        x: at.x,
        y: at.y,
        width: 1.6,
        depth: 1.1,
        height: 1,
        rotation: 0,
        color: '#7c5cff',
      }
    case 'circle':
      return {
        id: createId('circle'),
        type: 'circle',
        x: at.x,
        y: at.y,
        width: 1.4,
        depth: 1.4,
        height: 1,
        rotation: 0,
        color: '#2dd4bf',
      }
    case 'triangle':
      return {
        id: createId('triangle'),
        type: 'triangle',
        x: at.x,
        y: at.y,
        width: 1.6,
        depth: 1.6,
        height: 1,
        rotation: 0,
        color: '#fb7185',
      }
    case 'star':
      return {
        id: createId('star'),
        type: 'star',
        x: at.x,
        y: at.y,
        width: 1.6,
        depth: 1.6,
        height: 1,
        numPoints: 5,
        innerRadius: 32,
        outerRadius: 74,
        rotation: 0,
        color: '#fbbf24',
      }
    case 'line':
      return {
        id: createId('line'),
        type: 'line',
        x: at.x,
        y: at.y,
        width: 1.6,
        depth: 0.2,
        height: 0.4,
        points: [0, 0, 1.6, 0],
        rotation: 0,
        color: 'transparent',
        stroke: 'rgba(255,255,255,0.9)',
        strokeWidth: 6,
      }
    case 'cylinder':
      return {
        id: createId('cylinder'),
        type: 'cylinder',
        x: at.x,
        y: at.y,
        width: 1.6,
        depth: 1.6,
        height: 1.8,
        segments: 36,
        rotation: 0,
        color: '#60a5fa',
      }
    case 'cube':
      return {
        id: createId('cube'),
        type: 'cube',
        x: at.x,
        y: at.y,
        width: 1.4,
        depth: 1.4,
        height: 1.4,
        rotation: 0,
        color: '#a78bfa',
      }
    case 'polygon':
      return {
        id: createId('polygon'),
        type: 'polygon',
        x: at.x,
        y: at.y,
        width: 1.6,
        depth: 1.6,
        height: 1.2,
        sides: 6,
        rotation: 0,
        color: '#34d399',
      }
    default: {
      const exhaustive: never = type
      return exhaustive
    }
  }
}

