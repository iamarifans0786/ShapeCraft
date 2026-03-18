import { createContext, useContext, useMemo, useReducer } from 'react'
import { editorReducer } from './editorReducer'
import type { AnyShape, EditorAction, EditorState } from './types'
import { createId } from '../utils/id.ts'

type EditorStore = {
  state: EditorState
  dispatch: (action: EditorAction) => void
  api: {
    addShape: (shape: AnyShape) => void
    patchShape: (id: string, patch: Partial<AnyShape>) => void
    removeShape: (id: string) => void
    setSelection: (ids: string[]) => void
    toggleSelection: (id: string) => void
    clearSelection: () => void
    createGroupFromSelection: () => void
    setActiveGroup: (id: string | null) => void
    setViewport: (next: EditorState['viewport']) => void
    seedDemoIfEmpty: () => void
  }
}

const EditorStoreContext = createContext<EditorStore | null>(null)

const initialState: EditorState = {
  viewport: { x: 0, y: 0, scale: 1 },
  shapes: [],
  selectedIds: [],
  activeGroupId: null,
  groups: {},
}

export function EditorStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(editorReducer, initialState)

  const api = useMemo<EditorStore['api']>(() => {
    return {
      addShape: (shape) => dispatch({ type: 'shape.add', shape }),
      patchShape: (id, patch) => dispatch({ type: 'shape.patch', id, patch }),
      removeShape: (id) => dispatch({ type: 'shape.remove', id }),
      setSelection: (ids) => dispatch({ type: 'selection.set', ids }),
      toggleSelection: (id) => dispatch({ type: 'selection.toggle', id }),
      clearSelection: () => dispatch({ type: 'selection.clear' }),
      createGroupFromSelection: () => dispatch({ type: 'group.createFromSelection' }),
      setActiveGroup: (id) => dispatch({ type: 'group.select', id }),
      setViewport: (viewport) => dispatch({ type: 'viewport.set', viewport }),
      seedDemoIfEmpty: () => {
        if (state.shapes.length) return
        const id = createId('rect')
        dispatch({
          type: 'shape.add',
          shape: {
            id,
            type: 'rect',
            x: 0,
            y: 0,
            width: 1.6,
            depth: 1.1,
            height: 1,
            rotation: 0,
            color: '#7c5cff',
          },
        })
        dispatch({ type: 'selection.set', ids: [id] })
      },
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.shapes.length])

  const store = useMemo<EditorStore>(() => ({ state, dispatch, api }), [state, api])

  return <EditorStoreContext.Provider value={store}>{children}</EditorStoreContext.Provider>
}

export function useEditorStore() {
  const store = useContext(EditorStoreContext)
  if (!store) throw new Error('useEditorStore must be used within EditorStoreProvider')
  return store
}

