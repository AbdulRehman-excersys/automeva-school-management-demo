'use client'
import Link from 'next/link'
import { useState } from 'react'
import { useStore } from '@/store'
import { DEMO, JUNIOR } from '@/data/seed'
import { classesForTeacher, className, studentsIn, teacherName, average } from '@/services/selectors'
import { courseLessons, courseProgress } from '@/services/learning'
import { SubjectCover } from '@/components/shared/cover'
import { Card, Empty, PageHeader, Picker, Progress } from '@/components/ui/basics'
import { ChildSwitcher, useData, useSubjectStudent } from '@/components/shared/common'

export function Courses() {
  const data = useData()
  const role = useStore((s) => s.role)
  const me = useSubjectStudent()
  const classes = role === 'teacher' ? classesForTeacher(data, DEMO.teacherId) : data.classes
  const family = role === 'student' || role === 'parent'
  const [picked, setPicked] = useState(role === 'teacher' ? 'all' : 'c7a')
  const [q, setQ] = useState('')
  const courses = classes
    .filter((c) => (family ? c.id === me.classId : picked === 'all' || c.id === picked))
    .flatMap((c) =>
      data.subjects
        .filter(
          (s) =>
            c.teaching[s.id] &&
            !JUNIOR.includes(c.yearGroupId) &&
            (role !== 'teacher' || c.teaching[s.id] === DEMO.teacherId) &&
            s.name.toLowerCase().includes(q.trim().toLowerCase()),
        )
        .map((s) => ({ c, s })),
    )
  return (
    <>
      <PageHeader
        title={role === 'student' || role === 'teacher' ? 'My courses' : 'Learning'}
        description="Lessons, resources, assignments and quizzes by course"
        actions={
          <>
            {role === 'parent' && <ChildSwitcher />}
            <input
              className="field-input w-48"
              aria-label="Search courses"
              placeholder="Search subjects"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            {!family && (
              <Picker
                label="Class"
                value={picked}
                onChange={setPicked}
                options={[{ value: 'all', label: 'All classes' }, ...classes.map((c) => ({ value: c.id, label: className(data, c.id) }))]}
              />
            )}
          </>
        }
      />
      {!courses.length && (
        <Card>
          <Empty title="No courses match" />
        </Card>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {courses.map(({ c, s }) => {
          const students = studentsIn(data, c.id)
          const total = courseLessons(data, c.id, s.id).length
          const p = family
            ? courseProgress(data, me.id, c.id, s.id).percent
            : (average(students.map((st) => courseProgress(data, st.id, c.id, s.id).percent)) ?? 0)
          return (
            <Link
              key={`${c.id}.${s.id}`}
              href={`/learning/${c.id}.${s.id}`}
              className="group overflow-hidden rounded-lg border border-line bg-surface shadow-card transition-colors hover:border-brand"
            >
              <SubjectCover subjectId={s.id} className="h-28 w-full" />
              <div className="p-4">
                <h2 className="font-display text-xl leading-tight font-semibold group-hover:underline">{s.name}</h2>
                <p className="text-[13px] text-muted">
                  {className(data, c.id)}, {teacherName(data, c.teaching[s.id]!)}
                </p>
                <p className="text-[13px] text-muted">{total} lessons</p>
              </div>
              <div className="border-t border-line px-4 py-2.5">
                <p className="mb-1.5 text-xs text-muted">
                  {family ? 'Lessons completed' : 'Class average completion'}: {Math.round(p)}%
                </p>
                <Progress value={p} label={`${s.name} completion`} />
              </div>
            </Link>
          )
        })}
      </div>
    </>
  )
}
