import { createContext, useContext } from 'react'
import type { Action, Page, Snapshot } from './types'
export interface AppContextValue {
  snapshot: Snapshot
  demo: boolean
  busy: boolean
  act: (
    action: Action,
    payload?: Record<string, unknown>,
    success?: string,
  ) => Promise<{ inviteUrl?: string; eventId?: string } | null>
  navigate: (page: Page) => void
  refresh: (eventId?: string) => Promise<void>
  notify: (message: string, error?: boolean) => void
}
export const AppContext = createContext<AppContextValue | null>(null)
export function useSanta() {
  const value = useContext(AppContext)
  if (!value) throw new Error('App context missing')
  return value
}
