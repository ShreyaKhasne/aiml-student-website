import { apiRequest } from './api'
import { connectRealtime } from './realtime'

export async function loadPortalState<T>(key: string): Promise<T | null> {
  try {
    const result = await apiRequest<{ key: string; value: T }>(`/api/state/${encodeURIComponent(key)}`)
    return result.value
  } catch (error) {
    if (error instanceof Error && 'status' in error && (error as Error & { status?: number }).status === 404) return null
    throw error
  }
}

export async function savePortalState<T>(key: string, value: T): Promise<T> {
  const result = await apiRequest<{ key: string; value: T }>(`/api/state/${encodeURIComponent(key)}`, {
    method: 'PUT',
    body: JSON.stringify({ value })
  })
  return result.value
}

export function subscribePortalState(key: string, listener: (value: unknown) => void) {
  const socket = connectRealtime()
  const handler = (event: { resource?: string; payload?: { key?: string; value?: unknown } }) => {
    if (event.resource === 'portal-state' && event.payload?.key === key) {
      listener(event.payload.value)
    }
  }
  socket?.on('resource-updated', handler)
  return () => socket?.off('resource-updated', handler)
}
