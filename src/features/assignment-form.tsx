'use client'
import { z } from 'zod'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import { TODAY, addDays } from '@/lib/dates'
import { className, subjectName } from '@/services/selectors'
import type { Assignment } from '@/types'
import { FormDialog } from '@/components/ui/form-dialog'

export const assignmentSchema = z.object({
  title: z.string().trim().min(3, 'Enter a title'),
  course: z.string().min(1, 'Choose a course'),
  type: z.enum(['Homework', 'Assignment']),
  description: z.string().trim().min(10, 'Describe the task in at least 10 characters'),
  instructions: z.string().trim().min(5, 'Add instructions'),
  due: z.string().min(1, 'Choose a due date'),
  maxMarks: z.coerce.number().int('Use a whole number').min(1, 'At least 1 mark').max(100, 'At most 100 marks'),
})

export function AssignmentForm({
  open,
  onClose,
  assignment,
  course,
}: {
  open: boolean
  onClose: () => void
  assignment?: Assignment
  course?: string
}) {
  const data = useStore((s) => s.data)
  const role = useStore((s) => s.role)
  const { saveAssignment, notify } = useStore.getState()
  const courses = data.classes.flatMap((c) =>
    Object.entries(c.teaching)
      .filter(([, t]) => role !== 'teacher' || t === DEMO.teacherId)
      .map(([s]) => ({ value: `${c.id}.${s}`, label: `${subjectName(data, s)}, ${className(data, c.id)}` })),
  )
  const marked = assignment ? data.submissions.filter((s) => s.assignmentId === assignment.id).map((s) => s.marks ?? 0) : []
  const locked = !!assignment && data.submissions.some((s) => s.assignmentId === assignment.id)
  const current = assignment
    ? `${assignment.classId}.${assignment.subjectId}`
    : (course ?? courses.find((c) => c.value === 'c7a.math')?.value ?? courses[0]?.value)
  const schema = assignmentSchema
    .refine((v) => assignment?.due === v.due || v.due >= TODAY, { path: ['due'], message: 'Choose today or a later date' })
    .refine((v) => v.maxMarks >= Math.max(0, ...marked), { path: ['maxMarks'], message: 'Some submissions already have a higher mark' })
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={assignment ? 'Edit assignment' : 'Create assignment'}
      submitLabel={assignment ? 'Save changes' : 'Create assignment'}
      schema={schema}
      defaults={{
        title: '',
        type: 'Homework',
        description: '',
        instructions: '',
        due: addDays(TODAY, 7),
        maxMarks: 20,
        ...assignment,
        course: current,
      }}
      fields={[
        { name: 'title', label: 'Title' },
        {
          name: 'course',
          label: 'Course and class',
          type: 'select',
          options: locked ? courses.filter((c) => c.value === current) : courses,
          hint: locked ? 'Fixed because students have already submitted.' : undefined,
        },
        {
          name: 'type',
          label: 'Type',
          type: 'select',
          half: true,
          options: ['Homework', 'Assignment'].map((v) => ({ value: v, label: v })),
        },
        { name: 'due', label: 'Due date', type: 'date', half: true },
        { name: 'maxMarks', label: 'Maximum marks', type: 'number', half: true },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'instructions', label: 'Instructions', type: 'textarea' },
      ]}
      onSubmit={({ course: chosen, ...v }) => {
        const [classId, subjectId] = chosen.split('.') as [string, string]
        const teacherId = data.classes.find((c) => c.id === classId)!.teaching[subjectId]!
        saveAssignment({ ...v, classId, subjectId, teacherId, setOn: assignment?.setOn ?? TODAY, id: assignment?.id })
        notify(assignment ? 'Assignment saved' : `Assignment set for ${className(data, classId)}`)
      }}
    />
  )
}
