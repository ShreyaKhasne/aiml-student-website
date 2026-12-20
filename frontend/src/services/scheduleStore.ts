import { useSyncExternalStore } from 'react'
import { apiRequest } from './api'
import { connectRealtime } from './realtime'

export type ScheduleItem = { id: string; name: string; subject: string; date: string; time: string }

const storageKey = 'sanjivani_schedules'
export const defaultSchedules: ScheduleItem[] = [
  { id: 'data-structures', name: 'Data Structures — Mid Semester', subject: 'CS-201', date: '18 Dec 2026', time: '10:00 AM' },
  { id: 'database-management', name: 'Database Management', subject: 'CS-302', date: '20 Dec 2026', time: '2:00 PM' },
]

function readSchedules(): ScheduleItem[] {
  try {
    const stored = localStorage.getItem(storageKey)
    if (!stored) return defaultSchedules
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed : defaultSchedules
  } catch {
    return defaultSchedules
  }
}

let schedules = readSchedules()
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

export function getSchedules() {
  return schedules
}

export function setSchedules(next: ScheduleItem[]) {
  schedules = next
  localStorage.setItem(storageKey, JSON.stringify(next))
  emit()
}

export function subscribeSchedules(listener: () => void) {
  listeners.add(listener)
  const storageListener = (event: StorageEvent) => {
    if (event.key === storageKey) {
      schedules = readSchedules()
      listener()
    }
  }
  window.addEventListener('storage', storageListener)
  const socket = connectRealtime()
  const refreshFromApi = async () => {
    try {
      const rows = await apiRequest<Array<ScheduleItem & { exam_id: number | null }>>('/api/schedules')
      const next = rows.map(({ id, name, subject, date, time }) => ({ id: String(id), name, subject, date, time }))
      if (next.length) setSchedules(next)
    } catch {
      // Keep the local/offline schedule fallback when the API is unavailable.
    }
  }
  const handleResourceUpdate = (event: { resource?: string }) => {
    if (event.resource === 'schedules') void refreshFromApi()
  }
  socket?.on('resource-updated', handleResourceUpdate)
  void refreshFromApi()
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', storageListener)
    socket?.off('resource-updated', handleResourceUpdate)
  }
}

export function useSchedules() {
  return useSyncExternalStore(subscribeSchedules, getSchedules, getSchedules)
}

export function scheduleStart(schedule: ScheduleItem): Date | null {
  let date: Date
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(schedule.date)
  if (iso) {
    date = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  } else {
    const dayMonthYear = /^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/.exec(schedule.date.trim())
    if (dayMonthYear) {
      const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
      const monthIndex = months.findIndex((month) => dayMonthYear[2].toLowerCase().startsWith(month))
      date = monthIndex >= 0 ? new Date(Number(dayMonthYear[3]), monthIndex, Number(dayMonthYear[1])) : new Date(NaN)
    } else {
      const parsed = new Date(schedule.date)
      date = Number.isNaN(parsed.getTime()) ? new Date(NaN) : parsed
    }
  }
  if (Number.isNaN(date.getTime())) return null

  const clock = schedule.time.trim()
  let hours = 0
  let minutes = 0
  const twelveHour = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(clock)
  if (twelveHour) {
    hours = Number(twelveHour[1]) % 12
    if (twelveHour[3].toUpperCase() === 'PM') hours += 12
    minutes = Number(twelveHour[2])
  } else {
    const twentyFourHour = /^(\d{1,2}):(\d{2})$/.exec(clock)
    if (twentyFourHour) {
      hours = Number(twentyFourHour[1])
      minutes = Number(twentyFourHour[2])
    } else return null
  }
  date.setHours(hours, minutes, 0, 0)
  return date
}
