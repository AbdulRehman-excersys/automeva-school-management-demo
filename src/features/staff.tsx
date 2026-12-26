'use client'
import { isManager } from '@/lib/permissions'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { useStore, uid } from '@/store'
import { TODAY, addDays, startOfWeek } from '@/lib/dates'
import { classesForTeacher, className, subjectName } from '@/services/selectors'
import { buildTimetable, weeklyLoad } from '@/services/timetable'
import { dayName } from '@/lib/format'
import type { Teacher } from '@/types'
import { Avatar, Button, Card, Empty, Facts, LinkButton, PageHeader, Picker, Section, StatStrip, StatusBadge } from '@/components/ui/basics'
import { DataTable } from '@/components/ui/data-table'
import { FormDialog } from '@/components/ui/form-dialog'
import { Rows, useData, useFmt } from '@/components/shared/common'
import { WeekGrid } from '@/components/shared/week-grid'

const schema = z.object({
  name: z.string().trim().min(3, 'Enter the full name'),
  title: z.string().trim().min(2, 'Enter a job title'),
  department: z.string().trim().min(2, 'Enter a department'),
  email: z.email('Enter a valid email address'),
  phone: z.string().trim(),
  status: z.enum(['Active', 'On leave']),
  subjectIds: z.array(z.string()).min(1, 'Choose at least one subject'),
})

function TeacherForm({ teacher, open, onClose }: { teacher?: Teacher; open: boolean; onClose: () => void }) {
  const data = useData()
  const { upsert, notify } = useStore.getState()
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={teacher ? `Edit ${teacher.name}` : 'Add teacher'}
      submitLabel={teacher ? 'Save changes' : 'Add teacher'}
      schema={schema}
      defaults={{ name: '', title: 'Teacher', department: '', email: '', phone: '', status: 'Active', subjectIds: [], ...teacher }}
      fields={[
        { name: 'name', label: 'Full name', half: true },
        { name: 'title', label: 'Job title', half: true },
        { name: 'department', label: 'Department', half: true },
        {
          name: 'status',
          label: 'Employment status',
          type: 'select',
          half: true,
          options: ['Active', 'On leave'].map((v) => ({ value: v, label: v })),
        },
        { name: 'email', label: 'Email', type: 'email', half: true },
        { name: 'phone', label: 'Phone', half: true },
        {
          name: 'subjectIds',
          label: 'Subjects taught',
          type: 'checks',
          options: data.subjects.map((s) => ({ value: s.id, label: s.name })),
        },
      ]}
      onSubmit={(v) => {
        upsert('teachers', { ...v, id: teacher?.id ?? uid('t'), joinedOn: teacher?.joinedOn ?? TODAY })
        notify(teacher ? 'Teacher record saved' : `${v.name} added`)
      }}
    />
  )
}

export function StaffList() {
  const data = useData()
  const role = useStore((s) => s.role)
  const router = useRouter()
  const [q, setQ] = useState('')
  const [dept, setDept] = useState('all')
  const [adding, setAdding] = useState(false)
  const slots = buildTimetable(data)
  const departments = [...new Set(data.teachers.map((t) => t.department))].sort()
  const rows = data.teachers.filter(
    (t) => (dept === 'all' || t.department === dept) && `${t.name} ${t.title}`.toLowerCase().includes(q.trim().toLowerCase()),
  )
  return (
    <>
      <PageHeader
        title={role === 'principal' ? 'Teachers and classes' : 'Staff'}
        description="Directory, assignments and weekly workload"
        actions={
          isManager(role) && (
            <Button variant="primary" onClick={() => setAdding(true)}>
              <Plus size={16} /> Add teacher
            </Button>
          )
        }
      />
      <Card>
        <div className="flex flex-wrap gap-3 p-3">
          <input
            className="field-input max-w-xs"
            aria-label="Search staff"
            placeholder="Search name or title"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Picker
            label="Department"
            value={dept}
            onChange={setDept}
            options={[{ value: 'all', label: 'All' }, ...departments.map((d) => ({ value: d, label: d }))]}
          />
        </div>
        <DataTable
          rows={rows}
          rowKey={(t) => t.id}
          onRow={(t) => router.push(`/staff/${t.id}`)}
          columns={[
            {
              header: 'Name',
              sort: (t) => t.name,
              cell: (t) => (
                <Link href={`/staff/${t.id}`} className="flex items-center gap-2.5 font-medium hover:underline">
                  <Avatar name={t.name} size={30} />
                  {t.name}
                </Link>
              ),
            },
            { header: 'Department', cell: (t) => t.department, sort: (t) => t.department },
            { header: 'Subjects', cell: (t) => t.subjectIds.map((s) => subjectName(data, s)).join(', ') },
            {
              header: 'Classes',
              cell: (t) =>
                classesForTeacher(data, t.id)
                  .map((c) => className(data, c.id))
                  .join(', ') || '–',
            },
            { header: 'Periods a week', cell: (t) => weeklyLoad(slots, t.id), sort: (t) => weeklyLoad(slots, t.id), align: 'right' },
            { header: 'Status', cell: (t) => <StatusBadge status={t.status} /> },
          ]}
        />
      </Card>
      <TeacherForm open={adding} onClose={() => setAdding(false)} />
    </>
  )
}

