import { describe, expect, it } from 'vitest'
import { createSeed, DEMO } from '@/data/seed'
import { canAccess } from '@/lib/permissions'
import { rewards } from '@/services/rewards'

describe('sample schools', () => {
  it.each(['us', 'eu'] as const)('leaves nothing Pakistani in the %s school', (region) => {
    const data = createSeed(region)
    const text = JSON.stringify({ ...data, lessons: [], quizzes: [], resources: [] })
    expect(text).not.toMatch(/Pakistan sample|internationalschool|Khan|Siddiqui|0300 000|PKR|JazzCash|1Bill|Asia\/Karachi|"ur"/i)
    expect(data.students.find((s) => s.id === DEMO.studentId)?.firstName).toBe(region === 'us' ? 'Zoe' : 'Clara')
    expect(data.settings.currency).toBe(region === 'us' ? 'USD' : 'EUR')
    expect(canAccess('admin', '/pilot', region)).toBe(false)
  })
  it('keeps the same records in every version', () => {
    const [pk, us] = [createSeed('pk'), createSeed('us')]
    expect(us.students.map((s) => s.id)).toEqual(pk.students.map((s) => s.id))
    expect(us.invoices.filter((i) => i.paidOn)).toHaveLength(pk.invoices.filter((i) => i.paidOn).length)
    expect(new Set(us.students.map((s) => `${s.firstName} ${s.lastName}`)).size).toBe(us.students.length)
  })
  it('works out student points from school records', () => {
    const game = rewards(createSeed(), DEMO.studentId)
    expect(game.xp).toBeGreaterThan(0)
    expect(game.toNext).toBeLessThan(100)
  })
})
