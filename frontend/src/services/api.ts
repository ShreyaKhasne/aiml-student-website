export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export type ApiUser = {
  id: number
  name: string
  identifier: string
  email?: string
  role: 'Student' | 'Faculty' | 'Admin' | 'Proctor'
  approved: boolean
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('portal_token')
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  const contentType = response.headers.get('content-type') || ''
  const body = contentType.includes('application/json') ? await response.json() : null
  if (!response.ok) {
    const error = new Error(body?.message || `Request failed (${response.status})`) as Error & { status: number }
    error.status = response.status
    throw error
  }
  return body as T
}

export async function login(identifier: string, password: string, role: string) {
  return apiRequest<{ token: string; user: ApiUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password, role })
  })
}

export async function register(payload: {
  name: string
  identifier: string
  email: string
  password: string
  role: string
}) {
  return apiRequest<{ id: number; message: string; approved: boolean }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}