export function StaffProfile({ id }: { id: string }) {
  const data = useData()
  const role = useStore((s) => s.role)
  const { upsert, notify } = useStore.getState()
  const fmt = useFmt()
  const [editing, setEditing] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const t = data.teachers.find((x) => x.id === id)
  if (!t) return <Empty title="Teacher not found" action={<LinkButton href="/staff">Back to staff</LinkButton>} />
  const all = buildTimetable(data)
  const slots = all.filter((s) => s.teacherId === t.id)
  const classes = classesForTeacher(data, t.id)
  const week = startOfWeek(TODAY)
  const options = data.classes.flatMap((c) =>
    t.subjectIds
      .filter((s) => c.teaching[s] !== t.id)
      .map((s) => ({ value: `${c.id}.${s}`, label: `${className(data, c.id)}, ${subjectName(data, s)}` })),
  )
  return (
    <>
      <PageHeader
        title={t.name}
        description={`${t.title}, ${t.department}`}
        actions={
          isManager(role) && (
            <>
              <Button onClick={() => setEditing(true)}>
                <Pencil size={15} /> Edit
              </Button>
              <Button variant="primary" onClick={() => setAssigning(true)} disabled={!options.length || t.status !== 'Active'}>
                Assign a class
              </Button>
            </>
          )
        }
      />
      <div className="space-y-4">
        <StatStrip
          items={[
            { label: 'Classes', value: classes.length },
            { label: 'Periods a week', value: slots.length },
            {
              label: 'Free periods a week',
              value: Math.max(0, data.settings.workingDays.length * data.settings.periods.length - slots.length),
            },
            { label: 'Subjects', value: t.subjectIds.length },
          ]}
        />
        <div className="grid gap-4 lg:grid-cols-3">
          <Section title="Contact and employment">
            <Facts
              items={[
                ['Email', t.email],
                ['Phone', t.phone || '–'],
                ['Joined', fmt(t.joinedOn)],
                ['Status', <StatusBadge key="s" status={t.status} />],
                ['Subjects', t.subjectIds.map((s) => subjectName(data, s)).join(', ')],
              ]}
            />
          </Section>
          <Section title="Assigned classes">
            <Rows
              empty="No classes assigned."
              items={classes.map((c) => ({
                key: c.id,
                title: className(data, c.id),
                sub: Object.entries(c.teaching)
                  .filter(([, v]) => v === t.id)
                  .map(([k]) => subjectName(data, k))
                  .join(', '),
                end: c.classTeacherId === t.id ? 'Class teacher' : undefined,
              }))}
            />
          </Section>
          <Section title="Availability" description="Free periods by day">
            <Rows
              items={data.settings.workingDays.map((d) => {
                const free = data.settings.periods.filter((p) => !slots.some((s) => s.day === d && s.period.id === p.id))
                return {
                  key: String(d),
                  title: dayName(addDays(week, (d + 6) % 7), data.settings.locale),
                  sub: t.status !== 'Active' ? 'On leave' : free.map((p) => p.start).join(', ') || 'Fully timetabled',
                  end: t.status === 'Active' ? `${free.length} free` : undefined,
                }
              })}
            />
          </Section>
        </div>
        <Section title="Weekly timetable">
          <WeekGrid slots={slots} show="class" />
        </Section>
      </div>
      <TeacherForm teacher={t} open={editing} onClose={() => setEditing(false)} />
      <FormDialog
        open={assigning}
        onClose={() => setAssigning(false)}
        title="Assign a class"
        description="This replaces the current teacher for that subject and updates the timetable."
        submitLabel="Assign"
        schema={z.object({ course: z.string().min(1, 'Choose a class') })}
        defaults={{ course: options[0]?.value }}
        fields={[{ name: 'course', label: 'Class and subject', type: 'select', options }]}
        onSubmit={({ course }) => {
          const [classId, subjectId] = course.split('.') as [string, string]
          const c = data.classes.find((x) => x.id === classId)!
          upsert('classes', { ...c, teaching: { ...c.teaching, [subjectId]: t.id } })
          notify(`${t.name} now teaches ${subjectName(data, subjectId)} to ${className(data, classId)}`)
        }}
      />
    </>
  )
}
