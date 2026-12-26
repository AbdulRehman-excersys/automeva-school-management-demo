import type { Announcement, Role, SchoolData } from '@/types'
import { DEMO } from '@/data/seed'
import { classesForTeacher } from './selectors'

export function visibleAnnouncements(data: SchoolData, role: Role, childId: string): Announcement[] {
  const sorted = [...data.announcements].sort((a, b) => b.date.localeCompare(a.date))
  if (role === 'admin' || role === 'principal') return sorted
  if (role === 'teacher') {
    const mine = classesForTeacher(data, DEMO.teacherId).map((c) => c.id)
    return sorted.filter(
      (a) =>
        a.author === data.personas.teacher ||
        (a.recipients.includes('teachers') && (!a.classIds.length || a.classIds.some((c) => mine.includes(c)))),
    )
  }
  const classId = data.students.find((s) => s.id === (role === 'student' ? DEMO.studentId : childId))?.classId
  const group = role === 'student' ? 'students' : 'parents'
  return sorted.filter((a) => a.recipients.includes(group) && (!a.classIds.length || (classId && a.classIds.includes(classId))))
}
