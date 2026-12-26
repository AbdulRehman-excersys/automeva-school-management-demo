'use client'
import Link from 'next/link'
import { Check, Clock, FileCheck2, X } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import { TODAY, weekday } from '@/lib/dates'
import { dayName, pct, shortDate } from '@/lib/format'
import {
  attendanceDates,
  attendanceFor,
  classesForTeacher,
  className,
  enrolled,
  fullName,
  studentsIn,
  summarise,
} from '@/services/selectors'
import type { AttendanceStatus } from '@/types'
import { Avatar, Button, Card, Empty, PageHeader, Picker, Section, StatStrip, StatusBadge } from '@/components/ui/basics'
import { Tabs } from '@/components/ui/overlays'
import { DataTable } from '@/components/ui/data-table'
import { Chart } from '@/components/charts/charts'
import { Rows, useData, useFmt } from '@/components/shared/common'
import { cn } from '@/lib/utils'

const OPTIONS: { id: AttendanceStatus; label: string; icon: typeof Check; on: string }[] = [
  { id: 'present', label: 'Present', icon: Check, on: 'bg-good text-white' },
  { id: 'absent', label: 'Absent', icon: X, on: 'bg-bad text-white' },
  { id: 'late', label: 'Late', icon: Clock, on: 'bg-warn text-white' },
  { id: 'excused', label: 'Excused', icon: FileCheck2, on: 'bg-muted text-white' },
]

