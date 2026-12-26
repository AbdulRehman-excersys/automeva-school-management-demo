'use client'
import { isManager } from '@/lib/permissions'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import { TODAY } from '@/lib/dates'
import { classesForTeacher, className, fullName, studentsIn, subjectName, teacherName, workStatus } from '@/services/selectors'
import { assignmentStates, type Filter, FILTERS } from '@/services/assignments'
import type { Assignment, SchoolData } from '@/types'
import { Button, Card, Empty, Facts, LinkButton, PageHeader, Picker, Section, StatStrip, StatusBadge, Badge } from '@/components/ui/basics'
import { DataTable } from '@/components/ui/data-table'
import { Drawer } from '@/components/ui/overlays'
import { ChildSwitcher, useData, useFmt, useSubjectStudent } from '@/components/shared/common'
import { AssignmentForm } from './assignment-form'
import { cn } from '@/lib/utils'

const counts = (data: SchoolData, a: Assignment) => {
  const subs = data.submissions.filter((s) => s.assignmentId === a.id)
  return { total: studentsIn(data, a.classId).length, handed: subs.length, toMark: subs.filter((s) => s.marks === undefined).length }
}

export function Assignments() {
  const data = useData()
  const role = useStore((s) => s.role)
  const me = useSubjectStudent()
  const router = useRouter()
  const fmt = useFmt()
  const family = role === 'student' || role === 'parent'
  const [filter, setFilter] = useState<Filter>('All')
  const [cls, setCls] = useState('all')
  const [q, setQ] = useState('')
  const [creating, setCreating] = useState(() => new URLSearchParams(window.location.search).has('new'))
  const base = data.assignments.filter((a) => (family ? a.classId === me.classId : role !== 'teacher' || a.teacherId === DEMO.teacherId))
  const matches = (a: Assignment, f: Filter) => f === 'All' || assignmentStates(data, a, family ? me.id : undefined).includes(f)
  const rows = base
    .filter(
      (a) =>
        matches(a, filter) &&
        (cls === 'all' || a.classId === cls) &&
        `${a.title} ${subjectName(data, a.subjectId)}`.toLowerCase().includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => b.due.localeCompare(a.due))
  const classes = role === 'teacher' ? classesForTeacher(data, DEMO.teacherId) : data.classes
  return (
    <>
      <PageHeader
        title={role === 'parent' ? 'Homework' : 'Assignments'}
        description={family ? `${me.firstName}’s work, deadlines and feedback` : 'Set work, review submissions and give feedback'}
        actions={
          <>
            {role === 'parent' && <ChildSwitcher />}
            {(role === 'teacher' || isManager(role)) && (
              <Button variant="primary" onClick={() => setCreating(true)}>
                <Plus size={16} /> Create assignment
              </Button>
            )}
          </>
        }
      />
      <Card>
        <div className="flex flex-wrap items-center gap-3 p-3">
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1">
            {FILTERS.map((f) => (
              <button
                key={f}
                aria-pressed={f === filter}
                onClick={() => setFilter(f)}
                className={cn(
                  'rounded-md border px-2.5 py-1.5 text-[13px] transition-colors',
                  f === filter ? 'border-brand bg-brand text-white' : 'border-line hover:bg-sunken',
                )}
              >
                {f} <span>{base.filter((a) => matches(a, f)).length}</span>
              </button>
            ))}
          </div>
          <input
            className="field-input max-w-56"
            aria-label="Search assignments"
            placeholder="Search title or subject"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {!family && (
            <Picker
              label="Class"
              value={cls}
              onChange={setCls}
              options={[{ value: 'all', label: 'All classes' }, ...classes.map((c) => ({ value: c.id, label: className(data, c.id) }))]}
            />
          )}
        </div>
        <DataTable
          key={`${filter}${cls}${q}`}
          rows={rows}
          rowKey={(a) => a.id}
          onRow={(a) => router.push(`/assignments/${a.id}`)}
          columns={[
            {
              header: 'Assignment',
              cell: (a) => (
                <Link className="font-medium hover:underline" href={`/assignments/${a.id}`}>
                  {a.title}
                </Link>
              ),
              sort: (a) => a.title,
            },
            { header: 'Subject', cell: (a) => subjectName(data, a.subjectId), sort: (a) => subjectName(data, a.subjectId) },
            { header: 'Class', cell: (a) => className(data, a.classId), sort: (a) => className(data, a.classId) },
            { header: 'Teacher', cell: (a) => teacherName(data, a.teacherId) },
            { header: 'Due', cell: (a) => fmt(a.due), sort: (a) => a.due },
            { header: 'Status', cell: (a) => (a.due < TODAY ? <Badge>Closed</Badge> : <Badge tone="brand">Open</Badge>) },
            family
              ? { header: 'Submission', cell: (a) => <StatusBadge status={workStatus(data, a.id, me.id)} /> }
              : {
                  header: 'Submissions',
                  cell: (a) => {
                    const c = counts(data, a)
                    return `${c.handed}/${c.total}`
                  },
                  align: 'right' as const,
                },
            family
              ? {
                  header: 'Grade',
                  cell: (a) => {
                    const s = data.submissions.find((x) => x.assignmentId === a.id && x.studentId === me.id)
                    return s?.marks === undefined ? '–' : `${s.marks}/${a.maxMarks}`
                  },
                  align: 'right' as const,
                }
              : {
                  header: 'Grading',
                  cell: (a) => {
                    const c = counts(data, a)
                    return c.toMark ? <Badge tone="warn">{c.toMark} to mark</Badge> : c.handed ? <Badge tone="good">All marked</Badge> : '–'
                  },
                },
          ]}
        />
      </Card>
      <AssignmentForm open={creating} onClose={() => setCreating(false)} />
    </>
  )
}

