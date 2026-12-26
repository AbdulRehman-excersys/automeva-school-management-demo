'use client'
import Link from 'next/link'
import { z } from 'zod'
import { useStore } from '@/store'
import { className, studentsIn, subjectName, teacherName, fullName, enrolled } from '@/services/selectors'
import { PageHeader, Picker, Section } from '@/components/ui/basics'
import { Tabs } from '@/components/ui/overlays'
import { DataTable } from '@/components/ui/data-table'
import { useData, useFmt } from '@/components/shared/common'
import { Crud } from './crud'
import type { Subject } from '@/types'

const name = z.string().trim().min(1, 'Enter a name')
const range = z
  .object({ name, start: z.string().min(1, 'Choose a start date'), end: z.string().min(1, 'Choose an end date') })
  .refine((v) => v.end > v.start, { path: ['end'], message: 'End date must be after the start date' })

export function YearGroups() {
  const data = useData()
  return (
    <Crud
      collection="yearGroups"
      title="Year groups"
      description="Name them Year, Grade, Form or whatever your school uses"
      noun="year group"
      columns={[
        { header: 'Name', cell: (y) => y.name, sort: (y) => y.name },
        { header: 'Classes', cell: (y) => data.classes.filter((c) => c.yearGroupId === y.id).length },
      ]}
      fields={[{ name: 'name', label: 'Name' }]}
      schema={z.object({ name })}
      blank={{ name: '' }}
      fromForm={(v, id) => ({ id, name: v.name as string })}
    />
  )
}

function Classes() {
  const data = useData()
  const teachers = data.teachers.map((t) => ({ value: t.id, label: t.name }))
  const yearOptions = data.yearGroups.map((y) => ({ value: y.id, label: y.name }))
  return (
    <Crud
      collection="classes"
      title="Classes and sections"
      description="Each class has a year group, a section, a class teacher and a teacher per subject"
      noun="class"
      columns={[
        { header: 'Class', cell: (c) => className(data, c.id), sort: (c) => className(data, c.id) },
        { header: 'Room', cell: (c) => c.room },
        { header: 'Class teacher', cell: (c) => teacherName(data, c.classTeacherId) },
        { header: 'Students', cell: (c) => studentsIn(data, c.id).length, align: 'right' },
      ]}
      fields={[
        { name: 'yearGroupId', label: 'Year group', type: 'select', options: yearOptions, half: true },
        { name: 'section', label: 'Section', half: true },
        { name: 'room', label: 'Room', half: true },
        { name: 'classTeacherId', label: 'Class teacher', type: 'select', options: teachers, half: true },
        ...data.subjects.map((s) => ({
          name: `teach_${s.id}`,
          label: `${s.name} teacher`,
          type: 'select' as const,
          half: true,
          options: [
            { value: '', label: 'Not taught' },
            ...data.teachers.filter((t) => t.subjectIds.includes(s.id)).map((t) => ({ value: t.id, label: t.name })),
          ],
        })),
      ]}
      schema={z.looseObject({
        yearGroupId: z.string().min(1, 'Choose a year group'),
        section: name,
        room: z.string().trim().min(1, 'Enter a room'),
        classTeacherId: z.string().min(1, 'Choose a teacher'),
      })}
      blank={{
        yearGroupId: data.yearGroups[0]?.id,
        section: '',
        room: '',
        classTeacherId: teachers[0]?.value,
        ...Object.fromEntries(data.subjects.map((s) => [`teach_${s.id}`, ''])),
      }}
      toForm={(c) => ({ ...c, ...Object.fromEntries(data.subjects.map((s) => [`teach_${s.id}`, c.teaching[s.id] ?? ''])) })}
      fromForm={(v, id) => ({
        id,
        yearGroupId: v.yearGroupId as string,
        section: v.section as string,
        room: v.room as string,
        classTeacherId: v.classTeacherId as string,
        teaching: Object.fromEntries(data.subjects.flatMap((s) => (v[`teach_${s.id}`] ? [[s.id, v[`teach_${s.id}`] as string]] : []))),
      })}
    />
  )
}

