import type { Lang } from '@/data/tutor-content'

export interface Draft {
  step: 'idle' | 'child' | 'grade' | 'parent' | 'phone'
  child?: string
  grade?: number
  parent?: string
}
export interface Lead {
  child: string
  grade: number
  parent: string
  phone: string
}
export interface BotTurn {
  text: string
  draft: Draft
  lead?: Lead
}

const say = (lang: Lang, en: string, ur: string) => (lang === 'en' ? en : ur)

export const QUICK: Record<Lang, string[]> = {
  en: ['Fees', 'School timings', 'Documents needed', 'Apply for admission', 'Talk to the office'],
  ur: ['فیس', 'اسکول کے اوقات', 'ضروری دستاویزات', 'داخلہ', 'دفتر سے بات'],
}
export const greeting = (lang: Lang, school: string, hello = 'Assalam-o-alaikum!') =>
  say(
    lang,
    `${hello} This is the ${school} admissions assistant. How can I help?`,
    `السلام علیکم! یہ ${school} کا داخلہ اسسٹنٹ ہے۔ میں آپ کی کیا مدد کروں؟`,
  )

export interface SchoolFacts {
  tuition: string
  timings: string
  /** What to bring, in English. Defaults to the Pakistan list. */
  documents?: string
}

/** Scripted admissions bot. Answers come from school facts; anything else goes to a person. */
export function botReply(input: string, draft: Draft, lang: Lang, facts: SchoolFacts): BotTurn {
  const text = input.trim()
  const q = text.toLowerCase()
  const idle: Draft = { step: 'idle' }
  if (/^(cancel|stop)$|منسوخ/.test(q))
    return { text: say(lang, 'No problem. Ask me anything else.', 'کوئی بات نہیں۔ کچھ اور پوچھیں۔'), draft: idle }

  if (draft.step === 'child')
    return {
      text: say(
        lang,
        `Thank you. Which grade is ${text} applying for (1 to 12)?`,
        `شکریہ۔ ${text} کس جماعت میں داخلہ لینا چاہتے ہیں (1 سے 12)؟`,
      ),
      draft: { ...draft, child: text, step: 'grade' },
    }
  if (draft.step === 'grade') {
    const grade = Number(q.match(/\d+/)?.[0])
    if (!(grade >= 1 && grade <= 12))
      return {
        text: say(lang, 'We take Grades 1 to 12. Please type a number.', 'ہمارے ہاں جماعت 1 سے 12 تک ہے۔ براہ کرم نمبر لکھیں۔'),
        draft,
      }
    return { text: say(lang, 'What is your name?', 'آپ کا نام کیا ہے؟'), draft: { ...draft, grade, step: 'parent' } }
  }
  if (draft.step === 'parent')
    return {
      text: say(lang, 'Which phone number should we use?', 'ہم کس فون نمبر پر رابطہ کریں؟'),
      draft: { ...draft, parent: text, step: 'phone' },
    }
  if (draft.step === 'phone') {
    if (text.replace(/\D/g, '').length < 10)
      return { text: say(lang, 'That number looks short. Please type it again.', 'یہ نمبر مختصر لگتا ہے۔ دوبارہ لکھیں۔'), draft }
    return {
      text: say(
        lang,
        'Your enquiry is recorded. The office will contact you to arrange a visit.',
        'آپ کی درخواست درج ہو گئی ہے۔ دفتر آپ سے ملاقات طے کرنے کے لیے رابطہ کرے گا۔',
      ),
      draft: idle,
      lead: { child: draft.child!, grade: draft.grade!, parent: draft.parent!, phone: text },
    }
  }
  if (/apply|admission|admit|داخلہ/.test(q))
    return { text: say(lang, 'Great. What is your child’s name?', 'بہت خوب۔ بچے کا نام کیا ہے؟'), draft: { step: 'child' } }
  if (/fee|charges|فیس/.test(q))
    return {
      text: say(
        lang,
        `Monthly tuition is ${facts.tuition} in this sample. Transport and activities are charged separately.`,
        `اس نمونے میں ماہانہ فیس ${facts.tuition} ہے۔ ٹرانسپورٹ اور سرگرمیوں کی فیس الگ ہے۔`,
      ),
      draft,
    }
  if (/time|timing|hours|اوقات|وقت/.test(q))
    return { text: say(lang, `School runs ${facts.timings}, Monday to Friday.`, `اسکول پیر سے جمعہ، ${facts.timings} تک کھلتا ہے۔`), draft }
  if (/document|paper|دستاویز|کاغذ/.test(q))
    return {
      text: say(
        lang,
        `Please bring ${facts.documents ?? 'the child’s B-Form, a parent’s CNIC copy, two photographs and the last report card'}.`,
        'بچے کا ب فارم، والدین کے شناختی کارڈ کی کاپی، دو تصاویر اور پچھلا رزلٹ کارڈ ساتھ لائیں۔',
      ),
      draft,
    }
  return {
    text: say(
      lang,
      'I don’t have that answer. A member of the office team will reply to you.',
      'اس کا جواب میرے پاس نہیں۔ دفتر کا عملہ آپ کو جواب دے گا۔',
    ),
    draft,
  }
}

/** Meta's WhatsApp service-message estimate. Rates change; confirm on Meta's rate card. */
export const WA = { freePerMonth: 1000, usdPerMessage: 0.015, pkrPerUsd: 280 }
export function whatsappCost(enquiries: number, repliesEach: number) {
  const messages = enquiries * repliesEach
  return Math.round(Math.max(0, messages - WA.freePerMonth) * WA.usdPerMessage * WA.pkrPerUsd)
}
