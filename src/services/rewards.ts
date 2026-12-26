import type { SchoolData } from '@/types'

export interface Rewards {
  xp: number
  level: number
  /** Progress through the current level, 0 to 100. */
  toNext: number
  streak: number
  badges: { name: string; how: string; earned: boolean }[]
}

const LEVEL = 250

/** Points and badges worked out from records the school already holds. */
export function rewards(data: SchoolData, studentId: string): Rewards {
  const lessons = data.completed[studentId]?.length ?? 0
  const work = data.submissions.filter((s) => s.studentId === studentId).length
  const quizzes = data.attempts.filter((a) => a.studentId === studentId)
  const tutor = data.tutor.sessions.filter((s) => s.studentId === studentId)
  const xp = lessons * 20 + work * 30 + quizzes.reduce((t, a) => t + a.score * 10, 0) + tutor.reduce((t, s) => t + s.correct * 5, 0)
  let streak = 0
  for (const day of Object.keys(data.attendance).sort().reverse()) {
    const status = data.attendance[day]?.[studentId]
    if (!status) continue
    if (status === 'absent') break
    streak += 1
  }
  return {
    xp,
    level: Math.floor(xp / LEVEL) + 1,
    toNext: ((xp % LEVEL) / LEVEL) * 100,
    streak,
    badges: [
      { name: 'Perfect quiz', how: 'Score full marks on a quiz', earned: quizzes.some((a) => a.score === a.total) },
      { name: 'Ten-day streak', how: 'Ten school days in a row', earned: streak >= 10 },
      { name: 'Lesson explorer', how: 'Finish five lessons', earned: lessons >= 5 },
      { name: 'Practice pro', how: 'Three tutor practice rounds', earned: tutor.length >= 3 },
      { name: 'Level 10', how: 'Earn 2,250 points', earned: xp >= 9 * LEVEL },
    ],
  }
}
