'use client'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import { TODAY, addDays } from '@/lib/dates'
import {
  activeScale,
  average,
  classesForTeacher,
  className,
  fullName,
  gradeLabel,
  scoredResults,
  studentsIn,
  subjectName,
} from '@/services/selectors'
import { distribution, parseMark } from '@/services/grading'
import { dayName, pct } from '@/lib/format'
import { Badge, Button, Card, Empty, PageHeader, Picker, Section, StatStrip, StatusBadge } from '@/components/ui/basics'
import { Tabs } from '@/components/ui/overlays'
import { DataTable } from '@/components/ui/data-table'
import { FormDialog } from '@/components/ui/form-dialog'
import { Chart } from '@/components/charts/charts'
import { ChildSwitcher, Rows, useData, useFmt, useSubjectStudent, useUpcomingExams } from '@/components/shared/common'

function useCourses() {
  const data = useData()
  const role = useStore((s) => s.role)
  const classes = role === 'teacher' ? classesForTeacher(data, DEMO.teacherId) : data.classes
  const subjectsFor = (classId: string) =>
    data.subjects.filter((s) => {
      const t = data.classes.find((c) => c.id === classId)?.teaching[s.id]
      return t && (role !== 'teacher' || t === DEMO.teacherId)
    })
  return { classes, subjectsFor }
}

function Sheet({ assessmentId, readOnly }: { assessmentId: string; readOnly: boolean }) {
  const data = useData()
  const { saveMarks, notify } = useStore.getState()
  const a = data.assessments.find((x) => x.id === assessmentId)!
  const students = studentsIn(data, a.classId)
  const saved = new Map(data.results.filter((r) => r.assessmentId === a.id).map((r) => [r.studentId, r]))
  const [marks, setMarks] = useState<Record<string, string>>({})
  const [comments, setComments] = useState<Record<string, string>>({})
  const scale = activeScale(data.settings)
  const value = (id: string) => marks[id] ?? String(saved.get(id)?.marks ?? '')
  const comment = (id: string) => comments[id] ?? saved.get(id)?.comment ?? ''
  const parsed = students.map((s) => parseMark(value(s.id), a.maxMarks))
  const invalid = parsed.some((p) => p === 'invalid')
  const scores = parsed.flatMap((p) => (typeof p === 'number' ? [(p / a.maxMarks) * 100] : []))
  const dirty = Object.keys(marks).length + Object.keys(comments).length > 0
  const avg = average(scores)
  const locked = readOnly || a.date > TODAY
  return (
    <div className="space-y-4">
      <StatStrip
        items={[
          { label: 'Class average', value: pct(avg, 1), note: gradeLabel(avg, scale) },
          { label: 'Results entered', value: `${scores.length}/${students.length}` },
          { label: 'Highest', value: pct(scores.length ? Math.max(...scores) : null) },
          { label: 'Lowest', value: pct(scores.length ? Math.min(...scores) : null) },
        ]}
      />
      <div className="grid items-start gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          {a.date > TODAY && (
            <p className="border-b border-line bg-warn-soft px-4 py-2 text-sm text-warn">
              This assessment hasn’t taken place yet, so marks can’t be entered.
            </p>
          )}
          <ul className="divide-y divide-line">
            {students.map((s, i) => (
              <li
                key={s.id}
                className="grid grid-cols-[1fr_auto_3rem] items-center gap-2 px-4 py-2 md:grid-cols-[minmax(8rem,1fr)_6rem_3rem_1.4fr]"
              >
                <span className="text-sm font-medium">{fullName(s)}</span>
                <input
                  inputMode="numeric"
                  className="field-input w-20 text-right tabular-nums"
                  aria-label={`Marks for ${fullName(s)} out of ${a.maxMarks}`}
                  aria-invalid={parsed[i] === 'invalid'}
                  disabled={locked}
                  value={value(s.id)}
                  onChange={(e) => setMarks({ ...marks, [s.id]: e.target.value })}
                />
                <Badge tone="brand" className="justify-center">
                  {typeof parsed[i] === 'number' ? gradeLabel(((parsed[i] as number) / a.maxMarks) * 100, scale) : '–'}
                </Badge>
                <input
                  className="field-input col-span-3 md:col-span-1"
                  aria-label={`Comment for ${fullName(s)}`}
                  placeholder={locked ? '' : 'Comment'}
                  disabled={locked}
                  value={comment(s.id)}
                  onChange={(e) => setComments({ ...comments, [s.id]: e.target.value })}
                />
              </li>
            ))}
          </ul>
          {!locked && (
            <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-line bg-surface px-4 py-3">
              <p className={invalid ? 'text-[13px] text-bad' : 'text-[13px] text-muted'}>
                {invalid
                  ? `Marks must be whole numbers from 0 to ${a.maxMarks}.`
                  : dirty
                    ? 'You have unsaved changes.'
                    : `Out of ${a.maxMarks} marks.`}
              </p>
              <Button
                variant="primary"
                disabled={!dirty || invalid}
                onClick={() => {
                  saveMarks(
                    a.id,
                    students.map((s, i) => ({ studentId: s.id, marks: parsed[i] as number | null, comment: comment(s.id).trim() })),
                  )
                  setMarks({})
                  setComments({})
                  notify('Results saved to the gradebook')
                }}
              >
                Save results
              </Button>
            </div>
          )}
        </Card>
        <Section title="Grade distribution" description={scale?.name}>
          <Chart title="Students" data={distribution(scores, scale)} />
        </Section>
      </div>
    </div>
  )
}

