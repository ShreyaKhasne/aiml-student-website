import { useEffect, useState } from 'react'
import { apiRequest } from './api'
import { connectRealtime } from './realtime'

export function useRealtimeResource<T>(resource: string, path: string) {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const refresh = async () => {
      try {
        const result = await apiRequest<T[]>(path)
        if (active) setData(result)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load data')
      } finally {
        if (active) setLoading(false)
      }
    }

    const socket = connectRealtime()
    const handleUpdate = (event: { resource?: string }) => {
      if (event.resource === resource) void refresh()
    }
    socket?.on('resource-updated', handleUpdate)
    void refresh()
    return () => {
      active = false
      socket?.off('resource-updated', handleUpdate)
    }
  }, [resource, path])

  return { data, loading, error }
}
