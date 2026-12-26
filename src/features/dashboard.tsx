'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Hero } from '@/components/shared/hero'
import { rewards } from '@/services/rewards'
import { Sparkles, Award, Check, Flame } from 'lucide-react'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import { TODAY, startOfWeek } from '@/lib/dates'
import { dayName, money, pct, plural, shortDate } from '@/lib/format'
import {
  activeScale,
  attendanceDates,
  attendanceFor,
  average,
  awaitingReview,
  classesForTeacher,
  className,
  declining,
  enrolled,
  feeSummary,
  fullName,
  gradeLabel,
  invoiceTotal,
  scoredResults,
  studentAverage,
  studentsIn,
  subjectName,
  teacherName,
  workStatus,
} from '@/services/selectors'
import { buildTimetable, weeklyLoad } from '@/services/timetable'
import { visibleAnnouncements } from '@/services/audience'
import { Badge, LinkButton, Progress, Section, StatStrip, StatusBadge } from '@/components/ui/basics'
import { Chart } from '@/components/charts/charts'
import { DayRibbon } from '@/components/shared/day-ribbon'
import { ChildSwitcher, Rows, useData, useFmt, useSubjectStudent, useUpcomingExams } from '@/components/shared/common'
import { courseProgress, courseLessons } from '@/services/learning'

function useAttendanceTrend() {
  const data = useData()
  const ids = enrolled(data).map((s) => s.id)
  return attendanceDates(data)
    .slice(-20)
    .map((d) => ({ name: shortDate(d, data.settings.locale), value: Math.round((attendanceFor(data, ids, d, d).rate ?? 0) * 10) / 10 }))
}

function Announcements() {
  const data = useData()
  const role = useStore((s) => s.role)
  const childId = useStore((s) => s.childId)
  const fmt = useFmt()
  return (
    <Section
      title="Announcements"
      action={
        <LinkButton href="/announcements" size="sm" variant="ghost">
          View all
        </LinkButton>
      }
    >
      <Rows
        items={visibleAnnouncements(data, role, childId)
          .slice(0, 3)
          .map((a) => ({
            key: a.id,
            title: a.title,
            sub: `${a.author}, ${fmt(a.date)}`,
            href: '/announcements',
            end: a.priority === 'Important' ? <StatusBadge status="Important" /> : undefined,
          }))}
      />
    </Section>
  )
}

function Insights() {
  const data = useData()
  const fallers = declining(data)
  const week = attendanceFor(
    data,
    enrolled(data).map((s) => s.id),
    startOfWeek(TODAY),
  )
  const byClass = data.classes
    .map((c) => ({
      c,
      rate:
        attendanceFor(
          data,
          studentsIn(data, c.id).map((s) => s.id),
        ).rate ?? 100,
    }))
    .sort((a, b) => a.rate - b.rate)[0]
  const items = [
    {
      q: 'Which classes have the highest absenteeism?',
      text: byClass
        ? `${className(data, byClass.c.id)} has the lowest attendance this year at ${pct(byClass.rate, 1)}.`
        : 'No attendance yet.',
    },
    {
      q: 'Identify students whose academic performance has declined',
      text: `${plural(fallers.length, 'student')} fell 8 points or more between September and November.`,
    },
    { q: "Summarise this week's attendance", text: `Attendance this week is ${pct(week.rate, 1)}.` },
  ]
  return (
    <Section
      title="Insights"
      description="Demo AI: rule-based, from sample data"
      action={<Sparkles size={17} className="text-marigold" aria-hidden />}
    >
      <Rows
        items={items.map((i) => ({
          key: i.q,
          title: i.text,
          sub: 'Ask the assistant for detail',
          href: `/assistant?q=${encodeURIComponent(i.q)}`,
        }))}
      />
    </Section>
  )
}