function Gradebook({ readOnly }: { readOnly: boolean }) {
  const data = useData()
  const { classes, subjectsFor } = useCourses()
  const [cls, setCls] = useState(classes.find((c) => c.id === 'c7a')?.id ?? classes[0]?.id ?? '')
  const subjects = subjectsFor(cls)
  const [sub, setSub] = useState(subjects[0]?.id ?? '')
  const subjectId = subjects.some((s) => s.id === sub) ? sub : (subjects[0]?.id ?? '')
  const list = data.assessments.filter((a) => a.classId === cls && a.subjectId === subjectId).sort((a, b) => a.date.localeCompare(b.date))
  const [picked, setPicked] = useState('')
  const current = list.find((a) => a.id === picked) ?? [...list].reverse().find((a) => a.date <= TODAY) ?? list[0]
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Picker label="Class" value={cls} onChange={setCls} options={classes.map((c) => ({ value: c.id, label: className(data, c.id) }))} />
        <Picker label="Subject" value={subjectId} onChange={setSub} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
        <Picker
          label="Assessment"
          value={current?.id ?? ''}
          onChange={setPicked}
          options={list.map((a) => ({ value: a.id, label: a.title }))}
        />
      </div>
      {current ? (
        <Sheet key={current.id} assessmentId={current.id} readOnly={readOnly} />
      ) : (
        <Card>
          <Empty title="No assessments for this course" hint="Schedule one from the Assessments tab." />
        </Card>
      )}
    </div>
  )
}

function FamilyExams() {
  const data = useData()
  const role = useStore((s) => s.role)
  const me = useSubjectStudent()
  const fmt = useFmt()
  const upcoming = useUpcomingExams([me.classId])
  const past = scoredResults(data)
    .filter((r) => r.studentId === me.id)
    .sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <PageHeader
        title={role === 'parent' ? 'Exams' : 'Upcoming exams'}
        description={`${me.firstName}’s schedule and recent results`}
        actions={role === 'parent' && <ChildSwitcher />}
      />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Section title="Coming up">
          <Rows
            empty="No exams scheduled."
            items={upcoming.map((e) => ({
              key: e.id,
              title: subjectName(data, e.subjectId),
              sub: `${e.title}, ${e.maxMarks} marks`,
              end: (
                <>
                  {dayName(e.date, data.settings.locale, 'short')} {fmt(e.date)}
                </>
              ),
            }))}
          />
        </Section>
        <Section title="Recent results">
          <Rows
            items={past.slice(0, 8).map((r) => ({
              key: r.assessmentId,
              title: subjectName(data, r.subjectId),
              sub: `${r.title}, ${fmt(r.date)}`,
              end: `${gradeLabel(r.pct, activeScale(data.settings))} (${pct(r.pct)})`,
            }))}
          />
        </Section>
      </div>
    </>
  )
}

