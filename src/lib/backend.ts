import { createClient } from '@supabase/supabase-js'
import type { Action, Snapshot } from '../types'
const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
export const backendConfigured = Boolean(url && key)
export const supabase = backendConfigured ? createClient(url!, key!) : null

export async function fetchSnapshot(eventId?: string): Promise<Snapshot> {
  if (!supabase) throw new Error('Backend non configurato.')
  let { data, error } = await supabase.rpc('santa_snapshot', { requested_event: eventId || null })
  if (error?.code === 'P0001' && eventId) {
    // The selected event may have been deleted, or access revoked, on another device.
    const fallback = await supabase.rpc('santa_snapshot', { requested_event: null })
    data = fallback.data
    error = fallback.error
  }
  if (error) throw new Error(error.message)
  return data as Snapshot
}
export async function backendAction(action: Action, payload: Record<string, unknown>) {
  if (!supabase) throw new Error('Backend non configurato.')
  const { data, error } = await supabase.functions.invoke('quick-function', {
    body: { action, payload },
  })
  if (error) {
    let message = 'Operazione non riuscita. Riprova tra un momento.'
    try {
      message = (await error.context.json()).error || message
    } catch {
      /* network failure */
    }
    throw new Error(message)
  }
  if (data?.error) throw new Error(data.error)
  return data as { inviteUrl?: string; eventId?: string }
}
