import type {
  Assessment,
  Assignment,
  AttendanceStatus,
  Invoice,
  Region,
  Result,
  SchoolClass,
  SchoolData,
  Settings,
  Student,
  Submission,
  Teacher,
} from '@/types'
import { TODAY, addDays, datesBetween, weekday } from '@/lib/dates'
import { SUBJECTS, lessons, quizzes, resources } from './content'
import { createExtras } from './pilot'
import { basePersonas, localize } from './regions'

export const DEMO = {
  teacherId: 't-hart',
  studentId: 's-zara',
  childIds: ['s-zara', 's-ibrahim'],
} as const

/** Small deterministic PRNG so every reset produces the same school. */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const settings: Settings = {
  schoolName: 'International School',
  logoText: 'IS',
  timezone: 'Asia/Karachi',
  locale: 'en-PK',
  dateFormat: 'D MMM YYYY',
  currency: 'PKR',
  currentYearId: 'ay-2627',
  workingDays: [1, 2, 3, 4, 5],
  periods: [
    { id: 'p1', label: 'Period 1', start: '08:30', end: '09:20' },
    { id: 'p2', label: 'Period 2', start: '09:20', end: '10:10' },
    { id: 'p3', label: 'Period 3', start: '10:30', end: '11:20' },
    { id: 'p4', label: 'Period 4', start: '11:20', end: '12:10' },
    { id: 'p5', label: 'Period 5', start: '13:00', end: '13:50' },
    { id: 'p6', label: 'Period 6', start: '13:50', end: '14:40' },
  ],
  scales: [
    {
      id: 'letter',
      name: 'Letter grades (A+ to F)',
      bands: [
        { label: 'A+', min: 90 },
        { label: 'A', min: 80 },
        { label: 'B', min: 70 },
        { label: 'C', min: 60 },
        { label: 'D', min: 50 },
        { label: 'F', min: 0 },
      ],
    },
    {
      id: 'numeric',
      name: 'Numbered bands (9 to 1)',
      bands: [
        { label: '9', min: 90 },
        { label: '8', min: 82 },
        { label: '7', min: 74 },
        { label: '6', min: 66 },
        { label: '5', min: 58 },
        { label: '4', min: 50 },
        { label: '3', min: 40 },
        { label: '2', min: 30 },
        { label: '1', min: 0 },
      ],
    },
    { id: 'percent', name: 'Percentage only', bands: [] },
  ],
  scaleId: 'letter',
  attendance: { lateCountsAsPresent: true, excusedExcluded: true, alertBelow: 90 },
  feeCategories: ['Tuition', 'Transport', 'Activities', 'Materials'],
  notifications: { announcements: true, assignments: true, attendance: true, fees: true },
}

const teacherRows: [string, string, string, string][] = [
  ['t-hart', 'Ayesha Siddiqui', 'math', 'Head of Mathematics'],
  ['t-nair', 'Usman Tariq', 'math', 'Mathematics Teacher'],
  ['t-bennett', 'Hassan Raza', 'eng', 'Head of English'],
  ['t-haddad', 'Mariam Iqbal', 'eng', 'English Teacher'],
  ['t-silva', 'Imran Qureshi', 'sci', 'Head of Science'],
  ['t-chen', 'Sadia Anwar', 'sci', 'Science Teacher'],
  ['t-mensah', 'Faisal Mehmood', 'cs', 'Computing Lead'],
  ['t-novak', 'Hina Aslam', 'cs', 'Computing Teacher'],
  ['t-walsh', 'Nadia Hussain', 'his', 'Head of Humanities'],
  ['t-dubois', 'Kamran Shah', 'his', 'History Teacher'],
  ['t-ahmed', 'Rabia Saleem', 'art', 'Head of Creative Arts'],
  ['t-larsen', 'Adnan Mirza', 'art', 'Art Teacher'],
]
const department: Record<string, string> = {
  math: 'Mathematics',
  eng: 'Languages',
  sci: 'Science',
  cs: 'Computing',
  his: 'Humanities',
  art: 'Creative Arts',
}

