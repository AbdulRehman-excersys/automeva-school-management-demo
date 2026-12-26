import { describe, expect, it } from 'vitest'
import { createSeed, DEMO } from '@/data/seed'
import { TODAY } from '@/lib/dates'
import { canAccess } from '@/lib/permissions'
import { formatDate } from '@/lib/format'
import { answer, PROMPTS } from '@/services/assistant'
import { assignmentStates } from '@/services/assignments'
import { visibleAnnouncements } from '@/services/audience'
import { distribution, parseMark } from '@/services/grading'
import { buildReport, defaultFilters, REPORTS, toCsv, type ReportType } from '@/services/reports'
import { activeScale, declining, feeSummary, gradeLabel, invoiceStatus, summarise, workStatus } from '@/services/selectors'
import { periodError } from '@/services/settings'
import { buildTimetable, weeklyLoad } from '@/services/timetable'

const data = createSeed()

describe('seed data', () => {
  it('matches the advertised school size', () => {
    expect(data.students).toHaveLength(91)
    expect(data.teachers).toHaveLength(15)
    expect(new Set(data.students.map((s) => `${s.firstName} ${s.lastName}`)).size).toBe(91)
    expect(new Set(data.students.map((s) => s.id)).size).toBe(91)
  })
  it('is identical on every reset', () => expect(createSeed()).toEqual(data))
  it('only references records that exist', () => {
    const students = new Set(data.students.map((s) => s.id))
    for (const s of data.submissions) expect(students.has(s.studentId)).toBe(true)
    for (const r of data.results) expect(students.has(r.studentId)).toBe(true)
    for (const i of data.invoices) expect(students.has(i.studentId)).toBe(true)
    for (const a of data.assignments) expect(data.classes.find((c) => c.id === a.classId)?.teaching[a.subjectId]).toBe(a.teacherId)
  })
  it('leaves only the Year 7A register open today', () => {
    const open = data.students.filter((s) => !data.attendance[TODAY]?.[s.id])
    expect(open.map((s) => s.classId)).toEqual(Array(7).fill('c7a'))
  })
  it('gives the demo student work in each state', () => {
    const states = new Set(data.assignments.filter((a) => a.classId === 'c7a').map((a) => workStatus(data, a.id, DEMO.studentId)))
    expect(states).toEqual(new Set(['Graded', 'Submitted', 'Overdue', 'Upcoming']))
  })
})

describe('grading', () => {
  const scale = activeScale(data.settings)
  it('maps scores to the configured bands', () => {
    expect(gradeLabel(90, scale)).toBe('A+')
    expect(gradeLabel(79.6, scale)).toBe('A')
    expect(gradeLabel(0, scale)).toBe('F')
    expect(gradeLabel(null, scale)).toBe('–')
    expect(gradeLabel(76.4, data.settings.scales[2])).toBe('76%')
    expect(gradeLabel(76, data.settings.scales[1])).toBe('7')
  })
  it('validates marks', () => {
    expect(parseMark('', 50)).toBeNull()
    expect(parseMark('50', 50)).toBe(50)
    for (const bad of ['51', '-1', '4.5', 'abc']) expect(parseMark(bad, 50)).toBe('invalid')
  })
  it('counts every score once in the distribution', () => {
    expect(distribution([95, 82, 82, 10], scale).reduce((t, d) => t + d.value, 0)).toBe(4)
  })
})

describe('attendance and fees', () => {
  it('applies the school attendance rules', () => {
    const marks = ['present', 'late', 'absent', 'excused'] as const
    expect(summarise([...marks], { lateCountsAsPresent: true, excusedExcluded: true, alertBelow: 90 }).rate).toBeCloseTo(66.67, 1)
    expect(summarise([...marks], { lateCountsAsPresent: false, excusedExcluded: false, alertBelow: 90 }).rate).toBe(25)
    expect(summarise([], data.settings.attendance).rate).toBeNull()
  })
  it('derives invoice status and balances totals', () => {
    expect(invoiceStatus({ due: '2026-11-17' })).toBe('Overdue')
    expect(invoiceStatus({ due: TODAY })).toBe('Pending')
    expect(invoiceStatus({ due: '2026-01-01', paidOn: TODAY })).toBe('Paid')
    const f = feeSummary(data.invoices)
    expect(f.collected + f.pending + f.overdue).toBe(f.billed)
  })
})

