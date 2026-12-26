import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO } from '@/data/seed'
import { TODAY } from '@/lib/dates'
import { Attendance } from '@/features/attendance'
import { CourseDetail } from '@/features/course'
import { StudentForm } from '@/features/student-form'
import { feeSummary, workStatus } from '@/services/selectors'
import { useStore } from '@/store'

const state = () => useStore.getState()
beforeEach(() => {
  state().reset()
  state().setRole('admin')
})

describe('store actions', () => {
  it('records a submission, then a mark', () => {
    state().submitWork('a-c7a-u', DEMO.studentId, 'My ratio working')
    expect(workStatus(state().data, 'a-c7a-u', DEMO.studentId)).toBe('Submitted')
    const sub = state().data.submissions.find((s) => s.assignmentId === 'a-c7a-u' && s.studentId === DEMO.studentId)!
    state().gradeSubmission(sub.id, 18, 'Great')
    expect(workStatus(state().data, 'a-c7a-u', DEMO.studentId)).toBe('Graded')
  })
  it('updates the gradebook without duplicating results', () => {
    const count = state().data.results.length
    state().saveMarks('as-c7a-math-3', [{ studentId: DEMO.studentId, marks: 49, comment: '' }])
    expect(state().data.results).toHaveLength(count)
    expect(state().data.results.find((r) => r.assessmentId === 'as-c7a-math-3' && r.studentId === DEMO.studentId)?.marks).toBe(49)
  })
  it('moves fee totals when payment status changes', () => {
    const before = feeSummary(state().data.invoices)
    const unpaid = state().data.invoices.find((i) => !i.paidOn)!
    state().setPaid(unpaid.id, true)
    expect(feeSummary(state().data.invoices).collected).toBeGreaterThan(before.collected)
  })
  it('refuses to delete records in use', () => {
    expect(state().remove('classes', 'c7a')).toMatch(/students/)
    expect(state().remove('yearGroups', 'y7')).toMatch(/classes/)
    expect(state().data.classes).toHaveLength(13)
  })
  it('unlinks a deleted subject from classes and teachers', () => {
    state().upsert('subjects', { id: 'mus', name: 'Music', code: 'MUS' })
    const c = state().data.classes[0]!
    state().upsert('classes', { ...c, teaching: { ...c.teaching, mus: 't-hart' } })
    expect(state().remove('subjects', 'mus')).toBeNull()
    expect(state().data.classes[0]!.teaching.mus).toBeUndefined()
  })
  it('restores the sample data on reset', () => {
    state().announce({ title: 'Temp', body: 'Temporary', classIds: [], recipients: ['parents'], author: 'x', priority: 'Normal' })
    state().reset()
    expect(state().data.announcements).toHaveLength(4)
  })
})

describe('screens', () => {
  it('marks and saves a register', async () => {
    const user = userEvent.setup()
    state().setRole('teacher')
    window.history.replaceState(null, '', '/attendance?class=c7a')
    render(<Attendance />)
    await user.click(screen.getByRole('button', { name: 'Mark rest present' }))
    await user.click(within(screen.getByRole('radiogroup', { name: 'Attendance for Adam Sheikh' })).getByRole('radio', { name: 'Absent' }))
    await user.click(screen.getByRole('button', { name: 'Save attendance' }))
    expect(state().data.attendance[TODAY]?.['s-adam']).toBe('absent')
    expect(state().data.attendance[TODAY]?.['s-zara']).toBe('present')
    expect(screen.getByText('Register saved.')).toBeDefined()
  })
  it('scores a quiz', async () => {
    const user = userEvent.setup()
    state().setRole('student')
    render(<CourseDetail id="c7a.math" />)
    await user.click(screen.getByRole('tab', { name: 'Quiz' }))
    await user.click(screen.getByRole('button', { name: 'Start quiz' }))
    for (const [i, choice] of ['60%', 'x = 4', '6a', '10 and 20', '90°'].entries()) {
      await user.click(screen.getByRole('radio', { name: choice }))
      await user.click(screen.getByRole('button', { name: i === 4 ? 'Submit quiz' : 'Next question' }))
    }
    expect(screen.getByText('You scored 4 out of 5')).toBeDefined()
    expect(state().data.attempts.at(-1)).toMatchObject({ score: 4, total: 5, studentId: DEMO.studentId })
  })
  it('validates a new student, then adds them', async () => {
    const user = userEvent.setup()
    render(<StudentForm open onClose={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Add student' }))
    expect(await screen.findByText('Enter a first name')).toBeDefined()
    const fill = (label: string, value: string) => user.type(screen.getByLabelText(label), value)
    await fill('First name', 'Mira')
    await fill('Last name', 'Holm')
    await fill('Date of birth', '2014-03-02')
    await fill('Student email', 'mira.holm@example.com')
    await fill('Guardian name', 'Jonas Holm')
    await fill('Guardian phone', '+44 7700 900999')
    await fill('Guardian email', 'jonas@example.com')
    await user.click(screen.getByRole('button', { name: 'Add student' }))
    await screen.findByRole('button', { name: 'Add student' })
    expect(state().data.students.at(-1)).toMatchObject({ firstName: 'Mira', lastName: 'Holm' })
  })
})
