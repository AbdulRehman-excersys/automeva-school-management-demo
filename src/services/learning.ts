import type { SchoolData } from '@/types'

export const courseLessons = (data: SchoolData, classId: string, subjectId: string) =>
  data.lessons.filter((l) => l.subjectId === subjectId && (!l.classId || l.classId === classId))
export const courseResources = (data: SchoolData, classId: string, subjectId: string) =>
  data.resources.filter((r) => r.subjectId === subjectId && (!r.classId || r.classId === classId))
export function courseProgress(data: SchoolData, studentId: string, classId: string, subjectId: string) {
  const lessons = courseLessons(data, classId, subjectId)
  const completed = new Set(data.completed[studentId] ?? [])
  const done = lessons.filter((l) => completed.has(l.id)).length
  return { done, total: lessons.length, percent: lessons.length ? (done / lessons.length) * 100 : 0 }
}
