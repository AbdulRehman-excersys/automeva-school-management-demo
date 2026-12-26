export type Role = 'admin' | 'principal' | 'teacher' | 'student' | 'parent'
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'

export interface GradeBand {
  label: string
  min: number
}
export interface GradingScale {
  id: string
  name: string
  bands: GradeBand[]
}
export interface Period {
  id: string
  label: string
  start: string
  end: string
}
export interface AcademicYear {
  id: string
  name: string
  start: string
  end: string
}
export interface Term {
  id: string
  yearId: string
  name: string
  start: string
  end: string
}

export type DateFormat = 'D MMM YYYY' | 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD'

export interface Settings {
  schoolName: string
  logoText: string
  timezone: string
  locale: string
  dateFormat: DateFormat
  currency: string
  currentYearId: string
  workingDays: number[]
  periods: Period[]
  scales: GradingScale[]
  scaleId: string
  attendance: { lateCountsAsPresent: boolean; excusedExcluded: boolean; alertBelow: number }
  feeCategories: string[]
  notifications: { announcements: boolean; assignments: boolean; attendance: boolean; fees: boolean }
}

export interface YearGroup {
  id: string
  name: string
}
export interface SchoolClass {
  id: string
  yearGroupId: string
  section: string
  room: string
  classTeacherId: string
  /** subjectId -> teacherId */
  teaching: Record<string, string>
}
export interface Subject {
  id: string
  name: string
  code: string
}
export interface Teacher {
  id: string
  name: string
  department: string
  title: string
  subjectIds: string[]
  email: string
  phone: string
  status: 'Active' | 'On leave'
  joinedOn: string
}
export interface Guardian {
  name: string
  relation: string
  phone: string
  email: string
}
export interface Note {
  id: string
  date: string
  author: string
  text: string
}
export interface Student {
  id: string
  admissionNo: string
  firstName: string
  lastName: string
  classId: string
  dob: string
  email: string
  phone: string
  address: string
  enrolledOn: string
  status: 'Active' | 'On leave' | 'Withdrawn'
  guardians: Guardian[]
  notes: Note[]
}
export interface Lesson {
  id: string
  subjectId: string
  classId?: string
  title: string
  summary: string
  body: string[]
  minutes: number
  kind: 'Reading' | 'Video'
}
export interface Resource {
  id: string
  subjectId: string
  classId?: string
  title: string
  kind: 'Document' | 'Slides' | 'Video' | 'Link'
  detail: string
}
export interface Question {
  prompt: string
  options: string[]
  answer: number
  explain: string
}
export interface Quiz {
  id: string
  subjectId: string
  title: string
  questions: Question[]
}
export interface QuizAttempt {
  id: string
  quizId: string
  studentId: string
  score: number
  total: number
  date: string
}
export interface Assignment {
  id: string
  title: string
  type: 'Homework' | 'Assignment'
  classId: string
  subjectId: string
  teacherId: string
  description: string
  instructions: string
  setOn: string
  due: string
  maxMarks: number
}
export interface Submission {
  id: string
  assignmentId: string
  studentId: string
  submittedOn: string
  text: string
  marks?: number
  feedback?: string
}
export interface Assessment {
  id: string
  title: string
  kind: 'Unit test' | 'Mid-term' | 'Quiz' | 'End of term'
  classId: string
  subjectId: string
  date: string
  maxMarks: number
}
export interface Result {
  assessmentId: string
  studentId: string
  marks: number
  comment?: string
}
export interface Invoice {
  id: string
  number: string
  studentId: string
  category: string
  amount: number
  discount: number
  issuedOn: string
  due: string
  paidOn?: string
  method?: string
  receiptNo?: string
  remindedOn?: string
}
export type EnquiryStage = 'New' | 'Contacted' | 'Visit booked' | 'Enrolled' | 'Not proceeding'
export interface Enquiry {
  id: string
  parent: string
  phone: string
  child: string
  grade: number
  source: 'Website' | 'WhatsApp' | 'Walk-in'
  language: 'en' | 'ur'
  stage: EnquiryStage
  createdOn: string
  followUpOn?: string
  followUps: number
  note: string
}
export interface TutorSession {
  id: string
  studentId: string
  chapterId: string
  date: string
  correct: number
  total: number
  hints: number
}
export interface SafetyFlag {
  id: string
  studentId: string
  date: string
  text: string
  reviewed: boolean
}
export interface TutorData {
  pilot: string[]
  /** studentId -> date the parent agreed */
  consent: Record<string, string>
  /** chapter ids the teacher has switched off */
  off: string[]
  sessions: TutorSession[]
  flags: SafetyFlag[]
}
export type Audience = 'students' | 'parents' | 'teachers'
export interface Announcement {
  id: string
  title: string
  body: string
  /** empty = whole school */
  classIds: string[]
  recipients: Audience[]
  author: string
  date: string
  priority: 'Normal' | 'Important'
}
export interface Message {
  id: string
  studentId: string
  teacherId: string
  channel: 'parent' | 'student'
  from: 'teacher' | 'family'
  body: string
  date: string
}
export interface CalendarEvent {
  id: string
  title: string
  date: string
  type: 'Holiday' | 'Parent meeting' | 'School event'
  time: string
  location: string
  description: string
}
export interface Activity {
  id: string
  date: string
  text: string
  href: string
}

export type Region = 'us' | 'eu' | 'pk'

export interface SchoolData {
  region: Region
  /** Display names behind the demo role switcher. */
  personas: Record<Role, string>
  settings: Settings
  academicYears: AcademicYear[]
  terms: Term[]
  yearGroups: YearGroup[]
  classes: SchoolClass[]
  subjects: Subject[]
  teachers: Teacher[]
  students: Student[]
  /** date -> studentId -> status */
  attendance: Record<string, Record<string, AttendanceStatus>>
  lessons: Lesson[]
  resources: Resource[]
  quizzes: Quiz[]
  attempts: QuizAttempt[]
  /** studentId -> completed lesson ids */
  completed: Record<string, string[]>
  assignments: Assignment[]
  submissions: Submission[]
  assessments: Assessment[]
  results: Result[]
  invoices: Invoice[]
  announcements: Announcement[]
  messages: Message[]
  events: CalendarEvent[]
  activity: Activity[]
  enquiries: Enquiry[]
  tutor: TutorData
}
