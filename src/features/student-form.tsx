'use client'
import { z } from 'zod'
import { useStore, uid } from '@/store'
import { TODAY } from '@/lib/dates'
import { className, fullName } from '@/services/selectors'
import type { Student } from '@/types'
import { FormDialog } from '@/components/ui/form-dialog'

const req = (label: string) => z.string().trim().min(1, `Enter ${label}`)
export const studentSchema = z.object({
  firstName: req('a first name'),
  lastName: req('a last name'),
  admissionNo: req('a student ID'),
  classId: req('a class'),
  dob: req('a date of birth').refine((v) => v < TODAY, 'Date of birth must be in the past'),
  enrolledOn: req('an enrollment date'),
  status: z.enum(['Active', 'On leave', 'Withdrawn']),
  email: z.email('Enter a valid email address'),
  phone: z.string().trim(),
  address: z.string().trim(),
  guardianName: req('a guardian name'),
  relation: req('the relationship'),
  guardianPhone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{7,}$/, 'Enter a phone number'),
  guardianEmail: z.email('Enter a valid email address'),
})

export function StudentForm({ student, open, onClose }: { student?: Student; open: boolean; onClose: () => void }) {
  const data = useStore((s) => s.data)
  const { upsert, notify } = useStore.getState()
  const g = student?.guardians[0]
  const next = `NB-${Math.max(2000, ...data.students.map((s) => Number(s.admissionNo.replace(/\D/g, '')) || 0)) + 1}`
  const schema = studentSchema.refine((v) => !data.students.some((s) => s.id !== student?.id && s.admissionNo === v.admissionNo), {
    path: ['admissionNo'],
    message: 'Another student already has this ID',
  })
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={student ? `Edit ${fullName(student)}` : 'Add student'}
      submitLabel={student ? 'Save changes' : 'Add student'}
      schema={schema}
      defaults={{
        firstName: '',
        lastName: '',
        admissionNo: next,
        classId: data.classes[0]?.id,
        dob: '',
        enrolledOn: TODAY,
        status: 'Active',
        email: '',
        phone: '',
        address: '',
        ...student,
        guardianName: g?.name ?? '',
        relation: g?.relation ?? 'Mother',
        guardianPhone: g?.phone ?? '',
        guardianEmail: g?.email ?? '',
      }}
      fields={[
        { name: 'firstName', label: 'First name', half: true },
        { name: 'lastName', label: 'Last name', half: true },
        { name: 'admissionNo', label: 'Student ID', half: true },
        {
          name: 'classId',
          label: 'Class and section',
          type: 'select',
          half: true,
          options: data.classes.map((c) => ({ value: c.id, label: className(data, c.id) })),
        },
        { name: 'dob', label: 'Date of birth', type: 'date', half: true },
        { name: 'enrolledOn', label: 'Enrollment date', type: 'date', half: true },
        {
          name: 'status',
          label: 'Academic status',
          type: 'select',
          half: true,
          options: ['Active', 'On leave', 'Withdrawn'].map((v) => ({ value: v, label: v })),
        },
        { name: 'email', label: 'Student email', type: 'email', half: true },
        { name: 'phone', label: 'Contact phone', half: true },
        { name: 'address', label: 'Address', half: true },
        { name: 'guardianName', label: 'Guardian name', half: true },
        { name: 'relation', label: 'Relationship', half: true },
        { name: 'guardianPhone', label: 'Guardian phone', half: true },
        { name: 'guardianEmail', label: 'Guardian email', type: 'email', half: true },
      ]}
      onSubmit={({ guardianName, relation, guardianPhone, guardianEmail, ...v }) => {
        const guardians = [
          { name: guardianName, relation, phone: guardianPhone, email: guardianEmail },
          ...(student?.guardians.slice(1) ?? []),
        ]
        upsert('students', { ...v, id: student?.id ?? uid('s'), guardians, notes: student?.notes ?? [] })
        notify(student ? 'Student record saved' : `${v.firstName} ${v.lastName} added`)
      }}
    />
  )
}
