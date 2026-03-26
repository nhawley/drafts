/**
 * Session persistence — save/load canvas sessions via MMKV
 */
import { create } from 'zustand'
import { createMMKV } from 'react-native-mmkv'
import type { CanvasNode, Cluster } from './canvasStore'

const storage = createMMKV({ id: 'draft-sessions' })
const SESSIONS_KEY = 'sessions'

export type Session = {
  id: string
  nodes: CanvasNode[]
  clusters: Cluster[]
  palette: string[]
  createdAt: number
}

type SessionState = {
  sessions: Session[]
  saveSession: (data: Omit<Session, 'id' | 'createdAt'>) => void
  deleteSession: (id: string) => void
  loadSessions: () => void
}

function persistSessions(sessions: Session[]) {
  storage.set(SESSIONS_KEY, JSON.stringify(sessions))
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessions: [],

  loadSessions: () => {
    const raw = storage.getString(SESSIONS_KEY)
    if (raw) {
      try {
        set({ sessions: JSON.parse(raw) })
      } catch {
        // corrupted — start fresh
      }
    }
  },

  saveSession: (data) => {
    const session: Session = {
      ...data,
      id: `session-${Date.now()}`,
      createdAt: Date.now(),
    }
    const updated = [session, ...get().sessions]
    persistSessions(updated)
    set({ sessions: updated })
  },

  deleteSession: (id) => {
    const updated = get().sessions.filter((s) => s.id !== id)
    persistSessions(updated)
    set({ sessions: updated })
  },
}))
