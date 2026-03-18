import { createContext, useContext } from 'react'

export type AnimationStep =
  | { id: string; type: 'move'; dx: number; dz: number; duration: number; ease: string }
  | { id: string; type: 'rotate'; deg: number; duration: number; ease: string }
  | { id: string; type: 'scale'; factor: number; duration: number; ease: string }
  | { id: string; type: 'wait'; duration: number }

export type AnimationControlsApi = {
  previewSequence: (opts: {
    steps: AnimationStep[]
    loop: boolean
    bounce: boolean
    speed: number
  }) => void
  pauseSequence: () => void
  resumeSequence: () => void
  stopSequence: () => void
}

const AnimationControlsContext = createContext<AnimationControlsApi | null>(null)

export function AnimationControlsProvider({
  value,
  children,
}: {
  value: AnimationControlsApi
  children: React.ReactNode
}) {
  return <AnimationControlsContext.Provider value={value}>{children}</AnimationControlsContext.Provider>
}

export function useAnimationControls() {
  const ctx = useContext(AnimationControlsContext)
  if (!ctx) throw new Error('useAnimationControls must be used within AnimationControlsProvider')
  return ctx
}

