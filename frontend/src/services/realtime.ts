import { io, Socket } from 'socket.io-client'
import { API_BASE_URL } from './api'

let socket: Socket | null = null

export function connectRealtime() {
  const token = localStorage.getItem('portal_token')
  if (!token) return null
  if (socket?.connected) return socket
  socket?.disconnect()
  socket = io(API_BASE_URL, { auth: { token }, transports: ['websocket', 'polling'] })
  return socket
}

export function getRealtimeSocket() {
  return socket
}

export function disconnectRealtime() {
  socket?.disconnect()
  socket = null
}
