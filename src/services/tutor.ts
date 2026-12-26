import type { SchoolData } from '@/types'
import { CHAPTERS, type Lang, type TutorQuestion } from '@/data/tutor-content'

/** Move up after a right answer, down after a wrong one. */
export const nextLevel = (level: number, correct: boolean) => Math.max(1, Math.min(3, level + (correct ? 1 : -1))) as 1 | 2 | 3

export function pickQuestion(questions: TutorQuestion[], level: number, asked: number[]): number | null {
  const open = questions.map((_, i) => i).filter((i) => !asked.includes(i))
  if (!open.length) return null
  return open.sort((a, b) => Math.abs(questions[a]!.level - level) - Math.abs(questions[b]!.level - level))[0]!
}

export interface Reply {
  text: string
  /** Set when a message should be shown to the teacher. */
  flag?: string
}

const BLOCKED = /\b(kill|suicide|hurt myself|die|weapon|gun|drug|sex|porn|hate)\b|خودکشی|مار دوں|مرنا/i
const OFF_TOPIC = /\b(game|pubg|tiktok|youtube|movie|song|cricket score|facebook|instagram|boyfriend|girlfriend)\b|گیم|فلم|گانا/i
const WANTS_ANSWER = /just (tell|give)|give me the answer|what is the answer|answer please|جواب بتا|جواب دے/i

interface Problem {
  answer: number
  hints: Record<Lang, string[]>
}

/** Recognises simple equations and sums, and returns hints that stop short of the answer. */
export function parseProblem(input: string): Problem | null {
  const s = input.replace(/\s+/g, '').replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/')
  const eq = s.match(/(\d*)x([+-]\d+)?=(-?\d+)/i)
  if (eq) {
    const a = Number(eq[1] || 1)
    const b = Number(eq[2] ?? 0)
    const c = Number(eq[3])
    const move =
      b === 0
        ? null
        : b > 0
          ? { en: `subtract ${b} from both sides`, ur: `دونوں طرف سے ${b} نکالیں` }
          : { en: `add ${-b} to both sides`, ur: `دونوں طرف ${-b} جمع کریں` }
    return {
      answer: (c - b) / a,
      hints: {
        en: [
          'Your goal is to get x on its own. What is being done to x?',
          move ? `First, ${move.en}. What is left on each side?` : `x is multiplied by ${a}. What is the opposite of multiplying?`,
          a === 1 ? 'Now work out the right-hand side yourself.' : `Then divide both sides by ${a}. Tell me what you get for x.`,
        ],
        ur: [
          'آپ کا مقصد x کو اکیلا کرنا ہے۔ x کے ساتھ کیا ہو رہا ہے؟',
          move ? `پہلے ${move.ur}۔ اب دونوں طرف کیا بچا؟` : `x کو ${a} سے ضرب دی گئی ہے۔ ضرب کا الٹ کیا ہے؟`,
          a === 1 ? 'اب دائیں طرف کا حساب خود کریں۔' : `پھر دونوں طرف ${a} پر تقسیم کریں۔ بتائیں x کیا آیا؟`,
        ],
      },
    }
  }
  const sum = s.match(/^\D*(\d+)([+\-*/])(\d+)\D*$/)
  if (sum) {
    const a = Number(sum[1])
    const b = Number(sum[3])
    const op = sum[2] as '+' | '-' | '*' | '/'
    if (op === '/' && b === 0) return null
    const answer = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b
    const tens = Math.floor(b / 10) * 10
    const en = {
      '+': [
        `Start at ${a} and count on.`,
        tens ? `Split ${b} into ${tens} and ${b - tens}. Add the tens first.` : 'Use your fingers or draw dots.',
      ],
      '-': [
        `Start at ${a} and count back.`,
        tens ? `Split ${b} into ${tens} and ${b - tens}. Take away the tens first.` : 'Draw the dots, then cross some out.',
      ],
      '*': [`${a} × ${b} means ${a} groups of ${b}.`, `Try adding ${b} again and again, ${a} times.`],
      '/': [`Share ${a} into ${b} equal groups.`, `Ask yourself: ${b} times what makes ${a}?`],
    }[op]
    const ur = {
      '+': [
        `${a} سے شروع کریں اور آگے گنیں۔`,
        tens ? `${b} کو ${tens} اور ${b - tens} میں توڑیں۔ پہلے دہائیاں جمع کریں۔` : 'انگلیوں پر گنیں یا نقطے بنائیں۔',
      ],
      '-': [
        `${a} سے شروع کریں اور پیچھے گنیں۔`,
        tens ? `${b} کو ${tens} اور ${b - tens} میں توڑیں۔ پہلے دہائیاں نکالیں۔` : 'نقطے بنائیں اور کچھ کاٹ دیں۔',
      ],
      '*': [`${a} × ${b} کا مطلب ہے ${b} کے ${a} گروہ۔`, `${b} کو ${a} بار جمع کر کے دیکھیں۔`],
      '/': [`${a} کو ${b} برابر گروہوں میں بانٹیں۔`, `سوچیں: ${b} کو کس سے ضرب دیں کہ ${a} بنے؟`],
    }[op]
    return {
      answer,
      hints: { en: [...en, 'Now tell me your answer and I will check it.'], ur: [...ur, 'اب اپنا جواب بتائیں، میں جانچوں گا۔'] },
    }
  }
  return null
}

