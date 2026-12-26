import type { SchoolData } from '@/types'
import { TODAY } from '@/lib/dates'
import { money, pct } from '@/lib/format'
import {
  attendanceFor,
  average,
  className,
  enrolled,
  feeSummary,
  invoiceStatus,
  invoiceTotal,
  scoredResults,
  subjectName,
  workStatus,
  fullName,
} from './selectors'
import { buildTimetable, weeklyLoad } from './timetable'

export const REPORTS = {
  enrollment: 'Enrollment',
  attendance: 'Attendance',
  academic: 'Academic performance',
  assignments: 'Assignment completion',
  workload: 'Teacher workload',
  fees: 'Fee collection',
} as const
export type ReportType = keyof typeof REPORTS
export interface ReportFilters {
  from: string
  to: string
  scope: string
}
export interface Report {
  stats: { label: string; value: string }[]
  chart: { title: string; unit: string; data: { name: string; value: number }[] }
  columns: string[]
  rows: (string | number)[][]
  note?: string
}

/** scope is 'all', a year group id or a class id. */
export const classesInScope = (data: SchoolData, scope: string) =>
  data.classes.filter((c) => scope === 'all' || c.id === scope || c.yearGroupId === scope)
const round = (v: number | null) => (v === null ? 0 : Math.round(v * 10) / 10)

