import type { Role, SchoolData } from '@/types'
import { TODAY, addDays, startOfWeek } from '@/lib/dates'
import { formatDate, pct, plural } from '@/lib/format'
import {
  attendanceFor,
  average,
  awaitingReview,
  className,
  classesForTeacher,
  declining,
  enrolled,
  fullName,
  overdueWork,
  scoredResults,
  subjectAverages,
  subjectName,
  teacherName,
  workStatus,
  activeScale,
  gradeLabel,
} from './selectors'

export interface Answer {
  title: string
  summary: string
  bars?: { title: string; unit: string; data: { name: string; value: number }[] }
  table?: { columns: string[]; rows: string[][] }
  bullets?: { title: string; items: string[] }
  link?: { href: string; label: string }
}
export interface Scope {
  role: Role
  teacherId: string
}

export const PROMPTS = [
  'Which classes have the highest absenteeism?',
  "Summarise this week's attendance",
  'Which students have overdue assignments?',
  'Identify students whose academic performance has declined',
  'Summarise Grade 6 academic performance',
  'Prepare a parent meeting summary for Zara Khan',
  'Generate a weekly school report',
  'Suggest interventions for students falling behind',
]

const r1 = (v: number | null) => (v === null ? 0 : Math.round(v * 10) / 10)

