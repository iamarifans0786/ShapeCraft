import { Rect } from 'react-konva'
import type { RectShape } from '../canvas/types'

export function RectShapeNode({
  shape,
  isSelected,
}: {
  shape: RectShape
  isSelected: boolean
}) {
  return (
    <Rect
      x={-shape.width / 2}
      y={-shape.height / 2}
      width={shape.width}
      height={shape.height}
      rotation={shape.rotation}
      fill={shape.color}
      stroke={isSelected ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.18)'}
      strokeWidth={isSelected ? 2 : 1}
      cornerRadius={8}
      shadowColor="rgba(0,0,0,0.35)"
      shadowBlur={12}
      shadowOffset={{ x: 0, y: 6 }}
      shadowOpacity={0.7}
    />
  )
}