export function buildReport(data: SchoolData, type: ReportType, f: ReportFilters): Report {
  const classes = classesInScope(data, f.scope)
  const ids = new Set(classes.map((c) => c.id))
  const students = enrolled(data).filter((s) => ids.has(s.classId))
  const name = (id: string) => className(data, id)

  if (type === 'enrollment') {
    const onRoll = students.filter((s) => s.enrolledOn <= f.to)
    const joined = onRoll.filter((s) => s.enrolledOn >= f.from)
    return {
      stats: [
        { label: 'On roll at end date', value: String(onRoll.length) },
        { label: 'Joined in period', value: String(joined.length) },
        { label: 'Classes', value: String(classes.length) },
      ],
      chart: {
        title: 'Students by class',
        unit: '',
        data: classes.map((c) => ({ name: name(c.id), value: onRoll.filter((s) => s.classId === c.id).length })),
      },
      columns: ['Student ID', 'Name', 'Class', 'Enrolled on', 'Status'],
      rows: onRoll.map((s) => [s.admissionNo, fullName(s), name(s.classId), s.enrolledOn, s.status]),
    }
  }
  if (type === 'attendance') {
    const per = classes.map((c) => ({
      c,
      a: attendanceFor(
        data,
        students.filter((s) => s.classId === c.id).map((s) => s.id),
        f.from,
        f.to,
      ),
    }))
    const all = attendanceFor(
      data,
      students.map((s) => s.id),
      f.from,
      f.to,
    )
    return {
      stats: [
        { label: 'Attendance rate', value: pct(all.rate, 1) },
        { label: 'Absences', value: String(all.absent) },
        { label: 'Late arrivals', value: String(all.late) },
      ],
      chart: { title: 'Attendance rate by class', unit: '%', data: per.map((p) => ({ name: name(p.c.id), value: round(p.a.rate) })) },
      columns: ['Class', 'Present', 'Absent', 'Late', 'Excused', 'Rate %'],
      rows: per.map((p) => [name(p.c.id), p.a.present, p.a.absent, p.a.late, p.a.excused, round(p.a.rate)]),
    }
  }
  if (type === 'academic') {
    const results = scoredResults(data).filter((r) => ids.has(r.classId) && r.date >= f.from && r.date <= f.to)
    const bySubject = data.subjects.map((s) => ({ s, list: results.filter((r) => r.subjectId === s.id) })).filter((x) => x.list.length)
    return {
      stats: [
        { label: 'Average score', value: pct(average(results.map((r) => r.pct)), 1) },
        { label: 'Results recorded', value: String(results.length) },
        { label: 'Below 50%', value: String(results.filter((r) => r.pct < 50).length) },
      ],
      chart: {
        title: 'Average score by subject',
        unit: '%',
        data: bySubject.map((x) => ({ name: x.s.name, value: round(average(x.list.map((r) => r.pct))) })),
      },
      columns: ['Class', 'Subject', 'Results', 'Average %'],
      rows: classes.flatMap((c) =>
        bySubject.flatMap((x) => {
          const list = x.list.filter((r) => r.classId === c.id)
          return list.length ? [[name(c.id), x.s.name, list.length, round(average(list.map((r) => r.pct)))]] : []
        }),
      ),
    }
  }
  if (type === 'assignments') {
    const items = data.assignments.filter((a) => ids.has(a.classId) && a.due >= f.from && a.due <= f.to)
    const rows = items.map((a) => {
      const cls = students.filter((s) => s.classId === a.classId)
      const statuses = cls.map((s) => workStatus(data, a.id, s.id))
      const done = statuses.filter((s) => s === 'Submitted' || s === 'Graded').length
      return { a, total: cls.length, done, graded: statuses.filter((s) => s === 'Graded').length }
    })
    const total = rows.reduce((t, r) => t + r.total, 0)
    const done = rows.reduce((t, r) => t + r.done, 0)
    return {
      stats: [
        { label: 'Completion rate', value: pct(total ? (done / total) * 100 : null) },
        { label: 'Assignments due in period', value: String(items.length) },
        { label: 'Submissions', value: String(done) },
      ],
      chart: {
        title: 'Completion by class',
        unit: '%',
        data: classes.map((c) => {
          const mine = rows.filter((r) => r.a.classId === c.id)
          const t = mine.reduce((x, r) => x + r.total, 0)
          return { name: name(c.id), value: t ? round((mine.reduce((x, r) => x + r.done, 0) / t) * 100) : 0 }
        }),
      },
      columns: ['Assignment', 'Class', 'Subject', 'Due', 'Submitted', 'Graded', 'Students'],
      rows: rows.map((r) => [r.a.title, name(r.a.classId), subjectName(data, r.a.subjectId), r.a.due, r.done, r.graded, r.total]),
    }
  }
  if (type === 'workload') {
    const slots = buildTimetable(data).filter((s) => ids.has(s.classId))
    const list = data.teachers
      .map((t) => ({ t, periods: weeklyLoad(slots, t.id), classes: classes.filter((c) => Object.values(c.teaching).includes(t.id)) }))
      .filter((x) => f.scope === 'all' || x.classes.length)
    return {
      stats: [
        { label: 'Teachers', value: String(list.length) },
        { label: 'Timetabled periods a week', value: String(list.reduce((a, x) => a + x.periods, 0)) },
        { label: 'Highest load', value: String(Math.max(0, ...list.map((x) => x.periods))) },
      ],
      chart: { title: 'Periods per week', unit: '', data: list.map((x) => ({ name: x.t.name, value: x.periods })) },
      columns: ['Teacher', 'Department', 'Status', 'Classes', 'Periods per week'],
      rows: list.map((x) => [x.t.name, x.t.department, x.t.status, x.classes.map((c) => name(c.id)).join(', ') || '–', x.periods]),
      note: 'Workload reflects the current timetable, so the date range does not change it.',
    }
  }
  const invoices = data.invoices.filter((i) => students.some((s) => s.id === i.studentId) && i.issuedOn >= f.from && i.issuedOn <= f.to)
  const sum = feeSummary(invoices)
  return {
    stats: [
      { label: 'Billed', value: money(sum.billed, data.settings) },
      { label: 'Collected', value: money(sum.collected, data.settings) },
      { label: 'Overdue', value: money(sum.overdue, data.settings) },
    ],
    chart: {
      title: `Collected by category (${data.settings.currency})`,
      unit: '',
      data: data.settings.feeCategories.map((c) => ({ name: c, value: feeSummary(invoices.filter((i) => i.category === c)).collected })),
    },
    columns: ['Invoice', 'Student', 'Category', `Amount (${data.settings.currency})`, 'Due', 'Status'],
    rows: invoices.map((i) => {
      const s = data.students.find((x) => x.id === i.studentId)
      return [i.number, s ? fullName(s) : '–', i.category, invoiceTotal(i), i.due, invoiceStatus(i)]
    }),
  }
}

/** Quotes every cell and neutralises values a spreadsheet would run as a formula. */
export function toCsv(columns: string[], rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    let s = String(v)
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return `"${s.replace(/"/g, '""')}"`
  }
  return [columns, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
}

export const defaultFilters = (data: SchoolData): ReportFilters => ({
  from: data.academicYears.find((y) => y.id === data.settings.currentYearId)?.start ?? '2026-09-01',
  to: TODAY,
  scope: 'all',
})
