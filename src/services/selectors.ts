import type { AttendanceStatus, GradingScale, SchoolClass, SchoolData, Settings, Student } from '@/types'
import { TODAY } from '@/lib/dates'

export const fullName = (s: Student) => `${s.firstName} ${s.lastName}`
export const className = (data: SchoolData, classId: string): string => {
  const c = data.classes.find((x) => x.id === classId)
  if (!c) return 'Unassigned'
  return `${data.yearGroups.find((y) => y.id === c.yearGroupId)?.name ?? ''} ${c.section}`.trim()
}
export const subjectName = (data: SchoolData, id: string) => data.subjects.find((s) => s.id === id)?.name ?? 'Unknown subject'
export const teacherName = (data: SchoolData, id: string) => data.teachers.find((t) => t.id === id)?.name ?? 'Unassigned'
export const studentsIn = (data: SchoolData, classId: string) =>
  data.students.filter((s) => s.classId === classId && s.status !== 'Withdrawn')
export const enrolled = (data: SchoolData) => data.students.filter((s) => s.status !== 'Withdrawn')
export const classesForTeacher = (data: SchoolData, teacherId: string): SchoolClass[] =>
  data.classes.filter((c) => Object.values(c.teaching).includes(teacherId))
export const average = (values: number[]): number | null => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null)

/* ---------- Grading ---------- */
export function gradeLabel(pct: number | null, scale: GradingScale | undefined): string {
  if (pct === null) return '–'
  const bands = [...(scale?.bands ?? [])].sort((a, b) => b.min - a.min)
  if (!bands.length) return `${Math.round(pct)}%`
  return (bands.find((b) => Math.round(pct) >= b.min) ?? bands[bands.length - 1]!).label
}
export const activeScale = (s: Settings) => s.scales.find((x) => x.id === s.scaleId) ?? s.scales[0]

/* ---------- Attendance ---------- */
export interface AttendanceSummary {
  present: number
  absent: number
  late: number
  excused: number
  marked: number
  rate: number | null
}
export function summarise(statuses: AttendanceStatus[], rules: Settings['attendance']): AttendanceSummary {
  const c = { present: 0, absent: 0, late: 0, excused: 0 }
  for (const s of statuses) c[s] += 1
  const attended = c.present + (rules.lateCountsAsPresent ? c.late : 0)
  const base = statuses.length - (rules.excusedExcluded ? c.excused : 0)
  return { ...c, marked: statuses.length, rate: base > 0 ? (attended / base) * 100 : null }
}
export function attendanceFor(data: SchoolData, studentIds: string[], from = '0000', to = TODAY): AttendanceSummary {
  const ids = new Set(studentIds)
  const statuses: AttendanceStatus[] = []
  for (const [date, record] of Object.entries(data.attendance)) {
    if (date < from || date > to) continue
    for (const [id, status] of Object.entries(record)) if (ids.has(id)) statuses.push(status)
  }
  return summarise(statuses, data.settings.attendance)
}
export const attendanceDates = (data: SchoolData, from = '0000', to = TODAY) =>
  Object.keys(data.attendance)
    .filter((d) => d >= from && d <= to)
    .sort()

/* ---------- Results ---------- */
export interface Scored {
  assessmentId: string
  studentId: string
  classId: string
  subjectId: string
  date: string
  title: string
  pct: number
  comment?: string
}
export function scoredResults(data: SchoolData): Scored[] {
  const byId = new Map(data.assessments.map((a) => [a.id, a]))
  return data.results.flatMap((r) => {
    const a = byId.get(r.assessmentId)
    return a
      ? [
          {
            assessmentId: a.id,
            studentId: r.studentId,
            classId: a.classId,
            subjectId: a.subjectId,
            date: a.date,
            title: a.title,
            pct: (r.marks / a.maxMarks) * 100,
            comment: r.comment,
          },
        ]
      : []
  })
}
export const studentAverage = (scored: Scored[], studentId: string) =>
  average(scored.filter((r) => r.studentId === studentId).map((r) => r.pct))
export function subjectAverages(data: SchoolData, scored: Scored[], studentId: string) {
  return data.subjects.flatMap((s) => {
    const avg = average(scored.filter((r) => r.studentId === studentId && r.subjectId === s.id).map((r) => r.pct))
    return avg === null ? [] : [{ subjectId: s.id, name: s.name, avg }]
  })
}
/** Average per sitting, oldest first. */
export function trend(scored: Scored[]) {
  const dates = [...new Set(scored.map((r) => r.date))].sort()
  return dates.map((date) => ({
    date,
    title: scored.find((r) => r.date === date)!.title,
    avg: average(scored.filter((r) => r.date === date).map((r) => r.pct))!,
  }))
}
/** Students whose latest sitting average fell by at least `drop` points from their first. */
export function declining(data: SchoolData, drop = 8) {
  const scored = scoredResults(data)
  return enrolled(data)
    .flatMap((s) => {
      const t = trend(scored.filter((r) => r.studentId === s.id))
      if (t.length < 2) return []
      const change = t[t.length - 1]!.avg - t[0]!.avg
      return change <= -drop ? [{ student: s, from: t[0]!.avg, to: t[t.length - 1]!.avg, change }] : []
    })
    .sort((a, b) => a.change - b.change)
}

/* ---------- Assignments ---------- */
export type WorkStatus = 'Graded' | 'Submitted' | 'Overdue' | 'Upcoming'
export function workStatus(data: SchoolData, assignmentId: string, studentId: string): WorkStatus {
  const sub = data.submissions.find((s) => s.assignmentId === assignmentId && s.studentId === studentId)
  if (sub) return sub.marks === undefined ? 'Submitted' : 'Graded'
  const a = data.assignments.find((x) => x.id === assignmentId)
  return a && a.due < TODAY ? 'Overdue' : 'Upcoming'
}
export function overdueWork(data: SchoolData, classIds?: string[]) {
  return enrolled(data)
    .filter((s) => !classIds || classIds.includes(s.classId))
    .flatMap((student) => {
      const items = data.assignments.filter((a) => a.classId === student.classId && workStatus(data, a.id, student.id) === 'Overdue')
      return items.length ? [{ student, items }] : []
    })
    .sort((a, b) => b.items.length - a.items.length)
}
export const awaitingReview = (data: SchoolData, teacherId?: string) => {
  const mine = new Set(data.assignments.filter((a) => !teacherId || a.teacherId === teacherId).map((a) => a.id))
  return data.submissions.filter((s) => s.marks === undefined && mine.has(s.assignmentId))
}

/* ---------- Fees ---------- */
export type InvoiceStatus = 'Paid' | 'Pending' | 'Overdue'
export const invoiceTotal = (i: { amount: number; discount: number }) => Math.max(0, i.amount - i.discount)
export const invoiceStatus = (i: { paidOn?: string; due: string }): InvoiceStatus =>
  i.paidOn ? 'Paid' : i.due < TODAY ? 'Overdue' : 'Pending'
export function feeSummary(invoices: SchoolData['invoices']) {
  const sum = (list: SchoolData['invoices']) => list.reduce((t, i) => t + invoiceTotal(i), 0)
  const billed = sum(invoices)
  const collected = sum(invoices.filter((i) => i.paidOn))
  return {
    billed,
    collected,
    pending: sum(invoices.filter((i) => invoiceStatus(i) === 'Pending')),
    overdue: sum(invoices.filter((i) => invoiceStatus(i) === 'Overdue')),
    rate: billed ? (collected / billed) * 100 : 0,
  }
}