function Subjects() {
  const data = useData()
  return (
    <div className="space-y-4">
      <Crud
        collection="subjects"
        title="Subjects"
        noun="subject"
        columns={[
          { header: 'Subject', cell: (s: Subject) => s.name, sort: (s) => s.name },
          { header: 'Code', cell: (s) => s.code },
          { header: 'Lessons', cell: (s) => data.lessons.filter((l) => l.subjectId === s.id).length, align: 'right' },
        ]}
        fields={[
          { name: 'name', label: 'Name' },
          { name: 'code', label: 'Short code' },
        ]}
        schema={z.object({ name, code: z.string().trim().min(2, 'Use 2 to 4 letters').max(4, 'Use 2 to 4 letters') })}
        blank={{ name: '', code: '' }}
        fromForm={(v, id) => ({ id, name: v.name as string, code: (v.code as string).toUpperCase() })}
      />
      <Section title="Courses" description="A course is one subject taught to one class">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.classes.map((c) => (
            <div key={c.id} className="rounded-md border border-line p-3">
              <p className="text-sm font-semibold">{className(data, c.id)}</p>
              <ul className="mt-1 text-[13px]">
                {Object.keys(c.teaching).map((s) => (
                  <li key={s}>
                    <Link className="text-brand hover:underline" href={`/learning/${c.id}.${s}`}>
                      {subjectName(data, s)}
                    </Link>
                  </li>
                ))}
                {!Object.keys(c.teaching).length && <li className="text-muted">No courses yet. Edit the class to assign teachers.</li>}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </div>
  )
}

export function YearsAndTerms() {
  const data = useData()
  const fmt = useFmt()
  const span = <T extends { start: string; end: string }>() => [
    { header: 'Starts', cell: (x: T) => fmt(x.start), sort: (x: T) => x.start },
    { header: 'Ends', cell: (x: T) => fmt(x.end) },
  ]
  const dates = [
    { name: 'start', label: 'Start date', type: 'date' as const, half: true },
    { name: 'end', label: 'End date', type: 'date' as const, half: true },
  ]
  const yearOptions = data.academicYears.map((y) => ({ value: y.id, label: y.name }))
  return (
    <div className="space-y-4">
      <Crud
        collection="academicYears"
        title="Academic years"
        noun="academic year"
        columns={[{ header: 'Year', cell: (y) => `${y.name}${y.id === data.settings.currentYearId ? ' (current)' : ''}` }, ...span()]}
        fields={[{ name: 'name', label: 'Name' }, ...dates]}
        schema={range}
        blank={{ name: '', start: '', end: '' }}
        fromForm={(v, id) => ({ id, name: v.name as string, start: v.start as string, end: v.end as string })}
      />
      <Crud
        collection="terms"
        title="Terms or semesters"
        noun="term"
        columns={[
          { header: 'Name', cell: (t) => t.name },
          { header: 'Year', cell: (t) => data.academicYears.find((y) => y.id === t.yearId)?.name },
          ...span(),
        ]}
        fields={[
          { name: 'name', label: 'Name' },
          { name: 'yearId', label: 'Academic year', type: 'select', options: yearOptions },
          ...dates,
        ]}
        schema={range.safeExtend({ yearId: z.string().min(1, 'Choose a year') })}
        blank={{ name: '', yearId: data.settings.currentYearId, start: '', end: '' }}
        fromForm={(v, id) => ({ id, name: v.name as string, yearId: v.yearId as string, start: v.start as string, end: v.end as string })}
      />
    </div>
  )
}

function Enrollment() {
  const data = useData()
  const { upsert, notify } = useStore.getState()
  return (
    <Section title="Class enrollment" description="Move a student by choosing a different class" flush>
      <DataTable
        rows={enrolled(data)}
        rowKey={(s) => s.id}
        columns={[
          { header: 'Student', cell: (s) => fullName(s), sort: (s) => s.lastName },
          { header: 'Student ID', cell: (s) => s.admissionNo },
          {
            header: 'Class',
            sort: (s) => className(data, s.classId),
            cell: (s) => (
              <Picker
                label=""
                name={`Class for ${fullName(s)}`}
                value={s.classId}
                options={data.classes.map((c) => ({ value: c.id, label: className(data, c.id) }))}
                onChange={(classId) => {
                  upsert('students', { ...s, classId })
                  notify(`${fullName(s)} moved to ${className(data, classId)}`)
                }}
              />
            ),
          },
        ]}
      />
    </Section>
  )
}

export function Academics() {
  return (
    <>
      <PageHeader title="Academic structure" description="Shape the structure to match your school" />
      <Tabs
        tabs={[
          { id: 'classes', label: 'Classes and sections', content: <Classes /> },
          { id: 'years', label: 'Year groups', content: <YearGroups /> },
          { id: 'subjects', label: 'Subjects and courses', content: <Subjects /> },
          { id: 'calendar', label: 'Years and terms', content: <YearsAndTerms /> },
          { id: 'enrollment', label: 'Enrollment', content: <Enrollment /> },
        ]}
      />
    </>
  )
}
