'use client'
import { isManager } from '@/lib/permissions'
import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import {
  activeScale,
  attendanceFor,
  classesForTeacher,
  className,
  feeSummary,
  fullName,
  gradeLabel,
  invoiceStatus,
  invoiceTotal,
  scoredResults,
  studentAverage,
  subjectName,
  teacherName,
  workStatus,
} from '@/services/selectors'
import { courseProgress } from '@/services/learning'
import { money, pct } from '@/lib/format'
import { ReportCardButton } from '@/components/shared/report-card-button'
import { Avatar, Button, Empty, Facts, LinkButton, PageHeader, Progress, Section, StatStrip, StatusBadge } from '@/components/ui/basics'
import { Tabs } from '@/components/ui/overlays'
import { Rows, useData, useFmt } from '@/components/shared/common'
import { ProgressView } from '@/components/shared/progress-view'
import { AttendanceHistory } from '@/components/shared/attendance-history'
import { StudentForm } from './student-form'

export function StudentProfile({ id }: { id: string }) {
  const data = useData()
  const role = useStore((s) => s.role)
  const { addNote, notify } = useStore.getState()
  const fmt = useFmt()
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState('')
  const s = data.students.find((x) => x.id === id)
  const allowed = role !== 'teacher' || classesForTeacher(data, DEMO.teacherId).some((c) => c.id === s?.classId)
  if (!s || !allowed)
    return (
      <Empty
        title="Student not found"
        hint="This record doesn’t exist, or isn’t in one of your classes."
        action={<LinkButton href="/students">Back to students</LinkButton>}
      />
    )

  const cls = data.classes.find((c) => c.id === s.classId)
  const att = attendanceFor(data, [s.id])
  const avg = studentAverage(scoredResults(data), s.id)
  const work = data.assignments.filter((a) => a.classId === s.classId).sort((a, b) => b.due.localeCompare(a.due))
  const invoices = data.invoices.filter((i) => i.studentId === s.id)
  const fees = feeSummary(invoices)
  const showFees = isManager(role)
  const overdue = work.filter((a) => workStatus(data, a.id, s.id) === 'Overdue').length

  const overview = (
    <div className="grid gap-4 lg:grid-cols-2">
      <Section title="Details">
        <Facts
          items={[
            ['Student ID', s.admissionNo],
            ['Class', className(data, s.classId)],
            ['Date of birth', s.dob ? fmt(s.dob) : '–'],
            ['Enrolled', fmt(s.enrolledOn)],
            ['Email', s.email || '–'],
            ['Phone', s.phone || '–'],
            ['Address', s.address || '–'],
            ['Status', <StatusBadge key="s" status={s.status} />],
          ]}
        />
      </Section>
      <Section title="Notes and activity">
        {(isManager(role) || role === 'teacher') && (
          <form
            className="mb-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!note.trim()) return
              addNote(s.id, note.trim(), data.personas[role])
              setNote('')
              notify('Note added')
            }}
          >
            <input
              className="field-input"
              aria-label="New note"
              placeholder="Add a note"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button type="submit" disabled={!note.trim()}>
              Add note
            </Button>
          </form>
        )}
        <Rows
          items={[
            ...s.notes.map((n) => ({ date: n.date, key: n.id, title: n.text, sub: `Note by ${n.author}, ${fmt(n.date)}` })),
            ...data.submissions
              .filter((x) => x.studentId === s.id)
              .map((x) => ({
                date: x.submittedOn,
                key: x.id,
                title: `Handed in “${data.assignments.find((a) => a.id === x.assignmentId)?.title}”`,
                sub: fmt(x.submittedOn),
              })),
            { date: s.enrolledOn, key: 'enrolled', title: 'Enrolled at the school', sub: fmt(s.enrolledOn) },
          ]
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 8)}
        />
      </Section>
    </div>
  )
  const academic = (
    <Section title="Subjects this year" description={`Class teacher: ${teacherName(data, cls?.classTeacherId ?? '')}`}>
      <ul className="grid gap-3 md:grid-cols-2">
        {data.subjects
          .filter((sub) => cls?.teaching[sub.id])
          .map((sub) => {
            const p = courseProgress(data, s.id, s.classId, sub.id)
            return (
              <li key={sub.id} className="rounded-md border border-line p-3">
                <p className="text-sm font-semibold">{sub.name}</p>
                <p className="mb-2 text-[13px] text-muted">
                  {teacherName(data, cls!.teaching[sub.id]!)}, {p.done} of {p.total} lessons
                </p>
                <Progress value={p.percent} label={`${sub.name} lessons`} />
              </li>
            )
          })}
      </ul>
    </Section>
  )
  const assignments = (
    <Section title="Assignment history">
      <Rows
        items={work.map((a) => {
          const sub = data.submissions.find((x) => x.assignmentId === a.id && x.studentId === s.id)
          return {
            key: a.id,
            title: a.title,
            sub: `${subjectName(data, a.subjectId)}, due ${fmt(a.due)}${sub?.marks !== undefined ? `, ${sub.marks}/${a.maxMarks}` : ''}`,
            end: <StatusBadge status={workStatus(data, a.id, s.id)} />,
            href: `/assignments/${a.id}`,
          }
        })}
      />
    </Section>
  )
  const feeTab = (
    <Section
      title="Fee status"
      description={`${money(fees.collected, data.settings)} paid of ${money(fees.billed, data.settings)}`}
      action={
        <LinkButton href="/fees" size="sm">
          Open fees
        </LinkButton>
      }
    >
      <Rows
        empty="No invoices."
        items={invoices.map((i) => ({
          key: i.id,
          title: `${i.number}, ${i.category}`,
          sub: `Due ${fmt(i.due)}`,
          end: (
            <span className="flex items-center gap-2">
              {money(invoiceTotal(i), data.settings)} <StatusBadge status={invoiceStatus(i)} />
            </span>
          ),
        }))}
      />
    </Section>
  )
  const guardians = (
    <Section title="Guardians">
      {s.guardians.map((g) => (
        <div key={g.email} className="py-2">
          <Facts
            items={[
              ['Name', g.name],
              ['Relationship', g.relation],
              ['Phone', g.phone],
              ['Email', g.email],
            ]}
          />
        </div>
      ))}
    </Section>
  )

  return (
    <>
      <PageHeader
        title={fullName(s)}
        description={`${className(data, s.classId)}, ${s.admissionNo}`}
        actions={
          <>
            <Avatar name={fullName(s)} size={38} />
            <ReportCardButton studentId={s.id} />
            {isManager(role) && (
              <Button onClick={() => setEditing(true)}>
                <Pencil size={15} /> Edit student
              </Button>
            )}
          </>
        }
      />
      <div className="space-y-4">
        <StatStrip
          items={[
            { label: 'Attendance', value: pct(att.rate, 1) },
            { label: 'Average grade', value: gradeLabel(avg, activeScale(data.settings)), note: pct(avg) },
            { label: 'Overdue work', value: overdue },
            showFees
              ? { label: 'Fees outstanding', value: money(fees.pending + fees.overdue, data.settings) }
              : { label: 'Absences', value: att.absent },
          ]}
        />
        <Tabs
          tabs={[
            { id: 'overview', label: 'Overview', content: overview },
            { id: 'academic', label: 'Academic', content: academic },
            { id: 'attendance', label: 'Attendance', content: <AttendanceHistory studentId={s.id} /> },
            { id: 'assignments', label: 'Assignments', content: assignments },
            { id: 'exams', label: 'Exams and grades', content: <ProgressView studentId={s.id} /> },
            ...(showFees ? [{ id: 'fees', label: 'Fees', content: feeTab }] : []),
            { id: 'guardians', label: 'Guardian information', content: guardians },
          ]}
        />
      </div>
      <StudentForm student={s} open={editing} onClose={() => setEditing(false)} />
    </>
  )
}