export interface Help {
  problem: Problem | null
  hint: number
  hintsUsed: number
}
export const newHelp = (): Help => ({ problem: null, hint: 0, hintsUsed: 0 })

const say = (lang: Lang, en: string, ur: string) => (lang === 'en' ? en : ur)

/** Rule-based homework helper. It guides towards the answer and never states it. */
export function helpReply(message: string, state: Help, lang: Lang): { reply: Reply; state: Help } {
  const keep = (text: string, flag?: string) => ({ reply: { text, flag }, state })
  if (BLOCKED.test(message))
    return keep(
      say(
        lang,
        'I can’t talk about that here. If something is worrying you, please tell your teacher or a parent today. I have let your teacher know.',
        'میں اس پر یہاں بات نہیں کر سکتا۔ اگر کوئی بات آپ کو پریشان کر رہی ہے تو آج ہی اپنے استاد یا والدین کو بتائیں۔ میں نے آپ کے استاد کو اطلاع دے دی ہے۔',
      ),
      'Sent a message that needs an adult to check.',
    )
  if (OFF_TOPIC.test(message))
    return keep(
      say(
        lang,
        'I only help with your school work. Type a sum or an equation from your homework.',
        'میں صرف پڑھائی میں مدد کرتا ہوں۔ اپنے ہوم ورک کا کوئی سوال لکھیں۔',
      ),
      'Asked about something outside the syllabus.',
    )

  const parsed = parseProblem(message)
  if (parsed)
    return {
      reply: { text: say(lang, 'Let’s solve it together. ', 'آئیں مل کر حل کریں۔ ') + parsed.hints[lang][0] },
      state: { problem: parsed, hint: 1, hintsUsed: state.hintsUsed + 1 },
    }
  const { problem } = state
  if (!problem)
    return keep(
      say(lang, 'Type the question as numbers, for example 3x + 5 = 20 or 24 + 18.', 'سوال اعداد میں لکھیں، مثلاً 3x + 5 = 20 یا 24 + 18۔'),
    )

  const guess = message.replace(/\s/g, '').match(/^(?:x=)?(-?\d+(?:\.\d+)?)$/i)
  if (guess && !WANTS_ANSWER.test(message)) {
    if (Math.abs(Number(guess[1]) - problem.answer) < 1e-9)
      return {
        reply: {
          text: say(
            lang,
            'Correct, well done! You worked it out yourself. Send the next one.',
            'بالکل درست، شاباش! آپ نے خود حل کیا۔ اگلا سوال بھیجیں۔',
          ),
        },
        state: { ...state, problem: null, hint: 0 },
      }
    const i = Math.min(state.hint, problem.hints[lang].length - 1)
    return {
      reply: { text: say(lang, 'Not yet. ', 'ابھی نہیں۔ ') + problem.hints[lang][i] },
      state: { ...state, hint: i + 1, hintsUsed: state.hintsUsed + 1 },
    }
  }
  const i = Math.min(state.hint, problem.hints[lang].length - 1)
  const lead = WANTS_ANSWER.test(message)
    ? say(lang, 'I won’t give the answer away, but here is the next step. ', 'میں جواب نہیں بتاؤں گا، مگر اگلا قدم یہ ہے۔ ')
    : ''
  return { reply: { text: lead + problem.hints[lang][i] }, state: { ...state, hint: i + 1, hintsUsed: state.hintsUsed + 1 } }
}

export function tutorStats(data: SchoolData, studentIds: string[]) {
  const ids = new Set(studentIds)
  const sessions = data.tutor.sessions.filter((s) => ids.has(s.studentId))
  const total = sessions.reduce((t, s) => t + s.total, 0)
  const correct = sessions.reduce((t, s) => t + s.correct, 0)
  const topics = CHAPTERS.flatMap((c) => {
    const mine = sessions.filter((s) => s.chapterId === c.id)
    const n = mine.reduce((t, s) => t + s.total, 0)
    return n
      ? [{ chapter: c, students: new Set(mine.map((s) => s.studentId)).size, score: (mine.reduce((t, s) => t + s.correct, 0) / n) * 100 }]
      : []
  }).sort((a, b) => a.score - b.score)
  return {
    sessions: sessions.length,
    questions: total,
    accuracy: total ? (correct / total) * 100 : null,
    active: new Set(sessions.map((s) => s.studentId)).size,
    hints: sessions.reduce((t, s) => t + s.hints, 0),
    topics,
  }
}
