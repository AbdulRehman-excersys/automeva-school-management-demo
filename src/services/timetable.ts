import type { Period, SchoolData } from '@/types'
import { weekday } from '@/lib/dates'

export interface Slot {
  day: number
  period: Period
  classId: string
  subjectId: string | null
  teacherId: string | null
  room: string
}

/**
 * Derives the week from teaching assignments. Subjects rotate so each class sees a different
 * one per period; if a teacher would still be double-booked the class gets independent study.
 */
export function buildTimetable(data: SchoolData): Slot[] {
  const slots: Slot[] = []
  const { workingDays, periods } = data.settings
  workingDays.forEach((day, di) => {
    periods.forEach((period, pi) => {
      const busy = new Set<string>()
      data.classes.forEach((c, ci) => {
        const subjects = data.subjects.filter((s) => c.teaching[s.id])
        if (!subjects.length) return
        const subject = subjects[(ci + pi + di) % subjects.length]!
        const teacherId = c.teaching[subject.id]!
        const clash = busy.has(teacherId)
        busy.add(teacherId)
        slots.push({ day, period, classId: c.id, subjectId: clash ? null : subject.id, teacherId: clash ? null : teacherId, room: c.room })
      })
    })
  })
  return slots
}
export const slotsOn = (slots: Slot[], date: string) => slots.filter((s) => s.day === weekday(date))
export const weeklyLoad = (slots: Slot[], teacherId: string) => slots.filter((s) => s.teacherId === teacherId).length