const teachers: Teacher[] = teacherRows.map(([id, name, subject, title], i) => ({
  id,
  name,
  title,
  department: department[subject] ?? subject,
  subjectIds: [subject],
  email: `${name.toLowerCase().replace(' ', '.')}@internationalschool.example`,
  phone: `0300 000 0${String(110 + i * 7)}`,
  status: id === 't-larsen' ? 'On leave' : 'Active',
  joinedOn: `${2017 + (i % 7)}-09-01`,
}))

/** Year-group ids are internal; the school sees Grade 1 to Grade 8. */
const GRADES: [id: string, grade: number][] = [
  ['y1', 1],
  ['y2', 2],
  ['y3', 3],
  ['y5', 4],
  ['y6', 5],
  ['y7', 6],
  ['y8', 7],
  ['y9', 8],
  ['y10', 9],
  ['y11', 10],
  ['y12', 11],
  ['y13', 12],
]
/** Grades 9 to 12 sit outside the tutor pilot. */
export const SENIOR = ['c10a', 'c11a', 'c12a', 'c13a']
export const JUNIOR = ['y1', 'y2', 'y3']
const juniorTeachers: [string, string, string][] = [
  ['t-g1', 'Samina Yousuf', 'c1a'],
  ['t-g2', 'Uzma Khalid', 'c2a'],
  ['t-g3', 'Rubina Akhtar', 'c3a'],
]
const classDefs: [string, string, string, string, string][] = [
  ['c1a', 'y1', 'A', 'Room 1', 't-g1'],
  ['c2a', 'y2', 'A', 'Room 2', 't-g2'],
  ['c3a', 'y3', 'A', 'Room 3', 't-g3'],
  ['c5a', 'y5', 'A', 'Room 12', 't-haddad'],
  ['c6a', 'y6', 'A', 'Room 14', 't-chen'],
  ['c7a', 'y7', 'A', 'Room 21', 't-hart'],
  ['c7b', 'y7', 'B', 'Room 22', 't-bennett'],
  ['c8a', 'y8', 'A', 'Room 25', 't-silva'],
  ['c9a', 'y9', 'A', 'Room 31', 't-walsh'],
  ['c10a', 'y10', 'A', 'Room 32', 't-nair'],
  ['c11a', 'y11', 'A', 'Room 33', 't-chen'],
  ['c12a', 'y12', 'A', 'Room 34', 't-silva'],
  ['c13a', 'y13', 'A', 'Room 35', 't-dubois'],
]
// Which classes (by index) each subject's two teachers cover. art: the second teacher is on leave.
const split: Record<string, [string, number[]][]> = {
  math: [
    ['t-hart', [0, 1, 2, 3]],
    ['t-nair', [4, 5, 6, 7, 8, 9]],
  ],
  eng: [
    ['t-bennett', [3, 4, 5, 6, 7]],
    ['t-haddad', [0, 1, 2, 8, 9]],
  ],
  sci: [
    ['t-silva', [2, 4, 5, 6, 7]],
    ['t-chen', [0, 1, 3, 8, 9]],
  ],
  cs: [
    ['t-mensah', [2, 3, 4, 5, 6, 7]],
    ['t-novak', [0, 1, 8, 9]],
  ],
  his: [
    ['t-walsh', [2, 4, 5, 6, 7]],
    ['t-dubois', [0, 1, 3, 8, 9]],
  ],
  art: [
    ['t-ahmed', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]],
    ['t-larsen', []],
  ],
}
const classes: SchoolClass[] = classDefs.map(([id, yearGroupId, section, room, classTeacherId], index) => {
  const ci = index - juniorTeachers.length
  const junior = ci < 0
  return {
    id,
    yearGroupId,
    section,
    room,
    classTeacherId,
    teaching: junior
      ? { math: classTeacherId, eng: classTeacherId, sci: classTeacherId }
      : Object.fromEntries(SUBJECTS.map((s) => [s.id, (split[s.id]?.find(([, list]) => list.includes(ci)) ?? ['t-ahmed'])[0]])),
  }
})