/** Rule-based: matches keywords and reads the demo data. No model is called. */
export function answer(question: string, data: SchoolData, scope: Scope): Answer {
  const q = question.toLowerCase()
  const classes = scope.role === 'teacher' ? classesForTeacher(data, scope.teacherId) : data.classes
  const classIds = classes.map((c) => c.id)
  const students = enrolled(data).filter((s) => classIds.includes(s.classId))
  const ids = students.map((s) => s.id)
  const whose = scope.role === 'teacher' ? 'your classes' : 'the school'
  const weekStart = startOfWeek(TODAY)
  const fallers = declining(data).filter((d) => classIds.includes(d.student.classId))

  const mentioned =
    students.find((s) => q.includes(fullName(s).toLowerCase())) ??
    students.find((s) => new RegExp(`\\b${s.firstName.toLowerCase()}\\b`).test(q))

  if (/parent|meeting summary/.test(q)) {
    const s = mentioned ?? students.find((x) => x.id === 's-zara') ?? students[0]
    if (!s) return { title: 'No student found', summary: 'There are no students in your classes yet.' }
    const scored = scoredResults(data)
    const subjects = subjectAverages(data, scored, s.id).sort((a, b) => b.avg - a.avg)
    const att = attendanceFor(data, [s.id])
    const missing = data.assignments.filter((a) => a.classId === s.classId && workStatus(data, a.id, s.id) === 'Overdue')
    const scale = activeScale(data.settings)
    return {
      title: `Parent meeting summary: ${fullName(s)}`,
      summary: `${s.firstName} is in ${className(data, s.classId)}. Attendance this year is ${pct(att.rate, 1)} with ${plural(att.absent, 'absence')} and ${plural(att.late, 'late arrival')}.`,
      table: { columns: ['Subject', 'Average', 'Grade'], rows: subjects.map((x) => [x.name, pct(x.avg), gradeLabel(x.avg, scale)]) },
      bullets: {
        title: 'Talking points',
        items: [
          subjects[0] ? `Celebrate: ${subjects[0].name} is the strongest subject at ${pct(subjects[0].avg)}.` : 'No results recorded yet.',
          subjects.length > 1
            ? `Develop: ${subjects[subjects.length - 1]!.name} is the lowest at ${pct(subjects[subjects.length - 1]!.avg)}. Agree one specific practice habit.`
            : 'Agree one learning goal for next half term.',
          missing.length
            ? `Follow up: ${plural(missing.length, 'assignment')} overdue (${missing.map((a) => a.title).join(', ')}).`
            : 'Homework: nothing is overdue.',
        ],
      },
      link: { href: `/students/${s.id}`, label: `Open ${s.firstName}'s profile` },
    }
  }
  if (/intervention|falling behind|support/.test(q)) {
    const scored = scoredResults(data)
    const flagged = students
      .map((s) => ({
        s,
        att: attendanceFor(data, [s.id]).rate ?? 100,
        avg: average(scored.filter((r) => r.studentId === s.id).map((r) => r.pct)) ?? 100,
        late: data.assignments.filter((a) => a.classId === s.classId && workStatus(data, a.id, s.id) === 'Overdue').length,
        fell: fallers.find((f) => f.student.id === s.id),
      }))
      .filter((x) => x.fell || x.att < data.settings.attendance.alertBelow || x.avg < 60)
      .sort((a, b) => (a.fell?.change ?? 0) - (b.fell?.change ?? 0))
      .slice(0, 6)
    return {
      title: 'Suggested interventions',
      summary: flagged.length
        ? `${plural(flagged.length, 'student')} in ${whose} would benefit from a plan. Suggestions follow simple rules; a teacher should review each one.`
        : `No student in ${whose} currently meets the support thresholds.`,
      table: {
        columns: ['Student', 'Signal', 'Suggested next step'],
        rows: flagged.map((x) => [
          `${fullName(x.s)} (${className(data, x.s.classId)})`,
          [
            x.fell ? `Scores down ${Math.abs(x.fell.change).toFixed(0)} pts` : '',
            x.att < data.settings.attendance.alertBelow ? `Attendance ${x.att.toFixed(0)}%` : '',
            x.late ? `${x.late} overdue` : '',
          ]
            .filter(Boolean)
            .join('; ') || `Average ${x.avg.toFixed(0)}%`,
          x.att < data.settings.attendance.alertBelow
            ? 'Contact family about attendance and agree a catch-up plan'
            : x.late > 1
              ? 'Weekly homework club with a named mentor'
              : 'Small-group revision for two weeks, then reassess',
        ]),
      },
      link: { href: '/students', label: 'Open students' },
    }
  }
  if (/declin|dropp|fallen|performance has/.test(q)) {
    return {
      title: 'Students with declining results',
      summary: fallers.length
        ? `${plural(fallers.length, 'student')} in ${whose} fell by 8 points or more between the first unit test and the November check.`
        : `No student in ${whose} fell by 8 points or more.`,
      table: {
        columns: ['Student', 'Class', 'September', 'November', 'Change'],
        rows: fallers.map((f) => [
          fullName(f.student),
          className(data, f.student.classId),
          pct(f.from),
          pct(f.to),
          `${f.change.toFixed(0)} pts`,
        ]),
      },
      link: { href: '/assessments', label: 'Open results' },
    }
  }
  if (/overdue|missing|not submitted|homework/.test(q)) {
    const list = overdueWork(data, classIds)
    return {
      title: 'Overdue assignments',
      summary: `${plural(list.length, 'student')} in ${whose} ${list.length === 1 ? 'has' : 'have'} overdue work. ${plural(awaitingReview(data, scope.role === 'teacher' ? scope.teacherId : undefined).length, 'submission')} also ${scope.role === 'teacher' ? 'await your review' : 'await teacher review'}.`,
      table: {
        columns: ['Student', 'Class', 'Overdue', 'Assignments'],
        rows: list
          .slice(0, 10)
          .map((x) => [
            fullName(x.student),
            className(data, x.student.classId),
            String(x.items.length),
            x.items.map((a) => a.title).join(', '),
          ]),
      },
      link: { href: '/assignments', label: 'Open assignments' },
    }
  }
  if (/absent|absentee/.test(q)) {
    const per = classes
      .map((c) => ({
        c,
        a: attendanceFor(
          data,
          students.filter((s) => s.classId === c.id).map((s) => s.id),
        ),
      }))
      .map((x) => ({ ...x, rate: x.a.marked ? (x.a.absent / x.a.marked) * 100 : 0 }))
      .sort((a, b) => b.rate - a.rate)
    const top = per[0]
    return {
      title: 'Absenteeism by class',
      summary: top
        ? `${className(data, top.c.id)} has the highest absence rate at ${top.rate.toFixed(1)}% of register marks since 28 September.`
        : 'No attendance recorded yet.',
      bars: { title: 'Absence rate', unit: '%', data: per.map((x) => ({ name: className(data, x.c.id), value: r1(x.rate) })) },
      link: { href: '/attendance', label: 'Open attendance' },
    }
  }
  if (/weekly|school report|week.*report/.test(q)) {
    const att = attendanceFor(data, ids, weekStart)
    const due = data.assignments.filter((a) => classIds.includes(a.classId) && a.due >= weekStart && a.due <= addDays(weekStart, 6))
    const events = data.events.filter((e) => e.date >= TODAY && e.date <= addDays(TODAY, 10))
    return {
      title: `Weekly report, week of ${formatDate(weekStart, data.settings)}`,
      summary: `Attendance so far this week is ${pct(att.rate, 1)} with ${plural(att.absent, 'absence')}. ${plural(due.length, 'assignment')} fall due this week.`,
      bullets: {
        title: 'For the leadership meeting',
        items: [
          `${plural(fallers.length, 'student')} with declining results need review.`,
          `${plural(overdueWork(data, classIds).length, 'student')} with overdue work.`,
          `Coming up: ${events.map((e) => `${e.title} (${formatDate(e.date, data.settings)})`).join('; ') || 'no events in the next 10 days'}.`,
        ],
      },
      link: { href: '/reports', label: 'Open reports' },
    }
  }
  if (/attendance/.test(q)) {
    const att = attendanceFor(data, ids, weekStart)
    const days = Object.keys(data.attendance)
      .filter((d) => d >= weekStart && d <= TODAY)
      .sort()
    const absentToday = students.filter((s) => data.attendance[TODAY]?.[s.id] === 'absent')
    return {
      title: "This week's attendance",
      summary: `${pct(att.rate, 1)} attendance so far this week: ${att.present} present, ${att.late} late, ${att.absent} absent and ${att.excused} excused marks.`,
      bars: {
        title: 'Daily rate',
        unit: '%',
        data: days.map((d) => ({ name: formatDate(d, data.settings), value: r1(attendanceFor(data, ids, d, d).rate) })),
      },
      bullets: {
        title: 'Absent today',
        items: absentToday.length
          ? absentToday.map((s) => `${fullName(s)}, ${className(data, s.classId)}`)
          : ['No absences recorded today.'],
      },
      link: { href: '/attendance', label: 'Open attendance' },
    }
  }
  const year = q.match(/(?:year|grade)\s*(\d+)/)?.[1]
  if (year || /academic|performance|results|grades/.test(q)) {
    const yearId = year ? data.yearGroups.find((y) => y.name.endsWith(` ${year}`))?.id : undefined
    if (year && !classes.some((c) => c.yearGroupId === yearId))
      return { title: `Grade ${year}`, summary: `I have no class data for Grade ${year} in ${whose}.` }
    const chosen = classes.filter((c) => !yearId || c.yearGroupId === yearId).map((c) => c.id)
    const results = scoredResults(data).filter((r) => chosen.includes(r.classId))
    const bySubject = data.subjects
      .map((s) => ({ name: s.name, value: r1(average(results.filter((r) => r.subjectId === s.id).map((r) => r.pct))) }))
      .filter((x) => x.value)
    const best = [...bySubject].sort((a, b) => b.value - a.value)
    return {
      title: `${year ? `Grade ${year}` : 'Overall'} academic performance`,
      summary: `Average score is ${pct(average(results.map((r) => r.pct)), 1)} across ${results.length} results. ${best[0] ? `${best[0].name} leads at ${best[0].value}%; ${best[best.length - 1]!.name} is lowest at ${best[best.length - 1]!.value}%.` : ''}`,
      bars: { title: 'Average by subject', unit: '%', data: bySubject },
      link: { href: '/assessments', label: 'Open results' },
    }
  }
  const teacher = data.teachers.find((t) => q.includes(t.name.toLowerCase()))
  if (teacher)
    return {
      title: teacher.name,
      summary: `${teacher.title}. Teaches ${teacher.subjectIds.map((s) => subjectName(data, s)).join(', ')} to ${
        classesForTeacher(data, teacher.id)
          .map((c) => className(data, c.id))
          .join(', ') || 'no classes'
      }. ${teacherName(data, teacher.id)} is ${teacher.status.toLowerCase()}.`,
    }
  return {
    title: 'I can answer these',
    summary: 'This demo assistant follows set rules and understands a fixed range of questions about the sample data.',
    bullets: { title: 'Try one of', items: PROMPTS },
  }
}
