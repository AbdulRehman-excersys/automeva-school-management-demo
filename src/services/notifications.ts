import type { Role, SchoolData } from '@/types'
import { TODAY } from '@/lib/dates'
import { plural } from '@/lib/format'
import { DEMO } from '@/data/seed'
import { awaitingReview, classesForTeacher, declining, feeSummary, invoiceStatus, studentsIn, workStatus } from './selectors'
import { visibleAnnouncements } from './audience'

export interface Notice {
  id: string
  text: string
  href: string
}

export function notificationsFor(data: SchoolData, role: Role, childId: string): Notice[] {
  const on = data.settings.notifications
  const news: Notice[] = on.announcements
    ? visibleAnnouncements(data, role, childId)
        .slice(0, 3)
        .map((a) => ({ id: a.id, text: a.title, href: '/announcements' }))
    : []
  const out: Notice[] = []
  if (role === 'admin' || role === 'principal') {
    const open = data.classes.filter((c) => studentsIn(data, c.id).some((s) => !data.attendance[TODAY]?.[s.id])).length
    if (on.attendance && open) out.push({ id: `open-${open}`, text: `${plural(open, 'register')} still open today`, href: '/attendance' })
    const fallers = declining(data).length
    if (fallers)
      out.push({
        id: `fall-${fallers}`,
        text: `${plural(fallers, 'student')} with declining results`,
        href: '/assistant',
      })
    const overdue = data.invoices.filter((i) => invoiceStatus(i) === 'Overdue').length
    if ((role === 'admin' || role === 'principal') && on.fees && overdue && feeSummary(data.invoices).overdue)
      out.push({ id: `fee-${overdue}`, text: `${plural(overdue, 'invoice')} overdue`, href: '/fees' })
  }
  if (role === 'teacher') {
    const review = awaitingReview(data, DEMO.teacherId).length
    if (on.assignments && review) out.push({ id: `rev-${review}`, text: `${plural(review, 'submission')} to review`, href: '/assignments' })
    const open = classesForTeacher(data, DEMO.teacherId).filter((c) => studentsIn(data, c.id).some((s) => !data.attendance[TODAY]?.[s.id]))
    if (on.attendance && open.length)
      out.push({ id: `treg-${open.length}`, text: `${plural(open.length, 'register')} to take today`, href: '/attendance' })
  }
  if (role === 'student' || role === 'parent') {
    const id = role === 'student' ? DEMO.studentId : childId
    const s = data.students.find((x) => x.id === id)
    const overdue = data.assignments.filter((a) => a.classId === s?.classId && workStatus(data, a.id, id) === 'Overdue').length
    if (on.assignments && overdue)
      out.push({ id: `od-${id}-${overdue}`, text: `${plural(overdue, 'assignment')} overdue`, href: '/assignments' })
    const due = data.invoices.filter((i) => i.studentId === id && !i.paidOn).length
    if (role === 'parent' && on.fees && due) out.push({ id: `pf-${id}-${due}`, text: `${plural(due, 'invoice')} to pay`, href: '/fees' })
  }
  return [...out, ...news]
}
