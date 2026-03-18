import { createContext, useContext } from 'react'

export type MotionPickApi = {
  requestMoveDelta: (onDelta: (dx: number, dz: number) => void) => void
  cancel: () => void
}

const MotionPickContext = createContext<MotionPickApi | null>(null)

export function MotionPickProvider({
  value,
  children,
}: {
  value: MotionPickApi
  children: React.ReactNode
}) {
  return <MotionPickContext.Provider value={value}>{children}</MotionPickContext.Provider>
}

export function useMotionPick() {
  const ctx = useContext(MotionPickContext)
  if (!ctx) throw new Error('useMotionPick must be used within MotionPickProvider')
  return ctx
}

