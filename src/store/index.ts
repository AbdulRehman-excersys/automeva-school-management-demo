'use client'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type {
  Announcement,
  Assessment,
  Assignment,
  AttendanceStatus,
  Enquiry,
  Invoice,
  Lesson,
  Message,
  Region,
  Resource,
  Role,
  SchoolData,
  Settings,
  Student,
} from '@/types'
import { createSeed, DEMO } from '@/data/seed'
import { TODAY, addDays } from '@/lib/dates'
import { splitAmounts } from '@/services/fees'
import type { ImportRow } from '@/services/csv'

export type Collection = 'students' | 'teachers' | 'classes' | 'subjects' | 'yearGroups' | 'academicYears' | 'terms' | 'events'
export interface Toast {
  id: number
  text: string
  tone: 'success' | 'error'
}

export interface State {
  data: SchoolData
  role: Role
  childId: string
  read: string[]
  toasts: Toast[]
  setRole: (role: Role) => void
  setChild: (id: string) => void
  markRead: (ids: string[]) => void
  notify: (text: string, tone?: Toast['tone']) => void
  dismiss: (id: number) => void
  reset: () => void
  /** Rebuilds the sample school for another country. */
  setRegion: (region: Region) => void
  upsert: <K extends Collection>(key: K, item: SchoolData[K][number]) => void
  remove: (key: Collection, id: string) => string | null
  addNote: (studentId: string, text: string, author: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  saveAttendance: (date: string, record: Record<string, AttendanceStatus>, label: string) => void
  completeLesson: (studentId: string, lessonId: string) => void
  addLesson: (lesson: Omit<Lesson, 'id'>) => void
  addResource: (resource: Omit<Resource, 'id'>) => void
  submitQuiz: (quizId: string, studentId: string, answers: number[]) => number
  saveAssignment: (a: Omit<Assignment, 'id'> & { id?: string }) => void
  submitWork: (assignmentId: string, studentId: string, text: string) => void
  gradeSubmission: (submissionId: string, marks: number, feedback: string) => void
  addAssessment: (a: Omit<Assessment, 'id'>) => void
  saveMarks: (assessmentId: string, entries: { studentId: string; marks: number | null; comment: string }[]) => void
  createInvoice: (i: Omit<Invoice, 'id' | 'number' | 'issuedOn'>) => void
  setPaid: (invoiceId: string, paid: boolean) => void
  payInvoice: (invoiceId: string, method: string) => void
  remind: (invoiceIds: string[]) => void
  splitInvoice: (invoiceId: string, parts: number) => void
  addEnquiry: (e: Omit<Enquiry, 'id' | 'createdOn' | 'stage' | 'followUps' | 'followUpOn'>) => void
  updateEnquiry: (id: string, patch: Partial<Enquiry>) => void
  followUp: (id: string) => void
  enrolEnquiry: (id: string, classId: string) => void
  setConsent: (studentId: string, agreed: boolean) => void
  toggleChapter: (chapterId: string) => void
  logTutor: (studentId: string, chapterId: string, correct: number, total: number) => void
  flagMessage: (studentId: string, text: string) => void
  reviewFlag: (id: string) => void
  importStudents: (rows: ImportRow[]) => number
  announce: (a: Omit<Announcement, 'id' | 'date'>) => void
  sendMessage: (m: Omit<Message, 'id' | 'date'>) => void
}

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
const log = (data: SchoolData, text: string, href: string): SchoolData['activity'] =>
  [{ id: uid('ac'), date: TODAY, text, href }, ...data.activity].slice(0, 20)

function newStudent(d: SchoolData, r: { firstName: string; lastName: string; classId: string; guardian: string; phone: string }): Student {
  const next = Math.max(2000, ...d.students.map((s) => Number(s.admissionNo.split('-')[1]) || 0)) + 1
  return {
    id: uid('s'),
    admissionNo: `${d.settings.logoText}-${next}`,
    firstName: r.firstName,
    lastName: r.lastName,
    classId: r.classId,
    dob: '',
    email: '',
    phone: '',
    address: '',
    enrolledOn: TODAY,
    status: 'Active',
    guardians: [{ name: r.guardian, relation: 'Guardian', phone: r.phone, email: '' }],
    notes: [],
  }
}

/** Returns why a record cannot be deleted, or null when it can. */
export function blocker(data: SchoolData, key: Collection, id: string): string | null {
  if (key === 'classes' && data.students.some((s) => s.classId === id)) return 'Move its students to another class first.'
  if (key === 'classes' && (data.assignments.some((a) => a.classId === id) || data.assessments.some((a) => a.classId === id)))
    return 'This class has assignments or assessments.'
  if (key === 'yearGroups' && data.classes.some((c) => c.yearGroupId === id)) return 'Delete or move its classes first.'
  if (
    key === 'subjects' &&
    (data.assignments.some((a) => a.subjectId === id) ||
      data.assessments.some((a) => a.subjectId === id) ||
      data.lessons.some((l) => l.subjectId === id))
  )
    return 'This subject has lessons, assignments or assessments.'
  if (key === 'academicYears' && data.settings.currentYearId === id) return 'This is the current academic year.'
  if (key === 'academicYears' && data.terms.some((t) => t.yearId === id)) return 'Delete its terms first.'
  if (key === 'students' || key === 'teachers') return 'People are not deleted in this demo. Change their status instead.'
  return null
}

const initial = (region: Region = 'us') => ({ data: createSeed(region), childId: DEMO.childIds[0] as string, read: [] as string[] })

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const patch = (fn: (d: SchoolData) => Partial<SchoolData>) => set((s) => ({ data: { ...s.data, ...fn(s.data) } }))
      return {
        ...initial(),
        role: 'admin',
        toasts: [],
        setRole: (role) => set({ role }),
        setChild: (childId) => set({ childId }),
        markRead: (ids) => set((s) => ({ read: [...new Set([...s.read, ...ids])] })),
        notify: (text, tone = 'success') =>
          set((s) => ({ toasts: [...s.toasts, { id: Date.now() + Math.random(), text, tone }].slice(-3) })),
        dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
        reset: () => set((s) => ({ ...initial(s.data.region), toasts: [] })),
        setRegion: (region) => set({ ...initial(region), toasts: [] }),
        upsert: (key, item) =>
          patch((d) => {
            const list = d[key] as { id: string }[]
            const exists = list.some((x) => x.id === item.id)
            return { [key]: exists ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item] }
          }),
        remove: (key, id) => {
          const reason = blocker(get().data, key, id)
          if (!reason) {
            patch((d) => ({ [key]: (d[key] as { id: string }[]).filter((x) => x.id !== id) }))
            // Drop links to a removed subject so no class or teacher points at it.
            if (key === 'subjects')
              patch((d) => ({
                classes: d.classes.map((c) => ({
                  ...c,
                  teaching: Object.fromEntries(Object.entries(c.teaching).filter(([s]) => s !== id)),
                })),
                teachers: d.teachers.map((t) => ({ ...t, subjectIds: t.subjectIds.filter((s) => s !== id) })),
              }))
          }
          return reason
        },
        addNote: (studentId, text, author) =>
          patch((d) => ({
            students: d.students.map((s: Student) =>
              s.id === studentId ? { ...s, notes: [{ id: uid('n'), date: TODAY, author, text }, ...s.notes] } : s,
            ),
          })),
        updateSettings: (p) => patch((d) => ({ settings: { ...d.settings, ...p } })),
        saveAttendance: (date, record, label) =>
          patch((d) => ({
            attendance: { ...d.attendance, [date]: { ...d.attendance[date], ...record } },
            activity: log(d, `Attendance saved for ${label}`, '/attendance'),
          })),
        completeLesson: (studentId, lessonId) =>
          patch((d) => ({ completed: { ...d.completed, [studentId]: [...new Set([...(d.completed[studentId] ?? []), lessonId])] } })),
        addLesson: (lesson) =>
          patch((d) => ({
            lessons: [...d.lessons, { ...lesson, id: uid('l') }],
            activity: log(d, `Lesson “${lesson.title}” added`, '/learning'),
          })),
        addResource: (resource) => patch((d) => ({ resources: [...d.resources, { ...resource, id: uid('r') }] })),
        submitQuiz: (quizId, studentId, answers) => {
          const quiz = get().data.quizzes.find((q) => q.id === quizId)
          if (!quiz) return 0
          const score = quiz.questions.filter((q, i) => q.answer === answers[i]).length
          patch((d) => ({
            attempts: [...d.attempts, { id: uid('qa'), quizId, studentId, score, total: quiz.questions.length, date: TODAY }],
          }))
          return score
        },
        saveAssignment: (a) =>
          patch((d) => {
            const item = { ...a, id: a.id ?? uid('a') }
            return {
              assignments: a.id ? d.assignments.map((x) => (x.id === a.id ? item : x)) : [item, ...d.assignments],
              activity: log(d, `${a.id ? 'Updated' : 'Set'} “${a.title}”`, `/assignments/${item.id}`),
            }
          }),
        submitWork: (assignmentId, studentId, text) =>
          patch((d) => ({
            submissions: [
              ...d.submissions.filter((s) => !(s.assignmentId === assignmentId && s.studentId === studentId)),
              { id: uid('sub'), assignmentId, studentId, submittedOn: TODAY, text },
            ],
            activity: log(d, 'A submission was received', `/assignments/${assignmentId}`),
          })),
        gradeSubmission: (submissionId, marks, feedback) =>
          patch((d) => ({ submissions: d.submissions.map((s) => (s.id === submissionId ? { ...s, marks, feedback } : s)) })),
        addAssessment: (a) =>
          patch((d) => ({
            assessments: [...d.assessments, { ...a, id: uid('as') }],
            activity: log(d, `Assessment “${a.title}” scheduled`, '/assessments'),
          })),
        saveMarks: (assessmentId, entries) =>
          patch((d) => {
            const touched = new Set(entries.map((e) => e.studentId))
            return {
              results: [
                ...d.results.filter((r) => r.assessmentId !== assessmentId || !touched.has(r.studentId)),
                ...entries.flatMap((e) =>
                  e.marks === null
                    ? []
                    : [{ assessmentId, studentId: e.studentId, marks: e.marks, ...(e.comment ? { comment: e.comment } : {}) }],
                ),
              ],
              activity: log(d, 'Gradebook results saved', '/assessments'),
            }
          }),
        createInvoice: (i) =>
          patch((d) => {
            const next = Math.max(1000, ...d.invoices.map((x) => Number(x.number.split('-')[1]) || 0)) + 1
            return {
              invoices: [{ ...i, id: uid('inv'), number: `INV-${next}`, issuedOn: TODAY }, ...d.invoices],
              activity: log(d, `Invoice INV-${next} generated`, '/fees'),
            }
          }),
        setPaid: (invoiceId, paid) =>
          patch((d) => ({
            invoices: d.invoices.map((i) =>
              i.id === invoiceId
                ? { ...i, paidOn: paid ? TODAY : undefined, method: paid ? 'Recorded manually (simulated)' : undefined }
                : i,
            ),
          })),
        payInvoice: (invoiceId, method) =>
          patch((d) => ({
            invoices: d.invoices.map((i) =>
              i.id === invoiceId && !i.paidOn
                ? { ...i, paidOn: TODAY, method: `${method} (simulated)`, receiptNo: `RCPT-${i.number.slice(4)}` }
                : i,
            ),
            activity: log(d, `Demo fee payment received by ${method}`, '/fees'),
          })),
        remind: (ids) =>
          patch((d) => ({
            invoices: d.invoices.map((i) => (ids.includes(i.id) ? { ...i, remindedOn: TODAY } : i)),
            activity: log(d, `${ids.length} fee reminder${ids.length === 1 ? '' : 's'} sent (simulated)`, '/fees'),
          })),
        splitInvoice: (invoiceId, parts) =>
          patch((d) => {
            const inv = d.invoices.find((i) => i.id === invoiceId)
            if (!inv || inv.paidOn) return {}
            const start = inv.due > TODAY ? inv.due : addDays(TODAY, 7)
            const pieces = splitAmounts(inv.amount - inv.discount, parts).map((amount, n) => ({
              ...inv,
              id: uid('inv'),
              number: `${inv.number}-${n + 1}`,
              amount,
              discount: 0,
              due: addDays(start, n * 30),
              remindedOn: undefined,
            }))
            return {
              invoices: d.invoices.flatMap((i) => (i.id === invoiceId ? pieces : [i])),
              activity: log(d, `${inv.number} split into ${parts} instalments`, '/fees'),
            }
          }),
        addEnquiry: (e) =>
          patch((d) => ({
            enquiries: [
              { ...e, id: uid('en'), createdOn: TODAY, stage: 'New', followUps: 0, followUpOn: addDays(TODAY, 1) },
              ...d.enquiries,
            ],
            activity: log(d, `New admission enquiry from ${e.parent}`, '/admissions'),
          })),
        updateEnquiry: (id, p) => patch((d) => ({ enquiries: d.enquiries.map((e) => (e.id === id ? { ...e, ...p } : e)) })),
        followUp: (id) =>
          patch((d) => ({
            enquiries: d.enquiries.map((e) =>
              e.id === id
                ? {
                    ...e,
                    followUps: e.followUps + 1,
                    stage: e.stage === 'New' ? 'Contacted' : e.stage,
                    followUpOn: e.followUps >= 2 ? undefined : addDays(TODAY, e.followUps === 0 ? 2 : 4),
                  }
                : e,
            ),
          })),
        enrolEnquiry: (id, classId) => {
          const e = get().data.enquiries.find((x) => x.id === id)
          if (!e || e.stage === 'Enrolled') return
          const [firstName = '', ...rest] = e.child.trim().split(/\s+/)
          patch((d) => ({
            students: [
              ...d.students,
              newStudent(d, {
                firstName,
                lastName: rest.join(' ') || e.parent.split(' ').at(-1)!,
                classId,
                guardian: e.parent,
                phone: e.phone,
              }),
            ],
            enquiries: d.enquiries.map((x) => (x.id === id ? { ...x, stage: 'Enrolled', followUpOn: undefined } : x)),
            activity: log(d, `${e.child} enrolled from admissions`, '/students'),
          }))
        },
        setConsent: (studentId, agreed) =>
          patch((d) => {
            const consent = { ...d.tutor.consent }
            if (agreed) consent[studentId] = TODAY
            else delete consent[studentId]
            return { tutor: { ...d.tutor, consent } }
          }),
        toggleChapter: (id) =>
          patch((d) => ({
            tutor: { ...d.tutor, off: d.tutor.off.includes(id) ? d.tutor.off.filter((x) => x !== id) : [...d.tutor.off, id] },
          })),
        logTutor: (studentId, chapterId, correct, total) =>
          patch((d) => ({
            tutor: {
              ...d.tutor,
              sessions: [...d.tutor.sessions, { id: uid('ts'), studentId, chapterId, date: TODAY, correct, total, hints: 0 }],
            },
          })),
        flagMessage: (studentId, text) =>
          patch((d) => ({
            tutor: { ...d.tutor, flags: [{ id: uid('fl'), studentId, date: TODAY, text, reviewed: false }, ...d.tutor.flags] },
          })),
        reviewFlag: (id) =>
          patch((d) => ({ tutor: { ...d.tutor, flags: d.tutor.flags.map((f) => (f.id === id ? { ...f, reviewed: true } : f)) } })),
        importStudents: (rows) => {
          const good = rows.filter((r) => !r.error)
          patch((d) => {
            let next = d
            for (const r of good) next = { ...next, students: [...next.students, newStudent(next, r)] }
            return { students: next.students, activity: log(d, `${good.length} students imported`, '/students') }
          })
          return good.length
        },
        announce: (a) =>
          patch((d) => ({
            announcements: [{ ...a, id: uid('an'), date: TODAY }, ...d.announcements],
            activity: log(d, `Announcement “${a.title}” published`, '/announcements'),
          })),
        sendMessage: (m) => patch((d) => ({ messages: [...d.messages, { ...m, id: uid('m'), date: TODAY }] })),
      }
    },
    {
      name: 'eduflow-demo-v1',
      version: 3,
      // Older or damaged saves fall back to fresh seed data.
      migrate: () => ({ ...initial(), role: 'admin' as Role }),
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ data: s.data, role: s.role, childId: s.childId, read: s.read }),
      skipHydration: true,
    },
  ),
)