export function AssignmentDetail({ id }: { id: string }) {
  const data = useData()
  const role = useStore((s) => s.role)
  const me = useSubjectStudent()
  const { submitWork, gradeSubmission, notify } = useStore.getState()
  const fmt = useFmt()
  const [editing, setEditing] = useState(false)
  const [reviewing, setReviewing] = useState<string | null>(null)
  const a = data.assignments.find((x) => x.id === id)
  const family = role === 'student' || role === 'parent'
  if (!a || (role === 'teacher' && a.teacherId !== DEMO.teacherId) || (family && a.classId !== me.classId)) {
    return <Empty title="Assignment not available" action={<LinkButton href="/assignments">Back to assignments</LinkButton>} />
  }
  const students = studentsIn(data, a.classId)
  const c = counts(data, a)
  const mine = data.submissions.find((s) => s.assignmentId === a.id && s.studentId === me.id)
  const review = data.submissions.find((s) => s.id === reviewing)
  const reviewStudent = data.students.find((s) => s.id === review?.studentId)
  const brief = (
    <Section title="The task">
      <p className="text-[15px]">{a.description}</p>
      <p className="mt-2 rounded-md bg-sunken p-3 text-sm">
        <span className="font-semibold">Instructions. </span>
        {a.instructions}
      </p>
      <div className="mt-4">
        <Facts
          items={[
            ['Course', `${subjectName(data, a.subjectId)}, ${className(data, a.classId)}`],
            ['Teacher', teacherName(data, a.teacherId)],
            ['Set on', fmt(a.setOn)],
            ['Due', fmt(a.due)],
            ['Type', a.type],
            ['Marks available', a.maxMarks],
          ]}
        />
      </div>
    </Section>
  )
  return (
    <>
      <PageHeader
        title={a.title}
        description={`${subjectName(data, a.subjectId)}, ${className(data, a.classId)}, due ${fmt(a.due)}`}
        actions={
          <>
            {family && <StatusBadge status={workStatus(data, a.id, me.id)} />}
            {(role === 'teacher' || isManager(role)) && (
              <Button onClick={() => setEditing(true)}>
                <Pencil size={15} /> Edit assignment
              </Button>
            )}
          </>
        }
      />
      {family ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {brief}
          <Section title={role === 'parent' ? `${me.firstName}’s submission` : 'Your submission'}>
            {mine ? (
              <div className="animate-enter space-y-3">
                <p className="text-[13px] text-muted">Submitted {fmt(mine.submittedOn)}</p>
                <p className="rounded-md border border-line p-3 text-sm whitespace-pre-wrap">{mine.text}</p>
                {mine.marks !== undefined ? (
                  <div className="rounded-md bg-brand-soft p-3">
                    <p className="font-display text-2xl">
                      {mine.marks} out of {a.maxMarks}
                    </p>
                    <p className="text-sm">{mine.feedback}</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted">Waiting for the teacher’s feedback.</p>
                )}
              </div>
            ) : role === 'student' ? (
              <SubmitBox
                overdue={a.due < TODAY}
                onSubmit={(text) => {
                  submitWork(a.id, me.id, text)
                  notify('Your work was submitted')
                }}
              />
            ) : (
              <p className="text-sm text-muted">Not submitted yet.</p>
            )}
          </Section>
        </div>
      ) : (
        <div className="space-y-4">
          <StatStrip
            items={[
              { label: 'Handed in', value: `${c.handed}/${c.total}` },
              { label: 'To mark', value: c.toMark },
              { label: 'Marked', value: c.handed - c.toMark },
            ]}
          />
          <Section title="Submissions" flush>
            <DataTable
              rows={students}
              rowKey={(s) => s.id}
              columns={[
                { header: 'Student', cell: (s) => <span className="font-medium">{fullName(s)}</span>, sort: (s) => s.lastName },
                { header: 'Status', cell: (s) => <StatusBadge status={workStatus(data, a.id, s.id)} /> },
                {
                  header: 'Mark',
                  align: 'right',
                  cell: (s) => {
                    const x = data.submissions.find((u) => u.assignmentId === a.id && u.studentId === s.id)
                    return x?.marks === undefined ? '–' : `${x.marks}/${a.maxMarks}`
                  },
                },
                {
                  header: '',
                  align: 'right',
                  cell: (s) => {
                    const x = data.submissions.find((u) => u.assignmentId === a.id && u.studentId === s.id)
                    return x ? (
                      <Button size="sm" variant={x.marks === undefined ? 'primary' : 'secondary'} onClick={() => setReviewing(x.id)}>
                        {x.marks === undefined ? 'Review' : 'Edit mark'}
                      </Button>
                    ) : null
                  },
                },
              ]}
            />
          </Section>
          {brief}
        </div>
      )}
      <Drawer open={!!review} onClose={() => setReviewing(null)} title={reviewStudent ? fullName(reviewStudent) : ''} description={a.title}>
        {review && <p className="rounded-md border border-line p-3 text-sm whitespace-pre-wrap">{review.text}</p>}
        <p className="mt-1.5 text-xs text-muted">Submitted {review && fmt(review.submittedOn)}</p>
        <div className="h-4" />
        {review && (
          <GradeForm
            key={review.id}
            max={a.maxMarks}
            marks={review.marks}
            feedback={review.feedback}
            onSave={(m, f) => {
              gradeSubmission(review.id, m, f)
              setReviewing(null)
              notify('Mark and feedback saved')
            }}
          />
        )}
      </Drawer>
      <AssignmentForm open={editing} onClose={() => setEditing(false)} assignment={a} />
    </>
  )
}

