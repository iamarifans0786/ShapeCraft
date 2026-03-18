import { createContext, useContext } from 'react'

export type CameraControlsApi = {
  zoomIn: () => void
  zoomOut: () => void
  resetView: () => void
}

const CameraControlsContext = createContext<CameraControlsApi | null>(null)

export function CameraControlsProvider({
  value,
  children,
}: {
  value: CameraControlsApi
  children: React.ReactNode
}) {
  return <CameraControlsContext.Provider value={value}>{children}</CameraControlsContext.Provider>
}

export function useCameraControls() {
  const ctx = useContext(CameraControlsContext)
  if (!ctx) throw new Error('useCameraControls must be used within CameraControlsProvider')
  return ctx
}

