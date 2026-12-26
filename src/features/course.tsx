'use client'
import { isManager } from '@/lib/permissions'
import { Check, CheckCircle2, FileText, Link2, PlayCircle, Plus, Presentation } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import { average, className, fullName, studentsIn, subjectName, teacherName, workStatus } from '@/services/selectors'
import { courseLessons, courseProgress, courseResources } from '@/services/learning'
import { pct } from '@/lib/format'
import type { Lesson, Quiz } from '@/types'
import {
  Badge,
  Button,
  Card,
  Empty,
  Facts,
  LinkButton,
  PageHeader,
  Progress,
  Section,
  StatStrip,
  StatusBadge,
} from '@/components/ui/basics'
import { FormDialog } from '@/components/ui/form-dialog'
import { Modal, Tabs } from '@/components/ui/overlays'
import { ChildSwitcher, Rows, useData, useFmt, useSubjectStudent } from '@/components/shared/common'
import { AssignmentForm } from './assignment-form'
import { cn } from '@/lib/utils'

const ICON = { Document: FileText, Slides: Presentation, Video: PlayCircle, Link: Link2 }

function Lessons({ lessons, studentId, canComplete }: { lessons: Lesson[]; studentId?: string; canComplete: boolean }) {
  const data = useData()
  const { completeLesson, notify } = useStore.getState()
  const done = new Set(studentId ? data.completed[studentId] : [])
  const [openId, setOpenId] = useState(() => lessons.find((l) => !done.has(l.id))?.id ?? lessons[0]?.id)
  const lesson = lessons.find((l) => l.id === openId) ?? lessons[0]
  if (!lesson)
    return (
      <Card>
        <Empty title="No lessons yet" hint="Teachers can add the first lesson from this page." />
      </Card>
    )
  const index = lessons.indexOf(lesson)
  const next = lessons[index + 1]
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[280px_1fr]">
      <Card className="p-1.5">
        <ol>
          {lessons.map((l, i) => (
            <li key={l.id}>
              <button
                aria-current={l.id === lesson.id}
                onClick={() => setOpenId(l.id)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm',
                  l.id === lesson.id ? 'bg-brand-soft font-medium' : 'hover:bg-sunken',
                )}
              >
                <span
                  className={cn(
                    'flex size-6 shrink-0 items-center justify-center rounded-full text-xs',
                    done.has(l.id) ? 'bg-brand text-white' : 'border border-line',
                  )}
                >
                  {done.has(l.id) ? <Check size={13} aria-label="Completed" /> : i + 1}
                </span>
                <span className="min-w-0">{l.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </Card>
      <Card key={lesson.id} className="animate-enter p-5">
        <p className="text-[13px] text-muted">
          Lesson {index + 1} of {lessons.length}, {lesson.minutes} minutes
        </p>
        <h2 className="mt-1 font-display text-2xl">{lesson.title}</h2>
        <p className="mt-1 text-muted">{lesson.summary}</p>
        {lesson.kind === 'Video' && (
          <div className="mt-4 flex aspect-video max-h-64 w-full flex-col items-center justify-center rounded-md bg-night text-white">
            <PlayCircle size={40} className="text-marigold" aria-hidden />
            <p className="mt-2 text-sm">Video lesson placeholder</p>
          </div>
        )}
        <div className="mt-4 max-w-[68ch] space-y-3 text-[15px] leading-relaxed">
          {lesson.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {canComplete &&
            studentId &&
            (done.has(lesson.id) ? (
              <Badge tone="good">
                <CheckCircle2 size={13} /> Completed
              </Badge>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  completeLesson(studentId, lesson.id)
                  notify('Lesson marked as completed')
                }}
              >
                Mark as completed
              </Button>
            ))}
          {next && <Button onClick={() => setOpenId(next.id)}>Next lesson</Button>}
        </div>
      </Card>
    </div>
  )
}

function QuizPanel({ quiz, studentId, canTake }: { quiz: Quiz; studentId?: string; canTake: boolean }) {
  const data = useData()
  const { submitQuiz, notify } = useStore.getState()
  const [started, setStarted] = useState(false)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [score, setScore] = useState<number | null>(null)
  const attempts = data.attempts.filter((a) => a.quizId === quiz.id && a.studentId === studentId)
  const total = quiz.questions.length
  const reset = () => {
    setStarted(true)
    setIndex(0)
    setAnswers([])
    setScore(null)
  }

  if (!canTake) {
    return (
      <Section title={quiz.title} description="Answer key, correct choice in bold">
        <ol className="list-decimal space-y-3 pl-5 text-sm">
          {quiz.questions.map((q) => (
            <li key={q.prompt}>
              {q.prompt}
              <ul>
                {q.options.map((o, i) => (
                  <li key={o} className={i === q.answer ? 'font-semibold text-brand' : 'text-muted'}>
                    {o}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>
    )
  }
  if (score !== null) {
    return (
      <Section
        title={`You scored ${score} out of ${total}`}
        description={score === total ? 'Full marks.' : 'Check the explanations, then try again.'}
        action={<Button onClick={reset}>Try again</Button>}
      >
        <Progress value={(score / total) * 100} label="Quiz score" />
        <ol className="mt-4 space-y-3 text-sm">
          {quiz.questions.map((q, i) => (
            <li key={q.prompt} className="rounded-md border border-line p-3">
              <p className="font-medium">{q.prompt}</p>
              <p className={answers[i] === q.answer ? 'text-good' : 'text-bad'}>
                {answers[i] === q.answer
                  ? 'Correct'
                  : `Not quite. You chose “${q.options[answers[i]!]}”; the answer is “${q.options[q.answer]}”`}
                .
              </p>
              <p className="text-muted">{q.explain}</p>
            </li>
          ))}
        </ol>
      </Section>
    )
  }
  if (!started) {
    return (
      <Section title={quiz.title} description={`${total} questions, unlimited attempts`}>
        <Rows
          empty="You haven’t tried this quiz yet."
          items={attempts.map((a, i) => ({ key: a.id, title: `Attempt ${i + 1}`, end: `${a.score}/${a.total}` }))}
        />
        <Button variant="primary" className="mt-2" onClick={reset}>
          Start quiz
        </Button>
      </Section>
    )
  }
  const question = quiz.questions[index]!
  const last = index === total - 1
  return (
    <Section title={quiz.title} description={`Question ${index + 1} of ${total}`}>
      <Progress value={(index / total) * 100} label="Quiz progress" />
      <fieldset key={index} className="mt-4 animate-enter">
        <legend className="font-display text-xl">{question.prompt}</legend>
        <div className="mt-3 space-y-2">
          {question.options.map((o, i) => (
            <label
              key={o}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-sm',
                answers[index] === i ? 'border-brand bg-brand-soft' : 'border-line hover:bg-canvas',
              )}
            >
              <input
                type="radio"
                name="answer"
                className="accent-brand"
                checked={answers[index] === i}
                onChange={() => {
                  const next = [...answers]
                  next[index] = i
                  setAnswers(next)
                }}
              />
              {o}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 flex justify-between">
        <Button disabled={index === 0} onClick={() => setIndex(index - 1)}>
          Back
        </Button>
        <Button
          variant="primary"
          disabled={answers[index] === undefined}
          onClick={() => {
            if (!last) return setIndex(index + 1)
            setScore(submitQuiz(quiz.id, studentId!, answers))
            notify('Quiz submitted')
          }}
        >
          {last ? 'Submit quiz' : 'Next question'}
        </Button>
      </div>
    </Section>
  )
}

export function CourseDetail({ id }: { id: string }) {
  const data = useData()
  const role = useStore((s) => s.role)
  const me = useSubjectStudent()
  const { addLesson, addResource, notify } = useStore.getState()
  const fmt = useFmt()
  const [form, setForm] = useState<'lesson' | 'resource' | 'assignment' | null>(null)
  const [resource, setResource] = useState<string | null>(null)
  const [tab, setTab] = useState('overview')
  const [classId = '', subjectId = ''] = id.split('.')
  const cls = data.classes.find((c) => c.id === classId)
  const teacherId = cls?.teaching[subjectId]
  const family = role === 'student' || role === 'parent'
  const allowed =
    teacherId && (isManager(role) || (role === 'teacher' && teacherId === DEMO.teacherId) || (family && me.classId === classId))
  if (!cls || !allowed)
    return (
      <Empty
        title="Course not available"
        hint="It may belong to a class outside your view."
        action={<LinkButton href="/learning">Back to courses</LinkButton>}
      />
    )

  const lessons = courseLessons(data, classId, subjectId)
  const resources = courseResources(data, classId, subjectId)
  const assignments = data.assignments
    .filter((a) => a.classId === classId && a.subjectId === subjectId)
    .sort((a, b) => b.due.localeCompare(a.due))
  const quiz = data.quizzes.find((q) => q.subjectId === subjectId)
  const students = studentsIn(data, classId)
  const teaching = role === 'teacher' || isManager(role)
  const progress = family ? courseProgress(data, me.id, classId, subjectId) : null
  const classProgress = average(students.map((s) => courseProgress(data, s.id, classId, subjectId).percent)) ?? 0
  const openResource = resources.find((r) => r.id === resource)
  const title = `${subjectName(data, subjectId)}, ${className(data, classId)}`
  const workEnd = (aid: string, max: number) => {
    if (!family) return `${data.submissions.filter((s) => s.assignmentId === aid).length}/${students.length} handed in`
    const sub = data.submissions.find((s) => s.assignmentId === aid && s.studentId === me.id)
    return (
      <span className="flex items-center gap-2">
        {sub?.marks !== undefined && `${sub.marks}/${max}`}
        <StatusBadge status={workStatus(data, aid, me.id)} />
      </span>
    )
  }
  return (
    <>
      <PageHeader
        title={title}
        description={`Taught by ${teacherName(data, teacherId)}`}
        actions={
          <>
            {role === 'parent' && <ChildSwitcher />}
            {teaching && (
              <>
                <Button onClick={() => setForm('lesson')}>
                  <Plus size={15} /> Lesson
                </Button>
                <Button onClick={() => setForm('resource')}>
                  <Plus size={15} /> Resource
                </Button>
                <Button variant="primary" onClick={() => setForm('assignment')}>
                  <Plus size={15} /> Assignment
                </Button>
              </>
            )}
          </>
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          {
            id: 'overview',
            label: 'Overview',
            content: (
              <div className="space-y-4">
                <StatStrip
                  items={[
                    { label: 'Lessons', value: lessons.length },
                    { label: 'Resources', value: resources.length },
                    { label: 'Assignments', value: assignments.length },
                    {
                      label: family ? 'Completed' : 'Class completion',
                      value: pct(progress ? progress.percent : classProgress),
                      progress: progress ? progress.percent : classProgress,
                    },
                  ]}
                />
                <Section title="About this course">
                  <Facts
                    items={[
                      ['Subject', subjectName(data, subjectId)],
                      ['Class', className(data, classId)],
                      ['Teacher', teacherName(data, teacherId)],
                      ['Room', cls.room],
                    ]}
                  />
                  <Button variant="primary" className="mt-4" onClick={() => setTab('lessons')}>
                    {role === 'student' && progress && progress.done ? 'Continue learning' : 'Open lessons'}
                  </Button>
                </Section>
              </div>
            ),
          },
          {
            id: 'lessons',
            label: 'Lessons',
            content: (
              <Lessons key={lessons.length} lessons={lessons} studentId={family ? me.id : undefined} canComplete={role === 'student'} />
            ),
          },
          {
            id: 'resources',
            label: 'Resources',
            content: (
              <Section title="Resources">
                <Rows
                  empty="No resources yet."
                  items={resources.map((r) => {
                    const Icon = ICON[r.kind]
                    return {
                      key: r.id,
                      title: (
                        <button className="flex items-center gap-2 text-left hover:underline" onClick={() => setResource(r.id)}>
                          <Icon size={16} className="text-brand" />
                          {r.title}
                        </button>
                      ),
                      sub: r.detail,
                      end: <Badge>{r.kind}</Badge>,
                    }
                  })}
                />
              </Section>
            ),
          },
          {
            id: 'assignments',
            label: 'Assignments',
            content: (
              <Section title="Assignments and homework">
                <Rows
                  empty="Nothing set yet."
                  items={assignments.map((a) => ({
                    key: a.id,
                    title: a.title,
                    sub: `${a.type}, due ${fmt(a.due)}`,
                    href: `/assignments/${a.id}`,
                    end: workEnd(a.id, a.maxMarks),
                  }))}
                />
              </Section>
            ),
          },
          {
            id: 'quiz',
            label: 'Quiz',
            content: quiz ? (
              <QuizPanel quiz={quiz} studentId={family ? me.id : undefined} canTake={role === 'student'} />
            ) : (
              <Card>
                <Empty title="No quiz for this subject yet" />
              </Card>
            ),
          },
          {
            id: 'progress',
            label: 'Progress',
            content: (
              <Section title={family ? `${me.firstName}’s progress` : 'Progress by student'}>
                <ul className="divide-y divide-line">
                  {(family ? [me] : students).map((s) => {
                    const p = courseProgress(data, s.id, classId, subjectId)
                    const best = Math.max(
                      -1,
                      ...data.attempts.filter((a) => a.studentId === s.id && a.quizId === quiz?.id).map((a) => a.score),
                    )
                    return (
                      <li key={s.id} className="grid items-center gap-2 py-2.5 sm:grid-cols-[1fr_2fr_auto]">
                        <span className="text-sm font-medium">{fullName(s)}</span>
                        <Progress value={p.percent} label={`${fullName(s)} progress`} />
                        <span className="text-[13px] text-muted">
                          {p.done}/{p.total} lessons{best >= 0 && `, best quiz ${best}/${quiz?.questions.length}`}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </Section>
            ),
          },
        ]}
      />
      <Modal open={!!openResource} onClose={() => setResource(null)} title={openResource?.title ?? ''}>
        <p className="text-sm">{openResource?.detail}</p>
        <p className="mt-3 rounded-md bg-sunken p-3 text-[13px] text-muted">
          Demo placeholder: no file is stored or downloaded. A production system would open the {openResource?.kind.toLowerCase()} here.
        </p>
      </Modal>
      <FormDialog
        open={form === 'lesson'}
        onClose={() => setForm(null)}
        title="Create lesson"
        description={`Added to ${title}`}
        submitLabel="Create lesson"
        schema={z.object({
          title: z.string().trim().min(3, 'Enter a title'),
          summary: z.string().trim().min(5, 'Add a one-line summary'),
          body: z.string().trim().min(20, 'Write at least 20 characters'),
          kind: z.enum(['Reading', 'Video']),
          minutes: z.coerce.number().int().min(5, 'At least 5 minutes').max(180, 'At most 180 minutes'),
        })}
        defaults={{ title: '', summary: '', body: '', kind: 'Reading', minutes: 30 }}
        fields={[
          { name: 'title', label: 'Title' },
          { name: 'summary', label: 'Summary' },
          { name: 'body', label: 'Lesson content', type: 'textarea', hint: 'Leave a blank line between paragraphs.' },
          {
            name: 'kind',
            label: 'Type',
            type: 'select',
            half: true,
            options: [
              { value: 'Reading', label: 'Reading' },
              { value: 'Video', label: 'Video (placeholder)' },
            ],
          },
          { name: 'minutes', label: 'Minutes', type: 'number', half: true },
        ]}
        onSubmit={({ body, ...v }) => {
          addLesson({ ...v, body: body.split(/\n\s*\n/), subjectId, classId })
          setTab('lessons')
          notify('Lesson created')
        }}
      />
      <FormDialog
        open={form === 'resource'}
        onClose={() => setForm(null)}
        title="Add learning resource"
        submitLabel="Add resource"
        schema={z.object({
          title: z.string().trim().min(3, 'Enter a title'),
          kind: z.enum(['Document', 'Slides', 'Video', 'Link']),
          detail: z.string().trim().min(5, 'Describe the resource'),
        })}
        defaults={{ title: '', kind: 'Document', detail: '' }}
        fields={[
          { name: 'title', label: 'Title' },
          { name: 'kind', label: 'Type', type: 'select', options: Object.keys(ICON).map((v) => ({ value: v, label: v })) },
          { name: 'detail', label: 'Description', type: 'textarea' },
        ]}
        onSubmit={(v) => {
          addResource({ ...v, subjectId, classId })
          setTab('resources')
          notify('Resource added')
        }}
      />
      <AssignmentForm open={form === 'assignment'} onClose={() => setForm(null)} course={id} />
    </>
  )
}