describe('timetable', () => {
  const slots = buildTimetable(data)
  it('never double-books a teacher or a class', () => {
    for (const key of ['teacherId', 'classId'] as const) {
      const seen = slots.filter((s) => s[key]).map((s) => `${s.day}-${s.period.id}-${s[key]}`)
      expect(new Set(seen).size).toBe(seen.length)
    }
  })
  it('still has no clashes after adding a seventh class', () => {
    const bigger = createSeed()
    bigger.classes.push({ ...bigger.classes[0]!, id: 'extra' })
    const seen = buildTimetable(bigger)
      .filter((s) => s.teacherId)
      .map((s) => `${s.day}-${s.period.id}-${s.teacherId}`)
    expect(new Set(seen).size).toBe(seen.length)
  })
  it('gives the demo teacher a workload', () => expect(weeklyLoad(slots, DEMO.teacherId)).toBe(20))
  it('rejects overlapping periods', () => {
    expect(periodError(data.settings.periods)).toBeNull()
    expect(
      periodError([
        { id: 'a', label: 'A', start: '09:00', end: '10:00' },
        { id: 'b', label: 'B', start: '09:30', end: '10:30' },
      ]),
    ).toMatch(/overlap/)
  })
})

describe('assignments', () => {
  it('reports every state that applies to a class', () => {
    const essay = data.assignments.find((a) => a.id === 'a-c7a-g')!
    expect(assignmentStates(data, essay)).toContain('Graded')
    const sheet = data.assignments.find((a) => a.id === 'a-c7a-o')!
    expect(assignmentStates(data, sheet)).toEqual(expect.arrayContaining(['Submitted', 'Overdue']))
  })
})

describe('reports', () => {
  const filters = defaultFilters(data)
  it('builds every report with matching columns', () => {
    for (const type of Object.keys(REPORTS) as ReportType[]) {
      const r = buildReport(data, type, filters)
      expect(r.rows.length).toBeGreaterThan(0)
      for (const row of r.rows) expect(row).toHaveLength(r.columns.length)
    }
  })
  it('changes with the filters', () => {
    expect(buildReport(data, 'enrollment', { ...filters, scope: 'y7' }).rows).toHaveLength(14)
    expect(buildReport(data, 'enrollment', { ...filters, scope: 'c7a' }).rows).toHaveLength(7)
    expect(buildReport(data, 'assignments', { ...filters, from: '2026-11-18', to: '2026-11-18' }).rows).toHaveLength(0)
  })
  it('escapes CSV and blocks formulas', () => {
    expect(toCsv(['a'], [['=SUM(A1)'], ['say "hi"'], [-5]])).toBe('"a"\r\n"\'=SUM(A1)"\r\n"say ""hi"""\r\n"-5"')
  })
})

describe('assistant', () => {
  const admin = { role: 'admin' as const, teacherId: DEMO.teacherId }
  it('answers each suggested prompt', () => {
    for (const p of PROMPTS) expect(answer(p, data, admin).title).not.toBe('I can answer these')
  })
  it('uses the data', () => {
    expect(declining(data).map((d) => d.student.id)).toContain('s-adam')
    expect(answer('Summarise Grade 6 academic performance', data, admin).title).toContain('Grade 6')
    expect(answer('Summarise Grade 15 results', data, admin).summary).toMatch(/no class data/)
    expect(answer('what is the weather', data, admin).title).toBe('I can answer these')
  })
  it('limits a teacher to their own classes', () => {
    const table = answer('Which students have overdue assignments?', data, { role: 'teacher', teacherId: DEMO.teacherId }).table!
    for (const row of table.rows) expect(['Grade 7 A', 'Grade 8 A']).not.toContain(row[1])
  })
})

describe('roles', () => {
  it('gates routes', () => {
    expect(canAccess('student', '/fees')).toBe(false)
    expect(canAccess('student', '/students/s-zara')).toBe(false)
    expect(canAccess('parent', '/fees')).toBe(true)
    expect(canAccess('principal', '/settings')).toBe(true)
    expect(canAccess('teacher', '/academics')).toBe(false)
    expect(canAccess('admin', '/settings')).toBe(true)
  })
  it('shows families only announcements meant for them', () => {
    expect(visibleAnnouncements(data, 'parent', 's-ibrahim').map((a) => a.id)).not.toContain('an-3')
    expect(visibleAnnouncements(data, 'parent', 's-zara').map((a) => a.id)).toContain('an-3')
  })
  it('formats dates by setting', () => {
    expect(formatDate('2026-11-18', { dateFormat: 'DD/MM/YYYY', locale: 'en-GB' })).toBe('18/11/2026')
    expect(formatDate('2026-11-18', { dateFormat: 'MM/DD/YYYY', locale: 'en-US' })).toBe('11/18/2026')
  })
})
