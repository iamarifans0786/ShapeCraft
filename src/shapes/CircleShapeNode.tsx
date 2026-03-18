import { Circle } from 'react-konva'
import type { CircleShape } from '../canvas/types'

export function CircleShapeNode({
  shape,
  isSelected,
}: {
  shape: CircleShape
  isSelected: boolean
}) {
  const r = Math.min(shape.width, shape.height) / 2
  return (
    <Circle
      x={0}
      y={0}
      radius={r}
      rotation={shape.rotation}
      fill={shape.color}
      stroke={isSelected ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.18)'}
      strokeWidth={isSelected ? 2 : 1}
      shadowColor="rgba(0,0,0,0.35)"
      shadowBlur={12}
      shadowOffset={{ x: 0, y: 6 }}
      shadowOpacity={0.7}
    />
  )
}