function Register({ classId, date, readOnly }: { classId: string; date: string; readOnly?: boolean }) {
  const data = useData()
  const { saveAttendance, notify } = useStore.getState()
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({})
  const students = studentsIn(data, classId)
  const saved = data.attendance[date] ?? {}
  const current: Record<string, AttendanceStatus | undefined> = { ...saved, ...draft }
  const sum = summarise(
    students.flatMap((s) => (current[s.id] ? [current[s.id]!] : [])),
    data.settings.attendance,
  )
  const unmarked = students.filter((s) => !current[s.id]).length
  const dirty = Object.entries(draft).some(([id, v]) => saved[id] !== v)
  if (!students.length)
    return (
      <Card>
        <Empty title="No students in this class" hint="Add or move students under Students or Academic structure." />
      </Card>
    )
  return (
    <div className="space-y-3">
      <StatStrip
        items={[
          { label: 'Present', value: sum.present },
          { label: 'Absent', value: sum.absent },
          { label: 'Late', value: sum.late },
          { label: unmarked ? 'Not yet marked' : 'Attendance rate', value: unmarked || pct(sum.rate), note: `${sum.excused} excused` },
        ]}
      />
      <Card>
        <ul className="divide-y divide-line">
          {students.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
              <Link href={`/students/${s.id}`} className="flex items-center gap-2.5 text-sm font-medium hover:underline">
                <Avatar name={fullName(s)} size={28} />
                {fullName(s)}
              </Link>
              {readOnly ? (
                current[s.id] ? (
                  <StatusBadge status={current[s.id]!} />
                ) : (
                  <span className="text-[13px] text-muted">Not marked</span>
                )
              ) : (
                <div role="radiogroup" aria-label={`Attendance for ${fullName(s)}`} className="grid w-full grid-cols-4 gap-1 sm:w-auto">
                  {OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      role="radio"
                      aria-checked={current[s.id] === o.id}
                      onClick={() => setDraft({ ...draft, [s.id]: o.id })}
                      className={cn(
                        'flex h-8 items-center justify-center gap-1 rounded-sm border px-2 text-[13px] transition-all duration-150 active:scale-95 max-[480px]:h-11 max-[480px]:flex-col max-[480px]:gap-0 max-[480px]:text-[11px]',
                        current[s.id] === o.id ? `${o.on} border-transparent` : 'border-line hover:bg-sunken',
                      )}
                    >
                      <o.icon size={13} aria-hidden /> <span>{o.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
        {!readOnly && (
          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-line bg-surface px-4 py-3">
            <p className="text-[13px] text-muted">
              {dirty ? 'You have unsaved changes.' : unmarked ? 'Register not yet complete.' : 'Register saved.'}
            </p>
            <div className="flex gap-2">
              <Button
                onClick={() =>
                  setDraft({
                    ...draft,
                    ...Object.fromEntries(students.filter((s) => !current[s.id]).map((s) => [s.id, 'present' as const])),
                  })
                }
                disabled={!unmarked}
              >
                Mark rest present
              </Button>
              <Button
                variant="primary"
                disabled={!dirty}
                onClick={() => {
                  saveAttendance(date, draft, className(data, classId))
                  setDraft({})
                  notify(unmarked ? `Saved. ${unmarked} still to mark.` : `Attendance saved for ${className(data, classId)}`)
                }}
              >
                Save attendance
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

export function Attendance() {
  const data = useData()
  const role = useStore((s) => s.role)
  const fmt = useFmt()
  const classes = role === 'teacher' ? classesForTeacher(data, DEMO.teacherId) : data.classes
  const [classId, setClassId] = useState(() => {
    const asked = new URLSearchParams(window.location.search).get('class')
    return (
      classes.find((c) => c.id === asked)?.id ??
      classes.find((c) => studentsIn(data, c.id).some((s) => !data.attendance[TODAY]?.[s.id]))?.id ??
      classes[0]?.id ??
      ''
    )
  })
  const [date, setDate] = useState(TODAY)
  const schoolDay = data.settings.workingDays.includes(weekday(date))
  const students = studentsIn(data, classId)
  const ids = students.map((s) => s.id)
  const rows = students.map((s) => ({ s, a: attendanceFor(data, [s.id]) }))
  const scope = enrolled(data).filter((s) => classes.some((c) => c.id === s.classId))
  const alerts = scope
    .map((s) => ({ s, a: attendanceFor(data, [s.id]) }))
    .filter((x) => x.a.rate !== null && x.a.rate < data.settings.attendance.alertBelow)
    .sort((a, b) => a.a.rate! - b.a.rate!)
  return (
    <>
      <PageHeader
        title={role === 'principal' ? 'Attendance trends' : 'Attendance'}
        description="Daily registers, history and absence alerts"
        actions={
          <>
            <Picker
              label="Class"
              value={classId}
              onChange={setClassId}
              options={classes.map((c) => ({ value: c.id, label: className(data, c.id) }))}
            />
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted">Date</span>
              <input
                type="date"
                className="field-input"
                value={date}
                max={TODAY}
                onChange={(e) => e.target.value && e.target.value <= TODAY && setDate(e.target.value)}
              />
            </label>
          </>
        }
      />
      <Tabs
        tabs={[
          {
            id: 'register',
            label: 'Daily register',
            content: schoolDay ? (
              <Register key={`${classId}${date}`} classId={classId} date={date} />
            ) : (
              <Card>
                <Empty
                  title={`${dayName(date, data.settings.locale)} isn’t a school day`}
                  hint="Choose a working day, or change working days in School settings."
                />
              </Card>
            ),
          },
          {
            id: 'history',
            label: 'History',
            content: (
              <div className="space-y-4">
                <Section title={`Daily attendance, ${className(data, classId)}`} description="Last 20 recorded days">
                  <Chart
                    kind="area"
                    title="Attendance rate"
                    unit="%"
                    domain={[50, 100]}
                    data={attendanceDates(data)
                      .slice(-20)
                      .map((d) => ({
                        name: shortDate(d, data.settings.locale),
                        value: Math.round(attendanceFor(data, ids, d, d).rate ?? 0),
                      }))}
                  />
                </Section>
                <Section title="By student" description={`Recorded up to ${fmt(TODAY)}`} flush>
                  <DataTable
                    rows={rows}
                    rowKey={(r) => r.s.id}
                    columns={[
                      {
                        header: 'Student',
                        cell: (r) => (
                          <Link className="font-medium hover:underline" href={`/students/${r.s.id}`}>
                            {fullName(r.s)}
                          </Link>
                        ),
                        sort: (r) => r.s.lastName,
                      },
                      { header: 'Attendance', cell: (r) => pct(r.a.rate, 1), sort: (r) => r.a.rate ?? 0, align: 'right' },
                      { header: 'Absent', cell: (r) => r.a.absent, sort: (r) => r.a.absent, align: 'right' },
                      { header: 'Late', cell: (r) => r.a.late, sort: (r) => r.a.late, align: 'right' },
                      { header: 'Excused', cell: (r) => r.a.excused, align: 'right' },
                    ]}
                  />
                </Section>
              </div>
            ),
          },
          {
            id: 'alerts',
            label: `Absence alerts (${alerts.length})`,
            content: (
              <Section
                title={`Below ${data.settings.attendance.alertBelow}% attendance`}
                description="The threshold is set in School settings"
              >
                <Rows
                  empty="No student is below the threshold."
                  items={alerts.map((x) => ({
                    key: x.s.id,
                    title: fullName(x.s),
                    sub: `${className(data, x.s.classId)}, ${x.a.absent} absences`,
                    href: `/students/${x.s.id}`,
                    end: <span className="font-semibold text-bad">{pct(x.a.rate, 1)}</span>,
                  }))}
                />
              </Section>
            ),
          },
        ]}
      />
    </>
  )
}