function SubmitBox({ onSubmit, overdue }: { onSubmit: (text: string) => void; overdue: boolean }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim().length < 10) return setError('Write at least 10 characters before submitting.')
        onSubmit(text.trim())
      }}
    >
      {overdue && <p className="mb-2 text-sm text-bad">The due date has passed. You can still hand this in.</p>}
      <label htmlFor="answer" className="mb-1 block text-[13px] font-medium">
        Your answer
      </label>
      <textarea
        id="answer"
        rows={7}
        className="field-input"
        value={text}
        aria-invalid={!!error}
        onChange={(e) => {
          setText(e.target.value)
          setError('')
        }}
      />
      {error && (
        <p role="alert" className="mt-1 text-xs text-bad">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" className="mt-3">
        Submit answer
      </Button>
    </form>
  )
}

function GradeForm({
  max,
  marks,
  feedback,
  onSave,
}: {
  max: number
  marks?: number
  feedback?: string
  onSave: (m: number, f: string) => void
}) {
  const [m, setM] = useState(marks === undefined ? '' : String(marks))
  const [f, setF] = useState(feedback ?? '')
  const [error, setError] = useState('')
  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        const parsed = z.coerce
          .number()
          .int()
          .min(0)
          .max(max)
          .safeParse(m.trim() === '' ? NaN : m)
        if (!parsed.success) return setError(`Enter a whole number from 0 to ${max}.`)
        onSave(parsed.data, f.trim())
      }}
    >
      <label className="block text-[13px] font-medium">
        Marks out of {max}
        <input
          type="number"
          inputMode="numeric"
          className="field-input mt-1"
          value={m}
          aria-invalid={!!error}
          onChange={(e) => {
            setM(e.target.value)
            setError('')
          }}
        />
      </label>
      {error && (
        <p role="alert" className="text-xs text-bad">
          {error}
        </p>
      )}
      <label className="block text-[13px] font-medium">
        Feedback
        <textarea rows={4} className="field-input mt-1" value={f} onChange={(e) => setF(e.target.value)} />
      </label>
      <Button type="submit" variant="primary">
        Save mark and feedback
      </Button>
    </form>
  )
}