teachers.push(
  ...juniorTeachers.map(([id, name]) => ({
    id,
    name,
    title: 'Primary Class Teacher',
    department: 'Primary',
    subjectIds: ['math', 'eng', 'sci'],
    email: `${name.toLowerCase().replace(' ', '.')}@internationalschool.example`,
    phone: '0300 000 0099',
    status: 'Active' as const,
    joinedOn: '2022-08-01',
  })),
)

const roster: Record<string, string[]> = {
  c1a: ['Ayaan Malik', 'Anaya Butt', 'Rayyan Javed', 'Hoorain Ali', 'Zayan Haider', 'Inaya Farooq', 'Musa Akram'],
  c2a: ['Abdullah Nawaz', 'Eshal Riaz', 'Arham Sattar', 'Mahnoor Zafar', 'Saad Waheed', 'Aiza Kamal', 'Yahya Bashir'],
  c3a: ['Haniya Asif', 'Talha Munir', 'Minahil Sohail', 'Huzaifa Latif', 'Areeba Nadeem', 'Shayan Ashraf', 'Dua Imtiaz'],
  c5a: ['Ibrahim Khan', 'Amna Rafiq', 'Daniyal Yousaf', 'Hira Shabbir', 'Noor Fatima', 'Uzair Gill', 'Laiba Rehman'],
  c6a: ['Maryam Arshad', 'Yusuf Chaudhry', 'Sana Pervaiz', 'Ahmed Zubair', 'Iman Naseer', 'Hamdan Sadiq', 'Zoya Mansoor'],
  c7a: ['Zara Khan', 'Adam Sheikh', 'Fatima Noor', 'Ali Hamza', 'Emaan Tahir', 'Omar Farooqi', 'Alishba Rauf'],
  c7b: ['Arslan Mehmood', 'Khadija Amin', 'Danish Lodhi', 'Aisha Baig', 'Taimoor Anjum', 'Mehwish Akhtar', 'Junaid Rana'],
  c8a: ['Nimra Shafiq', 'Hamza Qureshi', 'Rida Abbasi', 'Kashif Memon', 'Iqra Saeed', 'Waleed Afzal', 'Salma Nasir'],
  c10a: ['Sameer Yaqoob', 'Kiran Jamil', 'Owais Farid', 'Sidra Hameed', 'Mubashir Khalil', 'Nida Suleman', 'Rehan Aftab'],
  c11a: ['Anas Ghani', 'Mariyam Sabir', 'Zeeshan Idrees', 'Tooba Mansha', 'Furqan Liaqat', 'Huma Shahid', 'Adeel Parvez'],
  c12a: ['Moiz Akbar', 'Ramsha Tufail', 'Ammar Shakoor', 'Sehrish Wali', 'Basit Anwer', 'Mahira Ijaz', 'Umair Sarwar'],
  c13a: ['Shehryar Babar', 'Anoosha Sattar', 'Saqib Nisar', 'Yumna Hayat', 'Talal Masood', 'Areej Fayyaz', 'Hasnain Qadri'],
  c9a: ['Haris Bukhari', 'Anum Kazmi', 'Fahad Mughal', 'Laraib Awan', 'Shahzaib Niazi', 'Momina Dar', 'Rohail Aziz'],
}
const guardianFirst = ['Saima', 'Tariq', 'Fozia', 'Javed', 'Bushra', 'Ahmed', 'Shazia', 'Naveed', 'Nadia', 'Asif']
const STRUGGLING = new Set(['s-adam', 's-junaid', 's-waleed', 's-fahad'])
const ZARA = 's-zara'

export const studentIdFor = (name: string) => `s-${name.split(' ')[0]!.toLowerCase()}`

export function createSeed(region: Region = 'pk'): SchoolData {
  return localize(baseSeed(), region)
}

