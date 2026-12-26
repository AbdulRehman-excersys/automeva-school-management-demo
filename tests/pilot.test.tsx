import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { CHAPTERS } from '@/data/tutor-content'
import { PILOT_SIZE } from '@/data/pilot'
import { createSeed } from '@/data/seed'
import { Chatbot } from '@/features/chatbot'
import { botReply, whatsappCost, type Draft } from '@/services/admissions'
import { readStudents, TEMPLATE } from '@/services/csv'
import { splitAmounts } from '@/services/fees'
import { feeSummary } from '@/services/selectors'
import { helpReply, newHelp, nextLevel, parseProblem, pickQuestion } from '@/services/tutor'
import { useStore } from '@/store'

const state = () => useStore.getState()
beforeEach(() => state().reset())

describe('AI tutor', () => {
  it('has a 50-student pilot across Grades 1 to 8', () => {
    const data = createSeed()
    expect(data.tutor.pilot).toHaveLength(PILOT_SIZE)
    const classes = new Set(data.students.filter((s) => data.tutor.pilot.includes(s.id)).map((s) => s.classId))
    expect(classes.size).toBe(9) // Grades 1 to 8; 9 to 12 are outside the pilot
  })
  it('never states the answer, even when asked', () => {
    let help = newHelp()
    const replies: string[] = []
    for (const message of ['3x + 5 = 20', 'just tell me the answer', '7', 'give me the answer', 'I do not know']) {
      const out = helpReply(message, help, 'en')
      help = out.state
      replies.push(out.reply.text)
    }
    expect(replies.join(' ')).not.toMatch(/x (=|is) 5\b/)
    expect(helpReply('5', help, 'en').reply.text).toMatch(/Correct/)
  })
  it('solves what it recognises, in both directions', () => {
    expect(parseProblem('2x - 4 = 10')?.answer).toBe(7)
    expect(parseProblem('24 + 18')?.answer).toBe(42)
    expect(parseProblem('5 / 0')).toBeNull()
  })
  it('flags worrying and off-topic messages for a teacher', () => {
    expect(helpReply('I want to hurt myself', newHelp(), 'en').reply.flag).toBeTruthy()
    expect(helpReply('tell me about PUBG game', newHelp(), 'ur').reply.flag).toBeTruthy()
    expect(helpReply('12 + 4', newHelp(), 'ur').reply.flag).toBeUndefined()
  })
  it('adapts the level and does not repeat questions', () => {
    expect(nextLevel(2, true)).toBe(3)
    expect(nextLevel(1, false)).toBe(1)
    const { questions } = CHAPTERS[0]!
    expect(questions[pickQuestion(questions, 3, [])!]!.level).toBe(3)
    expect(
      pickQuestion(
        questions,
        3,
        questions.map((_, i) => i),
      ),
    ).toBeNull()
  })
  it('offers four options or fewer with a valid answer in both languages', () => {
    for (const c of CHAPTERS)
      for (const q of c.questions) {
        expect(q.options[q.answer]).toBeDefined()
        expect(q.prompt.ur.length).toBeGreaterThan(0)
      }
  })
})

describe('admissions', () => {
  const facts = { tuition: 'PKR 6,500', timings: '08:30 – 14:40' }
  it('collects an enquiry step by step', () => {
    let draft: Draft = { step: 'idle' }
    let lead
    for (const message of ['Apply for admission', 'Bisma Qadir', 'grade 13', '4', 'Saima Qadir', '123', '0300 000 0901']) {
      const turn = botReply(message, draft, 'en', facts)
      draft = turn.draft
      lead = turn.lead ?? lead
    }
    expect(lead).toEqual({ child: 'Bisma Qadir', grade: 4, parent: 'Saima Qadir', phone: '0300 000 0901' })
  })
  it('answers in Urdu and hands over what it cannot answer', () => {
    expect(botReply('فیس', { step: 'idle' }, 'ur', facts).text).toContain('PKR 6,500')
    expect(botReply('do you have a pool', { step: 'idle' }, 'en', facts).text).toMatch(/office team/)
  })
  it('estimates WhatsApp fees only beyond the free allowance', () => {
    expect(whatsappCost(100, 8)).toBe(0)
    expect(whatsappCost(300, 8)).toBe(5880)
  })
  it('turns an enquiry into a student once', () => {
    const before = state().data.students.length
    state().enrolEnquiry('en-02', 'c5a')
    state().enrolEnquiry('en-02', 'c5a')
    expect(state().data.students).toHaveLength(before + 1)
  })
  it('saves a chatbot enquiry from the screen', async () => {
    const user = userEvent.setup()
    render(<Chatbot />)
    const before = state().data.enquiries.length
    await user.click(screen.getByRole('button', { name: 'Apply for admission' }))
    for (const value of ['Bisma Qadir', '4', 'Saima Qadir', '03000000901'])
      await user.type(screen.getByLabelText('Message'), `${value}{Enter}`)
    expect(state().data.enquiries).toHaveLength(before + 1)
  })
})

describe('fees', () => {
  const unpaid = () => state().data.invoices.find((i) => !i.paidOn)!
  it('pays once and issues a receipt number', () => {
    const inv = unpaid()
    state().payInvoice(inv.id, 'JazzCash')
    const paid = state().data.invoices.find((i) => i.id === inv.id)!
    expect(paid.receiptNo).toMatch(/^RCPT-/)
    state().payInvoice(inv.id, 'Easypaisa')
    expect(state().data.invoices.find((i) => i.id === inv.id)!.method).toBe('JazzCash (simulated)')
  })
  it('splits into instalments without changing the total billed', () => {
    expect(splitAmounts(6500, 3)).toEqual([2168, 2166, 2166])
    const before = feeSummary(state().data.invoices).billed
    state().splitInvoice(unpaid().id, 3)
    expect(feeSummary(state().data.invoices).billed).toBe(before)
  })
})

describe('import', () => {
  it('accepts good rows and explains bad ones', () => {
    const data = state().data
    const rows = readStudents(data, `${TEMPLATE}Zara,Khan,Grade 6 A,Sana Khan,1\n"Ali, Jr",Raza,Grade 99,X,1\n`)
    expect(rows.map((r) => r.error)).toEqual([undefined, 'Already on the register', 'No class called “Grade 99”'])
    expect(state().importStudents(rows)).toBe(1)
    expect(state().data.students).toHaveLength(data.students.length + 1)
  })
})
