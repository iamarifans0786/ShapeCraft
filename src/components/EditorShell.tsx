import { EditorStoreProvider } from '../canvas/editorStore.tsx'
import { ShapesPanel } from './ShapesPanel'
import { Toolbar } from './Toolbar'
import { Canvas3D } from '../canvas3d/Canvas3D.tsx'
import { CameraControlsProvider, type CameraControlsApi } from '../canvas3d/cameraControls'
import { useMemo, useState } from 'react'
import {
  AnimationControlsProvider,
  type AnimationControlsApi,
} from '../canvas3d/animationControls.tsx'
import { MotionPickProvider, type MotionPickApi } from '../canvas3d/motionPickControls'

export function EditorShell() {
  const [controls, setControls] = useState<CameraControlsApi>(() => ({
    zoomIn: () => {},
    zoomOut: () => {},
    resetView: () => {},
  }))
  const [animControls, setAnimControls] = useState<AnimationControlsApi>(() => ({
    previewSequence: () => {},
    pauseSequence: () => {},
    resumeSequence: () => {},
    stopSequence: () => {},
  }))
  const [motionPick, setMotionPick] = useState<MotionPickApi>(() => ({
    requestMoveDelta: () => {},
    cancel: () => {},
  }))

  const stableControls = useMemo(() => controls, [controls])
  const stableAnimControls = useMemo(() => animControls, [animControls])
  const stableMotionPick = useMemo(() => motionPick, [motionPick])

  return (
    <EditorStoreProvider>
      <CameraControlsProvider value={stableControls}>
        <MotionPickProvider value={stableMotionPick}>
          <AnimationControlsProvider value={stableAnimControls}>
            <div className="appShell">
              <Toolbar />
              <main className="canvasHost">
                <Canvas3D
                  onControlsReady={setControls}
                  onAnimControlsReady={setAnimControls}
                onMotionPickReady={setMotionPick as unknown as (api: import('../canvas3d/motionPickControls').MotionPickApi) => void}
                />
              </main>
              <ShapesPanel />
            </div>
          </AnimationControlsProvider>
        </MotionPickProvider>
      </CameraControlsProvider>
    </EditorStoreProvider>
  )
}

