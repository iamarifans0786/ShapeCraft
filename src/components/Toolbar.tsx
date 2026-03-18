import { useEditorStore } from '../canvas/editorStore.tsx'
import { useCameraControls } from '../canvas3d/cameraControls'

export function Toolbar() {
  const { state, api } = useEditorStore()
  const camera = useCameraControls()
  const canGroup = state.selectedIds.length >= 2 && !state.activeGroupId
  const canDelete = state.selectedIds.length > 0
  return (
    <header className="topbar">
      <div className="toolbarLeft">
        <div className="brand">ShapeCraft</div>
        <div className="zoomButtons" aria-label="Zoom controls">
          <button type="button" className="iconButton" onClick={camera.zoomIn} title="Zoom in">
            +
          </button>
          <button type="button" className="iconButton" onClick={camera.zoomOut} title="Zoom out">
            -
          </button>
          <button type="button" className="iconButton" onClick={camera.resetView} title="Reset view">
            ⟳
          </button>
        </div>
      </div>
      <div className="toolbarActions">
        <button
          type="button"
          className="toolbarButton"
          disabled={!canGroup}
          onClick={api.createGroupFromSelection}
          title={canGroup ? 'Group selected shapes' : 'Select 2+ shapes to group'}
        >
          Group
        </button>
        {canDelete ? (
          <button
            type="button"
            className="toolbarButton"
            onClick={() => {
              // delete all selected
              for (const id of state.selectedIds) api.removeShape(id)
              api.clearSelection()
            }}
          >
            Delete
          </button>
        ) : (
          <span>developer will provide</span>
        )}
      </div>
    </header>
  )
}