function baseSeed(): SchoolData {
  const rand = mulberry32(20261118)
  const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1))

  let n = 0
  const students: Student[] = classes.flatMap((c) =>
    (roster[c.id] ?? []).map((full) => {
      n += 1
      const [firstName = '', ...rest] = full.split(' ')
      const lastName = rest.join(' ')
      const id = studentIdFor(full)
      const year = GRADES.find(([id]) => id === c.yearGroupId)![1] + 1
      const khan = lastName === 'Khan'
      const guardianName = khan ? 'Sana Khan' : `${guardianFirst[n % guardianFirst.length]} ${lastName}`
      return {
        id,
        admissionNo: `IS-${String(2000 + n)}`,
        firstName,
        lastName,
        classId: c.id,
        dob: `${2026 - year - 5}-${String(1 + (n % 9)).padStart(2, '0')}-${String(3 + (n % 24)).padStart(2, '0')}`,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(/ /g, '')}@students.internationalschool.example`,
        phone: `0300 000 0${String(100 + n)}`,
        address: `${int(2, 88)} ${['Gulshan Block 4', 'Model Colony', 'North Nazimabad', 'Johar Town', 'Satellite Town'][n % 5]}`,
        enrolledOn: `${2026 - Math.max(0, Math.min(year - 4, 1 + (n % 3)))}-09-02`,
        status: 'Active' as const,
        guardians: [
          {
            name: guardianName,
            relation: khan || n % 2 === 0 ? 'Mother' : 'Father',
            phone: `0300 000 0${String(500 + n)}`,
            email: `${guardianName.toLowerCase().replace(/ /g, '.')}@family.example`,
          },
        ],
        notes: STRUGGLING.has(id)
          ? [
              {
                id: `n-${id}`,
                date: '2026-11-06',
                author: 'Ayesha Siddiqui',
                text: 'Confidence has dipped this half term. Agreed to check in after lessons on Fridays.',
              },
            ]
          : [],
      }
    }),
  )

  // Attendance: every school day since late September, excluding half term.
  const attendance: SchoolData['attendance'] = {}
  const days = datesBetween('2026-09-28', TODAY).filter((d) => ![0, 6].includes(weekday(d)) && (d < '2026-10-26' || d > '2026-10-30'))
  for (const day of days) {
    const record: Record<string, AttendanceStatus> = {}
    for (const s of students) {
      if (day === TODAY && s.classId === 'c7a') continue // left open for the live demo
      const r = rand()
      const absentRate = STRUGGLING.has(s.id) ? 0.14 : s.classId === 'c8a' ? 0.08 : 0.03
      record[s.id] = r < absentRate ? 'absent' : r < absentRate + 0.035 ? 'late' : r < absentRate + 0.055 ? 'excused' : 'present'
    }
    attendance[day] = record
  }

  const assessments: Assessment[] = []
  const results: Result[] = []
  const ability = new Map(students.map((s) => [s.id, s.id === ZARA ? 82 : STRUGGLING.has(s.id) ? int(64, 70) : int(58, 89)]))
  const past = [
    ['Unit test 1', 'Unit test', '2026-09-23'],
    ['Mid-term assessment', 'Mid-term', '2026-10-21'],
    ['November check', 'Quiz', '2026-11-11'],
  ] as const
  classes
    .filter((c) => !JUNIOR.includes(c.yearGroupId))
    .forEach((c, ci) => {
      SUBJECTS.forEach((sub, si) => {
        past.forEach(([title, kind, date], i) => {
          const id = `as-${c.id}-${sub.id}-${i + 1}`
          assessments.push({ id, title, kind, classId: c.id, subjectId: sub.id, date, maxMarks: 50 })
          for (const s of students.filter((x) => x.classId === c.id)) {
            const drift = STRUGGLING.has(s.id) ? -i * 8 : s.id === ZARA ? (sub.id === 'sci' ? -2 : i * 2) : 0
            const bias = s.id === ZARA ? ({ math: 6, eng: 3, sci: -10, cs: 8, his: -2, art: 1 }[sub.id] ?? 0) : ((s.id.length + si) % 5) - 2
            const pct = Math.max(28, Math.min(98, (ability.get(s.id) ?? 70) + bias + drift + int(-5, 5)))
            results.push({ assessmentId: id, studentId: s.id, marks: Math.round(pct / 2) })
          }
        })
        assessments.push({
          id: `as-${c.id}-${sub.id}-end`,
          title: 'End of term examination',
          kind: 'End of term',
          classId: c.id,
          subjectId: sub.id,
          date: addDays('2026-12-07', (si + ci) % 5),
          maxMarks: 100,
        })
      })
    })
  for (const r of results) {
    if (r.studentId === ZARA && r.assessmentId === 'as-c7a-math-3') r.comment = 'Excellent method on the equations. Keep showing each step.'
    if (r.studentId === ZARA && r.assessmentId === 'as-c7a-sci-3') r.comment = 'Good ideas. Use the key terms precisely in longer answers.'
  }

  type A = [
    key: string,
    subjectId: string,
    type: Assignment['type'],
    title: string,
    description: string,
    instructions: string,
    setOn: string,
    due: string,
  ]
  const templates: A[] = [
    [
      'g',
      'eng',
      'Assignment',
      'Persuasive letter',
      'Write to your headteacher arguing for one change at school.',
      'Around 250 words. Use at least two persuasive techniques.',
      '2026-10-19',
      '2026-11-04',
    ],
    [
      'o',
      'sci',
      'Homework',
      'States of matter worksheet',
      'Explain melting and evaporation using the particle model.',
      'Answer in full sentences and include one labelled diagram.',
      '2026-11-06',
      '2026-11-13',
    ],
    [
      'r',
      'math',
      'Homework',
      'Linear equations practice',
      'Solve a set of one and two-step equations.',
      'Show each step. Check two answers by substitution.',
      '2026-11-09',
      '2026-11-17',
    ],
    [
      'u',
      'math',
      'Homework',
      'Ratio in recipes',
      'Scale a recipe for 4 people so that it serves 14.',
      'Write the ratios you used and explain your method.',
      '2026-11-16',
      '2026-11-20',
    ],
    [
      'v',
      'cs',
      'Assignment',
      'Design a flowchart',
      'Plan the steps for a simple quiz program.',
      'Include at least one decision and one loop.',
      '2026-11-12',
      '2026-11-25',
    ],
    [
      'w',
      'his',
      'Assignment',
      'Source investigation',
      'Compare two accounts of life in a medieval town.',
      'Say who wrote each source and how far you trust it.',
      '2026-11-17',
      '2026-11-30',
    ],
  ]
  const assignments: Assignment[] = classes
    .filter((c) => !JUNIOR.includes(c.yearGroupId))
    .flatMap((c) =>
      templates.map(([key, subjectId, type, title, description, instructions, setOn, due]) => ({
        id: `a-${c.id}-${key}`,
        title,
        type,
        classId: c.id,
        subjectId,
        teacherId: c.teaching[subjectId]!,
        description,
        instructions,
        setOn,
        due,
        maxMarks: 20,
      })),
    )
  const submissions: Submission[] = []
  for (const a of assignments) {
    const key = a.id.split('-')[2]
    students
      .filter((s) => s.classId === a.classId)
      .forEach((s, i) => {
        let submit = false
        if (key === 'g') submit = !(STRUGGLING.has(s.id) && i % 2 === 1)
        if (key === 'o') submit = !STRUGGLING.has(s.id) && s.id !== ZARA && i !== 5
        if (key === 'r') submit = !STRUGGLING.has(s.id)
        if (key === 'v') submit = i === 2 || i === 4
        if (!submit) return
        // Most older work is already marked; Grade 6 A maths is left for the live review.
        const graded = key === 'g' || (key === 'o' && i % 4 !== 0) || (key === 'r' && a.classId !== 'c7a' && i % 5 !== 0)
        const marks = Math.max(6, Math.min(20, Math.round((ability.get(s.id) ?? 70) / 5) + int(-1, 2)))
        submissions.push({
          id: `sub-${a.id}-${s.id}`,
          assignmentId: a.id,
          studentId: s.id,
          submittedOn: addDays(a.due > TODAY ? TODAY : a.due, -1),
          text:
            key === 'r'
              ? 'Q1 x = 4. Q2 x = 7. Q3: 3x + 5 = 20, so 3x = 15 and x = 5. I checked Q1 and Q3 by substituting.'
              : `Here is my completed work for “${a.title}”. I have followed the instructions and checked it once.`,
          ...(graded
            ? {
                marks,
                feedback:
                  marks >= 15
                    ? 'Clear and well organised. Next time, develop your final point further.'
                    : 'A sound start. Add more evidence and explain why it matters.',
              }
            : {}),
        })
      })
  }

  const invoices: Invoice[] = []
  let inv = 1000
  students.forEach((s, i) => {
    const add = (category: string, amount: number, issuedOn: string, due: string, paid: boolean, discount = 0) => {
      inv += 1
      invoices.push({
        id: `inv-${inv}`,
        number: `INV-${inv}`,
        studentId: s.id,
        category,
        amount,
        discount,
        issuedOn,
        due,
        ...(paid ? { paidOn: addDays(due, -int(1, 9)), method: i % 3 === 0 ? 'JazzCash (simulated)' : '1Bill bank app (simulated)' } : {}),
      })
    }
    const concession = s.id === 's-ibrahim' ? 650 : 0
    add('Tuition', 6500, '2026-10-01', '2026-10-10', i % 13 !== 6, concession)
    add('Tuition', 6500, '2026-11-01', '2026-11-10', i % 5 !== 2 && s.id !== ZARA && s.id !== 's-ibrahim', concession)
    if (i % 2 === 0) add('Transport', 2500, '2026-11-01', '2026-11-10', i % 6 !== 4)
    if (i % 3 === 0 || s.id === 's-ibrahim' || s.id === ZARA)
      add('Activities', 1500, '2026-11-02', '2026-11-30', i % 9 === 0 && s.id !== ZARA)
  })

  const extras = createExtras(students.filter((s) => !SENIOR.includes(s.classId)))
  return {
    ...extras,
    region: 'pk',
    personas: basePersonas,
    settings: structuredClone(settings),
    academicYears: [
      { id: 'ay-2526', name: '2025–26', start: '2025-09-01', end: '2026-07-17' },
      { id: 'ay-2627', name: '2026–27', start: '2026-09-01', end: '2027-07-16' },
    ],
    terms: [
      { id: 'tm-1', yearId: 'ay-2627', name: 'Autumn term', start: '2026-09-01', end: '2026-12-18' },
      { id: 'tm-2', yearId: 'ay-2627', name: 'Spring term', start: '2027-01-05', end: '2027-03-26' },
      { id: 'tm-3', yearId: 'ay-2627', name: 'Summer term', start: '2027-04-13', end: '2027-07-16' },
    ],
    yearGroups: GRADES.map(([id, grade]) => ({ id, name: `Grade ${grade}` })),
    classes: structuredClone(classes),
    subjects: structuredClone(SUBJECTS),
    teachers: structuredClone(teachers),
    students,
    attendance,
    lessons: structuredClone(lessons),
    resources: structuredClone(resources),
    quizzes: structuredClone(quizzes),
    attempts: [{ id: 'qa-1', quizId: 'q-cs', studentId: ZARA, score: 4, total: 4, date: '2026-11-10' }],
    completed: Object.fromEntries(
      students.map((s, i) => [
        s.id,
        lessons
          .filter((_, j) => (i + j) % (STRUGGLING.has(s.id) ? 4 : 2) === 0)
          .map((l) => l.id)
          .filter((id) => !(s.id === ZARA && id === 'l-math-4')),
      ]),
    ),
    assignments,
    submissions,
    assessments,
    results,
    invoices,
    announcements: [
      {
        id: 'an-1',
        title: 'Parent consultation evening',
        body: 'Consultations run on Thursday 26 November from 16:00 to 19:00. Please book a slot with your child’s class teacher.',
        classIds: [],
        recipients: ['parents', 'teachers'],
        author: 'Dr. Farah Naveed',
        date: '2026-11-16',
        priority: 'Important',
      },
      {
        id: 'an-2',
        title: 'End of term examination timetable',
        body: 'Examinations take place from 7 to 11 December. The full schedule is in the calendar.',
        classIds: [],
        recipients: ['students', 'parents', 'teachers'],
        author: 'Bilal Ahmed',
        date: '2026-11-12',
        priority: 'Normal',
      },
      {
        id: 'an-3',
        title: 'Grade 6 museum visit',
        body: 'Grade 6 visits the city museum on 2 December. Return consent forms by 27 November.',
        classIds: ['c7a', 'c7b'],
        recipients: ['students', 'parents'],
        author: 'Nadia Hussain',
        date: '2026-11-10',
        priority: 'Normal',
      },
      {
        id: 'an-4',
        title: 'Bring a calculator on Friday',
        body: 'We will be working on ratio problems. Please bring a calculator and ruler.',
        classIds: ['c7a'],
        recipients: ['students'],
        author: 'Ayesha Siddiqui',
        date: '2026-11-17',
        priority: 'Normal',
      },
    ],
    messages: [
      {
        id: 'm-1',
        studentId: ZARA,
        teacherId: 't-hart',
        channel: 'parent',
        from: 'teacher',
        body: 'Zara has made a strong start with equations. She explained her method to the class on Monday.',
        date: '2026-11-10',
      },
      {
        id: 'm-2',
        studentId: ZARA,
        teacherId: 't-hart',
        channel: 'parent',
        from: 'family',
        body: 'Thank you, that is lovely to hear. Is there anything we should practise at home?',
        date: '2026-11-11',
      },
      {
        id: 'm-3',
        studentId: ZARA,
        teacherId: 't-hart',
        channel: 'parent',
        from: 'teacher',
        body: 'A few ratio questions from the homework sheet would be ideal before Friday.',
        date: '2026-11-12',
      },
      {
        id: 'm-4',
        studentId: ZARA,
        teacherId: 't-hart',
        channel: 'student',
        from: 'teacher',
        body: 'Well done on your November check. Try the stretch question at the end of the ratio sheet.',
        date: '2026-11-13',
      },
    ],
    events: [
      {
        id: 'ev-1',
        title: 'Parent consultation evening',
        date: '2026-11-26',
        type: 'Parent meeting',
        time: '16:00 – 19:00',
        location: 'Main hall',
        description: 'Ten-minute appointments with class and subject teachers.',
      },
      {
        id: 'ev-2',
        title: 'Grade 6 museum visit',
        date: '2026-12-02',
        type: 'School event',
        time: '09:00 – 14:30',
        location: 'City museum',
        description: 'History study visit for Grade 6 A and B.',
      },
      {
        id: 'ev-3',
        title: 'Science fair',
        date: '2026-11-20',
        type: 'School event',
        time: '13:00 – 15:00',
        location: 'Sports hall',
        description: 'Student projects from Grades 6 to 12.',
      },
      {
        id: 'ev-4',
        title: 'Winter holiday begins',
        date: '2026-12-21',
        type: 'Holiday',
        time: 'All day',
        location: 'School closed',
        description: 'School reopens for the spring term on 5 January.',
      },
      {
        id: 'ev-5',
        title: 'Staff training day',
        date: '2026-11-27',
        type: 'Holiday',
        time: 'All day',
        location: 'No lessons',
        description: 'Students do not attend.',
      },
    ],
    activity: [
      { id: 'ac-1', date: '2026-11-18', text: 'Attendance registers saved for 5 of 6 classes', href: '/attendance' },
      { id: 'ac-2', date: '2026-11-17', text: 'Nadia Hussain set “Source investigation”', href: '/assignments' },
      { id: 'ac-3', date: '2026-11-17', text: 'Ayesha Siddiqui posted an announcement to Grade 6 A', href: '/announcements' },
      { id: 'ac-4', date: '2026-11-16', text: 'Parent consultation evening published', href: '/announcements' },
      { id: 'ac-5', date: '2026-11-11', text: 'November check results entered', href: '/assessments' },
    ],
  }
}
