import type { EditorAction, EditorState } from './types'
import { createId } from '../utils/id.ts'

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'shape.add': {
      if (state.shapes.some((s) => s.id === action.shape.id)) return state
      return {
        ...state,
        shapes: [...state.shapes, action.shape],
      }
    }
    case 'shape.patch': {
      const idx = state.shapes.findIndex((s) => s.id === action.id)
      if (idx < 0) return state
      const next = [...state.shapes]
      next[idx] = { ...next[idx], ...action.patch } as typeof next[number]
      return {
        ...state,
        shapes: next,
      }
    }
    case 'shape.remove': {
      const next = state.shapes.filter((s) => s.id !== action.id)
      if (next.length === state.shapes.length) return state

      const selectedIds = state.selectedIds.filter((id) => id !== action.id)
      const groups: EditorState['groups'] = {}
      for (const [gid, g] of Object.entries(state.groups)) {
        const members = g.memberIds.filter((id) => id !== action.id)
        if (members.length >= 2) groups[gid] = { id: gid, memberIds: members }
      }
      const activeGroupId =
        state.activeGroupId && groups[state.activeGroupId] ? state.activeGroupId : null

      return { ...state, shapes: next, selectedIds, groups, activeGroupId }
    }
    case 'selection.set': {
      const ids = uniq(action.ids)
      const activeGroupId =
        state.activeGroupId && ids.length && state.groups[state.activeGroupId]
          ? state.activeGroupId
          : null
      return shallowEqArray(state.selectedIds, ids) && state.activeGroupId === activeGroupId
        ? state
        : { ...state, selectedIds: ids, activeGroupId }
    }
    case 'selection.toggle': {
      const has = state.selectedIds.includes(action.id)
      const ids = has
        ? state.selectedIds.filter((id) => id !== action.id)
        : [...state.selectedIds, action.id]
      const activeGroupId = null
      return shallowEqArray(state.selectedIds, ids) && state.activeGroupId === activeGroupId
        ? state
        : { ...state, selectedIds: ids, activeGroupId }
    }
    case 'selection.clear':
      return state.selectedIds.length || state.activeGroupId
        ? { ...state, selectedIds: [], activeGroupId: null }
        : state
    case 'group.createFromSelection': {
      if (state.selectedIds.length < 2) return state
      const gid = createId('group')
      const groups = { ...state.groups, [gid]: { id: gid, memberIds: uniq(state.selectedIds) } }
      return { ...state, groups, activeGroupId: gid }
    }
    case 'group.select': {
      if (action.id === null) {
        return state.activeGroupId === null ? state : { ...state, activeGroupId: null }
      }
      const g = state.groups[action.id]
      if (!g) return state
      return state.activeGroupId === action.id ? state : { ...state, activeGroupId: action.id, selectedIds: g.memberIds }
    }
    case 'viewport.set':
      return { ...state, viewport: action.viewport }
    default:
      return state
  }
}

function uniq(ids: string[]) {
  const out: string[] = []
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  return out
}

function shallowEqArray(a: string[], b: string[]) {
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

