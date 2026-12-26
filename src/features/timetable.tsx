'use client'
import { isManager } from '@/lib/permissions'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { useStore, uid } from '@/store'
import { DEMO } from '@/data/seed'
import { TODAY, weekday } from '@/lib/dates'
import { dayName } from '@/lib/format'
import { buildTimetable, type Slot } from '@/services/timetable'
import { classesForTeacher, className, subjectName, teacherName } from '@/services/selectors'
import { Badge, Button, Card, Facts, PageHeader, Picker, Section } from '@/components/ui/basics'
import { Drawer, Tabs } from '@/components/ui/overlays'
import { FormDialog } from '@/components/ui/form-dialog'
import { Rows, useData, useFmt, useSubjectStudent, ChildSwitcher } from '@/components/shared/common'
import { WeekGrid } from '@/components/shared/week-grid'

type Kind = 'Exam' | 'Deadline' | 'School event' | 'Parent meeting' | 'Holiday'
interface Entry {
  id: string
  kind: Kind
  title: string
  date: string
  details: [string, string][]
}

export function Timetable() {
  const data = useData()
  const role = useStore((s) => s.role)
  const { upsert, notify } = useStore.getState()
  const me = useSubjectStudent()
  const fmt = useFmt()
  const staffView = isManager(role)
  const [who, setWho] = useState(
    role === 'teacher' ? `t:${DEMO.teacherId}` : `c:${data.classes.find((c) => c.id === 'c7a')?.id ?? data.classes[0]?.id}`,
  )
  const [view, setView] = useState<'week' | 'day'>(role === 'teacher' || role === 'student' ? 'day' : 'week')
  const [day, setDay] = useState(weekday(TODAY))
  const [slot, setSlot] = useState<Slot | null>(null)
  const [entry, setEntry] = useState<Entry | null>(null)
  const [filter, setFilter] = useState('all')
  const [adding, setAdding] = useState(false)

  const target = role === 'student' || role === 'parent' ? `c:${me.classId}` : who
  const [type, id] = target.split(':') as ['c' | 't', string]
  const slots = buildTimetable(data).filter((s) => (type === 'c' ? s.classId === id : s.teacherId === id))
  const mine = classesForTeacher(data, DEMO.teacherId)
  const options = [
    ...(role === 'teacher' ? [{ value: `t:${DEMO.teacherId}`, label: 'My timetable' }] : []),
    ...(role === 'teacher' ? mine : data.classes).map((c) => ({ value: `c:${c.id}`, label: `Class ${className(data, c.id)}` })),
    ...(staffView ? data.teachers.map((t) => ({ value: `t:${t.id}`, label: t.name })) : []),
  ]
  const classScope =
    role === 'student' || role === 'parent' ? [me.classId] : type === 'c' ? [id] : classesForTeacher(data, id).map((c) => c.id)

  const entries: Entry[] = [
    ...data.assessments
      .filter((a) => a.date >= TODAY && classScope.includes(a.classId))
      .map((a) => ({
        id: a.id,
        kind: 'Exam' as const,
        date: a.date,
        title: `${subjectName(data, a.subjectId)} exam, ${className(data, a.classId)}`,
        details: [
          ['Assessment', a.title],
          ['Marks', String(a.maxMarks)],
        ] as [string, string][],
      })),
    ...data.assignments
      .filter((a) => a.due >= TODAY && classScope.includes(a.classId))
      .map((a) => ({
        id: a.id,
        kind: 'Deadline' as const,
        date: a.due,
        title: `${a.title} due, ${className(data, a.classId)}`,
        details: [
          ['Subject', subjectName(data, a.subjectId)],
          ['Set by', teacherName(data, a.teacherId)],
        ] as [string, string][],
      })),
    ...data.events
      .filter((e) => e.date >= TODAY)
      .map((e) => ({
        id: e.id,
        kind: e.type,
        date: e.date,
        title: e.title,
        details: [
          ['Time', e.time],
          ['Location', e.location],
          ['About', e.description],
        ] as [string, string][],
      })),
  ]
    .filter((e) => filter === 'all' || e.kind === filter)
    .sort((a, b) => a.date.localeCompare(b.date))

  const lessons = (
    <Card className="p-3">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="View" className="inline-flex rounded-md border border-line p-0.5">
          {(['day', 'week'] as const).map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`rounded-sm px-3 py-1 text-sm capitalize ${view === v ? 'bg-brand text-white' : ''}`}
            >
              {v}
            </button>
          ))}
        </div>
        {view === 'day' && (
          <Picker
            label="Day"
            value={String(day)}
            onChange={(v) => setDay(Number(v))}
            options={data.settings.workingDays.map((d) => ({
              value: String(d),
              label: dayName(`2026-11-${String(15 + d).padStart(2, '0')}`, data.settings.locale),
            }))}
          />
        )}
      </div>
      <WeekGrid
        slots={slots}
        show={type === 't' ? 'class' : 'teacher'}
        days={view === 'day' ? [data.settings.workingDays.includes(day) ? day : data.settings.workingDays[0]!] : undefined}
        onSelect={setSlot}
      />
    </Card>
  )
  const calendar = (
    <Section
      title="Coming up"
      action={
        <Picker
          label="Show"
          value={filter}
          onChange={setFilter}
          options={['all', 'Exam', 'Deadline', 'School event', 'Parent meeting', 'Holiday'].map((v) => ({
            value: v,
            label: v === 'all' ? 'Everything' : v,
          }))}
        />
      }
    >
      <Rows
        empty="Nothing of this type is coming up."
        items={entries.map((e) => ({
          key: e.id,
          title: (
            <button className="text-left hover:underline" onClick={() => setEntry(e)}>
              {e.title}
            </button>
          ),
          sub: `${dayName(e.date, data.settings.locale)}, ${fmt(e.date)}`,
          end: <Badge tone={e.kind === 'Exam' ? 'warn' : e.kind === 'Holiday' ? 'neutral' : 'brand'}>{e.kind}</Badge>,
        }))}
      />
    </Section>
  )
  return (
    <>
      <PageHeader
        title={role === 'principal' || role === 'parent' ? 'School calendar' : 'Timetable and calendar'}
        description="Lessons, exams, deadlines and school events"
        actions={
          <>
            {role === 'parent' && <ChildSwitcher />}
            {(staffView || role === 'teacher') && <Picker label="Show" value={who} onChange={setWho} options={options} />}
            {isManager(role) && (
              <Button variant="primary" onClick={() => setAdding(true)}>
                <Plus size={16} /> Add event
              </Button>
            )}
          </>
        }
      />
      <Tabs
        tabs={
          role === 'parent'
            ? [
                { id: 'cal', label: 'Calendar', content: calendar },
                { id: 'tt', label: 'Class timetable', content: lessons },
              ]
            : [
                { id: 'tt', label: 'Timetable', content: lessons },
                { id: 'cal', label: 'Calendar', content: calendar },
              ]
        }
      />
      <Drawer open={!!slot} onClose={() => setSlot(null)} title={slot?.subjectId ? subjectName(data, slot.subjectId) : 'Lesson'}>
        {slot && (
          <Facts
            items={[
              ['Class', className(data, slot.classId)],
              ['Teacher', teacherName(data, slot.teacherId ?? '')],
              ['Room', slot.room],
              ['Period', slot.period.label],
              ['Start', slot.period.start],
              ['End', slot.period.end],
            ]}
          />
        )}
      </Drawer>
      <Drawer open={!!entry} onClose={() => setEntry(null)} title={entry?.title ?? ''}>
        {entry && <Facts items={[['Type', entry.kind], ['Date', fmt(entry.date)], ...entry.details]} />}
      </Drawer>
      <FormDialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Add calendar event"
        submitLabel="Add event"
        schema={z.object({
          title: z.string().trim().min(3, 'Enter a title'),
          date: z.string().min(1, 'Choose a date'),
          type: z.enum(['School event', 'Parent meeting', 'Holiday']),
          time: z.string().trim().min(1, 'Enter a time'),
          location: z.string().trim(),
          description: z.string().trim(),
        })}
        defaults={{ title: '', date: TODAY, type: 'School event', time: 'All day', location: '', description: '' }}
        fields={[
          { name: 'title', label: 'Title' },
          { name: 'date', label: 'Date', type: 'date', half: true },
          {
            name: 'type',
            label: 'Type',
            type: 'select',
            half: true,
            options: ['School event', 'Parent meeting', 'Holiday'].map((v) => ({ value: v, label: v })),
          },
          { name: 'time', label: 'Time', half: true },
          { name: 'location', label: 'Location', half: true },
          { name: 'description', label: 'Description', type: 'textarea' },
        ]}
        onSubmit={(v) => {
          upsert('events', { ...v, id: uid('ev') })
          notify('Event added to the calendar')
        }}
      />
    </>
  )
}
