import type { Enquiry, Student, TutorData, TutorSession } from '@/types'
import { chaptersFor } from './tutor-content'

export const PILOT_SIZE = 50

const enquiry = (
  id: string,
  parent: string,
  child: string,
  grade: number,
  source: Enquiry['source'],
  language: Enquiry['language'],
  stage: Enquiry['stage'],
  createdOn: string,
  note: string,
  followUpOn?: string,
  followUps = 0,
): Enquiry => ({
  id,
  parent,
  child,
  grade,
  source,
  language,
  stage,
  createdOn,
  note,
  followUpOn,
  followUps,
  phone: `0300 000 07${id.slice(-2)}`,
})

export function createExtras(students: Student[]): { enquiries: Enquiry[]; tutor: TutorData } {
  // Take pupils from each class in turn so the pilot covers Grades 1 to 8.
  const byClass = new Map<string, Student[]>()
  for (const s of students) byClass.set(s.classId, [...(byClass.get(s.classId) ?? []), s])
  const queue: Student[] = []
  for (let i = 0; queue.length < students.length; i++) for (const list of byClass.values()) if (list[i]) queue.push(list[i]!)
  const pilot = queue.slice(0, PILOT_SIZE).map((s) => s.id)
  // A few families have not replied yet. Ibrahim is one, so consent can be given live.
  const waiting = new Set(['s-ibrahim', pilot[13], pilot[29], pilot[41]])
  const consent = Object.fromEntries(pilot.filter((id) => !waiting.has(id)).map((id) => [id, '2026-11-02']))

  const sessions: TutorSession[] = []
  pilot.forEach((studentId, i) => {
    if (!consent[studentId]) return
    const student = students.find((s) => s.id === studentId)!
    chaptersFor(student.classId).forEach((chapter, c) => {
      if ((i + c) % 4 === 3) return
      const hard = chapter.subjectId === 'math' ? 1 : 0
      sessions.push({
        id: `ts-${studentId}-${chapter.id}`,
        studentId,
        chapterId: chapter.id,
        date: `2026-11-${String(4 + ((i + c * 3) % 14)).padStart(2, '0')}`,
        total: 6,
        correct: Math.max(1, Math.min(6, 5 - hard * (1 + (i % 3)) + (i % 2))),
        hints: (i + c) % 3,
      })
    })
  })

  return {
    enquiries: [
      enquiry(
        'en-01',
        'Nasreen Akhtar',
        'Ali Akhtar',
        1,
        'WhatsApp',
        'ur',
        'New',
        '2026-11-18',
        'Asked about Grade 1 fee and timings.',
        '2026-11-19',
      ),
      enquiry('en-02', 'Kashif Raza', 'Hania Raza', 4, 'Website', 'en', 'New', '2026-11-17', 'Wants transport details.', '2026-11-18'),
      enquiry(
        'en-03',
        'Shabana Mir',
        'Sufyan Mir',
        6,
        'WhatsApp',
        'ur',
        'Contacted',
        '2026-11-14',
        'Moving from another school mid-year.',
        '2026-11-18',
        1,
      ),
      enquiry(
        'en-04',
        'Owais Siddiqi',
        'Areej Siddiqi',
        2,
        'Website',
        'en',
        'Visit booked',
        '2026-11-12',
        'Visit on Saturday 21 November.',
      ),
      enquiry(
        'en-05',
        'Rukhsana Bibi',
        'Hammad Ali',
        8,
        'Walk-in',
        'ur',
        'Contacted',
        '2026-11-10',
        'Asked about board exam preparation.',
        '2026-11-17',
        2,
      ),
      enquiry('en-06', 'Adeel Hashmi', 'Zimal Hashmi', 3, 'WhatsApp', 'en', 'Enrolled', '2026-11-03', 'Admission fee paid at the office.'),
      enquiry(
        'en-07',
        'Farzana Noor',
        'Ahad Noor',
        5,
        'Website',
        'en',
        'Not proceeding',
        '2026-11-02',
        'Family is relocating.',
        undefined,
        3,
      ),
    ],
    tutor: {
      pilot,
      consent,
      off: [],
      sessions,
      flags: [
        {
          id: 'fl-1',
          studentId: pilot[5]!,
          date: '2026-11-16',
          text: 'Asked the tutor about something outside the syllabus (online games).',
          reviewed: false,
        },
      ],
    },
  }
}
