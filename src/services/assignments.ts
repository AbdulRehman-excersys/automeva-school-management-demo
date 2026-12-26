import type { Assignment, SchoolData } from '@/types'
import { TODAY } from '@/lib/dates'
import { studentsIn, workStatus } from './selectors'

export const FILTERS = ['All', 'Upcoming', 'Submitted', 'Overdue', 'Graded'] as const
export type Filter = (typeof FILTERS)[number]

/**
 * For one student: their status. For staff: an assignment can be in several states at once,
 * for example overdue for some students while other submissions wait to be marked.
 */
export function assignmentStates(data: SchoolData, a: Assignment, studentId?: string): Filter[] {
  if (studentId) return [workStatus(data, a.id, studentId)]
  const statuses = studentsIn(data, a.classId).map((s) => workStatus(data, a.id, s.id))
  const out: Filter[] = []
  if (a.due >= TODAY) out.push('Upcoming')
  if (statuses.includes('Submitted')) out.push('Submitted')
  if (statuses.includes('Overdue')) out.push('Overdue')
  if (statuses.includes('Graded') && !statuses.includes('Submitted')) out.push('Graded')
  return out
}