export function Assessments() {
  const data = useData()
  const role = useStore((s) => s.role)
  const { addAssessment, notify } = useStore.getState()
  const fmt = useFmt()
  const { classes, subjectsFor } = useCourses()
  const [adding, setAdding] = useState(false)
  const [cls, setCls] = useState('all')
  if (role === 'student' || role === 'parent') return <FamilyExams />
  const readOnly = false
  const courses = classes.flatMap((c) =>
    subjectsFor(c.id).map((s) => ({ value: `${c.id}.${s.id}`, label: `${s.name}, ${className(data, c.id)}` })),
  )
  const mine = new Set(courses.map((c) => c.value))
  const visible = data.assessments.filter((a) => mine.has(`${a.classId}.${a.subjectId}`) && (cls === 'all' || a.classId === cls))
  const status = (id: string, date: string) =>
    date > TODAY ? 'Scheduled' : data.results.some((r) => r.assessmentId === id) ? 'Completed' : 'Pending'
  const table = (rows: typeof visible) => (
    <Card>
      <div className="p-3">
        <Picker
          label="Class"
          value={cls}
          onChange={setCls}
          options={[{ value: 'all', label: 'All classes' }, ...classes.map((c) => ({ value: c.id, label: className(data, c.id) }))]}
        />
      </div>
      <DataTable
        key={cls}
        rows={rows}
        rowKey={(a) => a.id}
        columns={[
          { header: 'Assessment', cell: (a) => <span className="font-medium">{a.title}</span> },
          { header: 'Subject', cell: (a) => subjectName(data, a.subjectId), sort: (a) => subjectName(data, a.subjectId) },
          { header: 'Class', cell: (a) => className(data, a.classId), sort: (a) => className(data, a.classId) },
          { header: 'Date', cell: (a) => fmt(a.date), sort: (a) => a.date },
          { header: 'Marks', cell: (a) => a.maxMarks, align: 'right' },
          { header: 'Status', cell: (a) => <StatusBadge status={status(a.id, a.date)} /> },
        ]}
      />
    </Card>
  )
  return (
    <>
      <PageHeader
        title={readOnly ? 'Assessment results' : 'Exams and grades'}
        description="Schedule, gradebook and class performance"
        actions={
          !readOnly && (
            <Button variant="primary" onClick={() => setAdding(true)}>
              <Plus size={16} /> Schedule assessment
            </Button>
          )
        }
      />
      <Tabs
        tabs={[
          { id: 'book', label: 'Gradebook', content: <Gradebook readOnly={readOnly} /> },
          {
            id: 'schedule',
            label: 'Exam schedule',
            content: table(visible.filter((a) => a.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date))),
          },
          { id: 'all', label: 'All assessments', content: table([...visible].sort((a, b) => b.date.localeCompare(a.date))) },
        ]}
      />
      <FormDialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Schedule assessment"
        submitLabel="Schedule"
        schema={z.object({
          title: z.string().trim().min(3, 'Enter a title'),
          course: z.string().min(1),
          kind: z.enum(['Unit test', 'Mid-term', 'Quiz', 'End of term']),
          date: z.string().min(1, 'Choose a date'),
          maxMarks: z.coerce.number().int().min(1, 'At least 1 mark').max(500, 'At most 500 marks'),
        })}
        defaults={{ title: '', course: courses[0]?.value, kind: 'Unit test', date: addDays(TODAY, 14), maxMarks: 50 }}
        fields={[
          { name: 'title', label: 'Title' },
          { name: 'course', label: 'Course', type: 'select', options: courses },
          {
            name: 'kind',
            label: 'Type',
            type: 'select',
            half: true,
            options: ['Unit test', 'Mid-term', 'Quiz', 'End of term'].map((v) => ({ value: v, label: v })),
          },
          { name: 'date', label: 'Date', type: 'date', half: true },
          { name: 'maxMarks', label: 'Maximum marks', type: 'number', half: true },
        ]}
        onSubmit={({ course, ...v }) => {
          const [classId, subjectId] = course.split('.') as [string, string]
          addAssessment({ ...v, classId, subjectId })
          notify('Assessment scheduled')
        }}
      />
    </>
  )
}
