import { shapeCatalog } from '../shapes/shapeCatalog'
import { AnimationPanel } from './AnimationPanel'

const dragMime = 'application/x-shapecraft-shape'

export function ShapesPanel() {
  const items2d = shapeCatalog.filter((s) =>
    ['rect', 'circle', 'triangle', 'star', 'line'].includes(s.type),
  )
  const items3d = shapeCatalog.filter((s) => ['cylinder', 'cube', 'polygon'].includes(s.type))

  return (
    <aside className="panel shapesPanel" aria-label="Shapes panel">
      <div className="panelHeader">Shapes</div>
      <div className="panelScroll">
        <div className="shapesSectionTitle">2D</div>
        <div className="shapesGrid">
          {items2d.map((item) => (
            <div
              key={item.type}
              className="shapeTile"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(dragMime, JSON.stringify({ type: item.type }))
                e.dataTransfer.effectAllowed = 'copy'
              }}
              title={`Drag ${item.title} to canvas`}
            >
              <div className="shapePreview" aria-hidden="true">
                <div className={`shapeIcon shapeIcon--${item.type}`} />
              </div>
              <div className="shapeLabel">{item.title}</div>
            </div>
          ))}
        </div>

        <div className="shapesSectionTitle">3D-like</div>
        <div className="shapesGrid">
          {items3d.map((item) => (
            <div
              key={item.type}
              className="shapeTile"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(dragMime, JSON.stringify({ type: item.type }))
                e.dataTransfer.effectAllowed = 'copy'
              }}
              title={`Drag ${item.title} to canvas`}
            >
              <div className="shapePreview" aria-hidden="true">
                <div className={`shapeIcon shapeIcon--${item.type}`} />
              </div>
              <div className="shapeLabel">{item.title}</div>
            </div>
          ))}
        </div>

        <div style={{ height: 8 }} />
        <AnimationPanel />
      </div>
      <div className="panelFooter">developer will provide</div>
    </aside>
  )
}

export function readDraggedShapeType(dt: DataTransfer) {
  const raw = dt.getData(dragMime)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as { type?: string }
    return typeof parsed.type === 'string' ? parsed.type : null
  } catch {
    return null
  }
}