function AdminDashboard() {
  const data = useData()
  const router = useRouter()
  const fmt = useFmt()
  const students = enrolled(data)
  const att = attendanceFor(
    data,
    students.map((s) => s.id),
  )
  const today = data.attendance[TODAY] ?? {}
  const absent = students.filter((s) => today[s.id] === 'absent').length
  const unmarked = students.filter((s) => !today[s.id]).length
  const exams = useUpcomingExams()
  const fees = feeSummary(data.invoices)
  const slots = buildTimetable(data)
  const scored = scoredResults(data)
  const fallers = declining(data)
  const trendData = useAttendanceTrend()
  const classAttendance = data.classes.map((c) => ({
    name: className(data, c.id),
    value:
      Math.round(
        (attendanceFor(
          data,
          studentsIn(data, c.id).map((s) => s.id),
        ).rate ?? 0) * 10,
      ) / 10,
  }))
  return (
    <>
      <Hero
        title="School overview"
        sub={`${data.settings.schoolName}, ${dayName(TODAY, data.settings.locale)} ${fmt(TODAY)}`}
        actions={
          <>
            <LinkButton href="/academics">Add class</LinkButton>
            <LinkButton href="/reports">Run a report</LinkButton>
            <LinkButton href="/announcements" variant="primary">
              New announcement
            </LinkButton>
          </>
        }
      />
      <div className="space-y-4">
        <StatStrip
          items={[
            {
              label: 'New admission enquiries',
              value: data.enquiries.filter((e) => e.stage === 'New').length,
              note: 'From website and WhatsApp',
              href: '/admissions',
            },
            {
              label: 'Students in AI pilot',
              value: data.tutor.pilot.length,
              note: `${Object.keys(data.tutor.consent).length} parents have agreed`,
              href: '/tutor',
            },
            {
              label: 'Admission follow-ups due',
              value: data.enquiries.filter((e) => e.followUpOn && e.followUpOn <= TODAY).length,
              note: 'Day 1, 3 and 7',
              href: '/admissions',
            },
          ]}
        />
        <StatStrip
          items={[
            { label: 'Students on roll', value: students.length, note: `${data.yearGroups.length} year groups`, href: '/students' },
            {
              label: 'Active teachers',
              value: data.teachers.filter((t) => t.status === 'Active').length,
              note: `${data.teachers.length} on staff`,
              href: '/staff',
            },
            { label: 'Classes and sections', value: data.classes.length, href: '/academics' },
            {
              label: 'Attendance this year',
              value: pct(att.rate, 1),
              note: `Alert level ${data.settings.attendance.alertBelow}%`,
              href: '/attendance',
            },
            {
              label: 'Absent today',
              value: absent,
              note: unmarked ? `${unmarked} not yet marked` : 'All registers complete',
              href: '/attendance',
            },
            {
              label: 'Open assignments',
              value: data.assignments.filter((a) => a.due >= TODAY).length,
              note: `${awaitingReview(data).length} submissions to review`,
              href: '/assignments',
            },
            {
              label: 'Upcoming exams',
              value: exams.length,
              note: exams[0] ? `Next on ${fmt(exams[0].date)}` : 'None scheduled',
              href: '/assessments',
            },
            {
              label: 'Fees collected',
              value: pct(fees.rate),
              note: `${money(fees.overdue, data.settings)} overdue`,
              href: '/fees',
              progress: fees.rate,
            },
          ]}
        />
        <DayRibbon />
        <div className="grid gap-4 lg:grid-cols-3">
          <Section title="Attendance trend" description="Daily rate, last 20 school days" className="lg:col-span-2">
            <Chart kind="area" title="Attendance rate" unit="%" domain={[80, 100]} data={trendData} />
          </Section>
          <Insights />
          <Section title="Enrollment by year group">
            <Chart
              title="Students"
              data={data.yearGroups.map((y) => ({
                name: y.name,
                value: students.filter((s) => data.classes.find((c) => c.id === s.classId)?.yearGroupId === y.id).length,
              }))}
              onSelect={() => router.push('/students')}
            />
          </Section>
          <Section title="Academic performance" description="Average by subject">
            <Chart
              kind="rows"
              title="Average score"
              unit="%"
              domain={[0, 100]}
              data={data.subjects.map((s) => ({
                name: s.name,
                value: Math.round(average(scored.filter((r) => r.subjectId === s.id).map((r) => r.pct)) ?? 0),
              }))}
              onSelect={() => router.push('/assessments')}
            />
          </Section>
          <Section title="Attendance by class" description="Select a bar to open registers">
            <Chart
              kind="rows"
              title="Attendance rate"
              unit="%"
              domain={[0, 100]}
              data={classAttendance}
              onSelect={(name) => router.push(`/attendance?class=${data.classes.find((c) => className(data, c.id) === name)?.id ?? ''}`)}
            />
          </Section>
          <Section title="Academic alerts" action={<Badge tone="bad">{fallers.length}</Badge>}>
            <Rows
              empty="No alerts."
              items={fallers.slice(0, 4).map((f) => ({
                key: f.student.id,
                title: fullName(f.student),
                sub: `${className(data, f.student.classId)}, scores down ${Math.abs(f.change).toFixed(0)} points`,
                href: `/students/${f.student.id}`,
              }))}
            />
          </Section>
          <Section
            title="Upcoming events"
            action={
              <LinkButton href="/timetable" size="sm" variant="ghost">
                Calendar
              </LinkButton>
            }
          >
            <Rows
              items={data.events
                .filter((e) => e.date >= TODAY)
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(0, 4)
                .map((e) => ({ key: e.id, title: e.title, sub: `${fmt(e.date)}, ${e.time}`, href: '/timetable' }))}
            />
          </Section>
          <Announcements />
          <Section title="Teacher workload" description="Timetabled periods a week" className="lg:col-span-2">
            <Chart
              title="Periods"
              height={200}
              data={data.teachers.map((t) => ({ name: t.name.split(' ')[1] ?? t.name, value: weeklyLoad(slots, t.id) }))}
              onSelect={(n) => router.push(`/staff/${data.teachers.find((t) => t.name.endsWith(n))?.id ?? ''}`)}
            />
          </Section>
          <Section title="Recent activity">
            <Rows items={data.activity.slice(0, 5).map((a) => ({ key: a.id, title: a.text, sub: fmt(a.date), href: a.href }))} />
          </Section>
        </div>
      </div>
    </>
  )
}
function PrincipalDashboard() {
  const data = useData()
  const students = enrolled(data)
  const scored = scoredResults(data)
  const att = attendanceFor(
    data,
    students.map((s) => s.id),
  )
  const fallers = declining(data)
  const trendData = useAttendanceTrend()
  const due = data.assignments
    .filter((a) => a.due < TODAY)
    .flatMap((a) => studentsIn(data, a.classId).map((s) => workStatus(data, a.id, s.id)))
  return (
    <>
      <Hero
        title="School performance"
        sub="Attendance, attainment and the classes that need attention"
        actions={
          <>
            <LinkButton href="/academics">Add class</LinkButton>
            <LinkButton href="/reports" variant="primary">
              Open reports
            </LinkButton>
          </>
        }
      />
      <div className="space-y-4">
        <StatStrip
          items={[
            { label: 'Attendance this year', value: pct(att.rate, 1), note: `${att.absent} absences`, href: '/attendance' },
            { label: 'Average assessment score', value: pct(average(scored.map((r) => r.pct)), 1), href: '/assessments' },
            { label: 'Declining students', value: fallers.length, note: 'Down 8+ points', href: '/students' },
            {
              label: 'Past work handed in',
              value: pct(due.length ? (due.filter((s) => s !== 'Overdue').length / due.length) * 100 : null),
              href: '/reports',
            },
          ]}
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="Attendance trend">
            <Chart kind="area" title="Attendance rate" unit="%" domain={[80, 100]} data={trendData} />
          </Section>
          <Section title="Attainment by subject">
            <Chart
              kind="rows"
              title="Average score"
              unit="%"
              domain={[0, 100]}
              data={data.subjects.map((s) => ({
                name: s.name,
                value: Math.round(average(scored.filter((r) => r.subjectId === s.id).map((r) => r.pct)) ?? 0),
              }))}
            />
          </Section>
          <Section title="Class overview" className="lg:col-span-2" flush>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-line bg-canvas text-left text-xs text-muted">
                    <th className="px-4 py-2">Class</th>
                    <th className="px-2 py-2 max-sm:hidden">Class teacher</th>
                    <th className="px-2 py-2 text-right">Students</th>
                    <th className="px-2 py-2 text-right">Attendance</th>
                    <th className="px-4 py-2 text-right">Average</th>
                  </tr>
                </thead>
                <tbody>
                  {data.classes.map((c) => {
                    const ids = studentsIn(data, c.id).map((s) => s.id)
                    return (
                      <tr key={c.id} className="border-b border-line last:border-0">
                        <td className="px-4 py-2 font-medium">{className(data, c.id)}</td>
                        <td className="px-2 py-2 max-sm:hidden">{teacherName(data, c.classTeacherId)}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{ids.length}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{pct(attendanceFor(data, ids).rate, 1)}</td>
                        <td className="px-4 py-2 text-right tabular-nums">
                          {pct(average(scored.filter((r) => r.classId === c.id).map((r) => r.pct)))}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Section>
          <Insights />
          <Announcements />
        </div>
      </div>
    </>
  )
}

function TeacherDashboard() {
  const data = useData()
  const fmt = useFmt()
  const classes = classesForTeacher(data, DEMO.teacherId)
  const students = classes.flatMap((c) => studentsIn(data, c.id))
  const review = awaitingReview(data, DEMO.teacherId)
  const open = classes.filter((c) => studentsIn(data, c.id).some((s) => !data.attendance[TODAY]?.[s.id]))
  const attention = declining(data).filter((f) => classes.some((c) => c.id === f.student.classId))
  return (
    <>
      <Hero
        title={`Good morning, ${data.personas.teacher.split(' ')[0]}`}
        sub={`${dayName(TODAY, data.settings.locale)} ${fmt(TODAY)}`}
        actions={
          <>
            <LinkButton href="/assignments?new=1">Set homework</LinkButton>
            <LinkButton href={`/attendance?class=${open[0]?.id ?? classes[0]?.id ?? ''}`} variant="primary">
              Take register
            </LinkButton>
          </>
        }
      />
      <div className="space-y-4">
        <DayRibbon teacherId={DEMO.teacherId} />
        <StatStrip
          items={[
            { label: 'My classes', value: classes.length, href: '/learning' },
            { label: 'My students', value: students.length, href: '/students' },
            { label: 'Submissions to review', value: review.length, href: '/assignments' },
            { label: 'Registers to take', value: open.length, href: '/attendance' },
          ]}
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="Assigned classes">
            <Rows
              items={classes.map((c) => ({
                key: c.id,
                title: className(data, c.id),
                sub: `${studentsIn(data, c.id).length} students, ${c.room}`,
                href: `/attendance?class=${c.id}`,
                end: <StatusBadge status={open.includes(c) ? 'Pending' : 'Completed'} />,
              }))}
            />
          </Section>
          <Section
            title="Waiting for your review"
            action={
              <LinkButton href="/assignments" size="sm" variant="ghost">
                All assignments
              </LinkButton>
            }
          >
            <Rows
              empty="Nothing to review."
              items={review.slice(0, 5).map((s) => {
                const a = data.assignments.find((x) => x.id === s.assignmentId)!
                const st = data.students.find((x) => x.id === s.studentId)!
                return { key: s.id, title: fullName(st), sub: `${a.title}, ${className(data, a.classId)}`, href: `/assignments/${a.id}` }
              })}
            />
          </Section>
          <Section title="Students to watch" description="Falling results in your classes">
            <Rows
              empty="No concerns right now."
              items={attention.map((f) => ({
                key: f.student.id,
                title: fullName(f.student),
                sub: className(data, f.student.classId),
                href: `/students/${f.student.id}`,
                end: `${f.change.toFixed(0)} pts`,
              }))}
            />
          </Section>
          <Announcements />
        </div>
      </div>
    </>
  )
}

function StudentDashboard() {
  const data = useData()
  const me = useSubjectStudent()
  const fmt = useFmt()
  const mine = data.assignments.filter((a) => a.classId === me.classId)
  const todo = mine
    .filter((a) => ['Upcoming', 'Overdue'].includes(workStatus(data, a.id, me.id)))
    .sort((a, b) => a.due.localeCompare(b.due))
  const exams = useUpcomingExams([me.classId])
  const avg = studentAverage(scoredResults(data), me.id)
  const courses = data.subjects.map((s) => ({ s, p: courseProgress(data, me.id, me.classId, s.id) })).filter((c) => c.p.total)
  const game = rewards(data, me.id)
  const path = courseLessons(data, me.classId, 'math')
  const finished = new Set(data.completed[me.id] ?? [])
  const nextUp = path.findIndex((l) => !finished.has(l.id))
  const done = courses.reduce((t, c) => t + c.p.done, 0)
  const total = courses.reduce((t, c) => t + c.p.total, 0)
  return (
    <>
      <Hero
        title={`Hello, ${me.firstName}`}
        sub={`${className(data, me.classId)}, ${dayName(TODAY, data.settings.locale)} ${fmt(TODAY)}`}
        actions={
          <LinkButton href={`/learning/${me.classId}.math`} variant="primary">
            Continue Mathematics
          </LinkButton>
        }
      >
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="min-w-52 flex-1 sm:max-w-xs">
            <p className="flex justify-between text-sm">
              <span className="font-semibold">Level {game.level}</span>
              <span className="text-white/85">{game.xp.toLocaleString('en-US')} points</span>
            </p>
            <div
              role="progressbar"
              aria-label="Progress to next level"
              aria-valuenow={Math.round(game.toNext)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-1.5 h-3 overflow-hidden rounded-full bg-white/20"
            >
              <div className="h-full rounded-full bg-marigold" style={{ width: `${game.toNext}%` }} />
            </div>
          </div>
          <p className="flex items-center gap-2 text-sm">
            <Flame size={22} className="text-marigold" aria-hidden />
            <span>
              <span className="font-display text-2xl font-semibold">{game.streak}</span> school days in a row
            </span>
          </p>
        </div>
      </Hero>
      <div className="space-y-4">
        <DayRibbon classId={me.classId} />
        <StatStrip
          items={[
            { label: 'Work to do', value: todo.length, href: '/assignments' },
            { label: 'Overdue', value: todo.filter((a) => a.due < TODAY).length, href: '/assignments' },
            { label: 'Lessons completed', value: `${done}/${total}`, progress: total ? (done / total) * 100 : 0, href: '/learning' },
            { label: 'Average grade', value: gradeLabel(avg, activeScale(data.settings)), note: pct(avg), href: '/progress' },
          ]}
        />
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <Section title="Your Mathematics path" description="Ticks are done. Gold is your next lesson.">
            <ol className="flex overflow-x-auto pt-1 pb-2">
              {path.map((l, i) => {
                const done = finished.has(l.id)
                const now = i === nextUp
                return (
                  <li key={l.id} className="relative flex min-w-28 flex-1 flex-col items-center text-center">
                    {i > 0 && <span aria-hidden className={cn('absolute top-5 right-1/2 h-1 w-full', done ? 'bg-brand' : 'bg-line')} />}
                    <Link
                      href={`/learning/${me.classId}.math`}
                      aria-label={`${l.title}: ${done ? 'done' : now ? 'up next' : 'later'}`}
                      className={cn(
                        'relative z-10 flex size-11 items-center justify-center rounded-full border-4 font-display font-semibold',
                        done
                          ? 'border-brand bg-brand text-white'
                          : now
                            ? 'border-marigold bg-marigold-soft text-ink'
                            : 'border-line bg-surface text-muted',
                      )}
                    >
                      {done ? <Check size={18} aria-hidden /> : i + 1}
                    </Link>
                    <span className={cn('mt-2 px-1 text-xs', now ? 'font-semibold' : 'text-muted')}>{l.title}</span>
                  </li>
                )
              })}
            </ol>
          </Section>
          <Section title="Badges" description={`${game.badges.filter((b) => b.earned).length} of ${game.badges.length} earned`}>
            <ul className="grid grid-cols-5 gap-2">
              {game.badges.map((b) => (
                <li key={b.name} className="flex flex-col items-center gap-1 text-center" title={b.how}>
                  <span
                    className={cn(
                      'flex size-11 items-center justify-center rounded-md',
                      b.earned ? 'bg-marigold text-night' : 'border border-dashed border-line text-muted',
                    )}
                  >
                    <Award size={20} aria-hidden />
                  </span>
                  <span className="text-[11px] leading-tight">
                    {b.name}
                    <span className="sr-only">{b.earned ? ', earned' : `, not yet. ${b.how}`}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Section
            title="Homework deadlines"
            action={
              <LinkButton href="/assignments" size="sm" variant="ghost">
                All work
              </LinkButton>
            }
          >
            <Rows
              empty="You’re all caught up."
              items={todo.map((a) => ({
                key: a.id,
                title: a.title,
                sub: `${subjectName(data, a.subjectId)}, due ${fmt(a.due)}`,
                href: `/assignments/${a.id}`,
                end: <StatusBadge status={workStatus(data, a.id, me.id)} />,
              }))}
            />
          </Section>
          <Section title="My courses">
            <ul className="space-y-2.5">
              {courses.map(({ s, p }) => (
                <li key={s.id}>
                  <LinkButton
                    href={`/learning/${me.classId}.${s.id}`}
                    variant="ghost"
                    className="h-auto w-full flex-col items-stretch gap-1.5 py-1.5"
                  >
                    <span className="flex justify-between text-sm">
                      <span>{s.name}</span>
                      <span className="text-muted">
                        {p.done} of {p.total} lessons
                      </span>
                    </span>
                    <Progress value={p.percent} label={`${s.name} progress`} />
                  </LinkButton>
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Upcoming exams">
            <Rows
              items={exams
                .slice(0, 4)
                .map((e) => ({ key: e.id, title: subjectName(data, e.subjectId), sub: e.title, end: fmt(e.date), href: '/assessments' }))}
            />
          </Section>
          <Announcements />
        </div>
      </div>
    </>
  )
}

function ParentDashboard() {
  const data = useData()
  const child = useSubjectStudent()
  const fmt = useFmt()
  const att = attendanceFor(data, [child.id])
  const scored = scoredResults(data).filter((r) => r.studentId === child.id)
  const avg = studentAverage(scored, child.id)
  const work = data.assignments.filter((a) => a.classId === child.classId).sort((a, b) => b.due.localeCompare(a.due))
  const outstanding = work.filter((a) => ['Upcoming', 'Overdue'].includes(workStatus(data, a.id, child.id)))
  const unpaid = data.invoices.filter((i) => i.studentId === child.id && !i.paidOn)
  const exams = useUpcomingExams([child.classId])
  const teacher = data.classes.find((c) => c.id === child.classId)?.classTeacherId ?? ''
  const feedback = [...scored].filter((r) => r.comment).slice(-3)
  const marked = data.submissions.filter((s) => s.studentId === child.id && s.feedback)
  return (
    <>
      <Hero
        title={`How ${child.firstName} is doing`}
        sub={`${className(data, child.classId)}, class teacher ${teacherName(data, teacher)}`}
        actions={<ChildSwitcher />}
      />
      <div className="space-y-4">
        <StatStrip
          items={[
            { label: 'Attendance', value: pct(att.rate, 1), note: `${plural(att.absent, 'absence')} this year`, href: '/progress' },
            { label: 'Average grade', value: gradeLabel(avg, activeScale(data.settings)), note: pct(avg), href: '/progress' },
            {
              label: 'Homework outstanding',
              value: outstanding.length,
              note: `${outstanding.filter((a) => a.due < TODAY).length} overdue`,
              href: '/assignments',
            },
            {
              label: 'Fees to pay',
              value: money(
                unpaid.reduce((t, i) => t + invoiceTotal(i), 0),
                data.settings,
              ),
              note: plural(unpaid.length, 'invoice'),
              href: '/fees',
            },
          ]}
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="Homework and assignments">
            <Rows
              items={work.slice(0, 6).map((a) => ({
                key: a.id,
                title: a.title,
                sub: `${subjectName(data, a.subjectId)}, due ${fmt(a.due)}`,
                href: `/assignments/${a.id}`,
                end: <StatusBadge status={workStatus(data, a.id, child.id)} />,
              }))}
            />
          </Section>
          <Section title="Teacher feedback">
            <Rows
              empty="No written feedback yet."
              items={[
                ...feedback.map((r) => ({ key: r.assessmentId, title: r.comment, sub: `${subjectName(data, r.subjectId)}, ${r.title}` })),
                ...marked.map((s) => ({ key: s.id, title: s.feedback, sub: data.assignments.find((a) => a.id === s.assignmentId)?.title })),
              ]}
            />
          </Section>
          <Section title="Upcoming exams">
            <Rows
              items={exams
                .slice(0, 4)
                .map((e) => ({ key: e.id, title: subjectName(data, e.subjectId), sub: e.title, end: fmt(e.date), href: '/assessments' }))}
            />
          </Section>
          <Announcements />
        </div>
      </div>
    </>
  )
}

export function Dashboard() {
  const role = useStore((s) => s.role)
  if (role === 'admin') return <AdminDashboard />
  if (role === 'principal') return <PrincipalDashboard />
  if (role === 'teacher') return <TeacherDashboard />
  if (role === 'student') return <StudentDashboard />
  return <ParentDashboard />
}
