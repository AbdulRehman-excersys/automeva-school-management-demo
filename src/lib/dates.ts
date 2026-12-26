/** The demo runs on a fixed school day so every presentation looks the same. */
export const TODAY = '2026-11-18'
export const DEMO_TIME = '10:45'

export const addDays = (iso: string, days: number): string => {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
export const weekday = (iso: string): number => new Date(`${iso}T00:00:00Z`).getUTCDay()
export const startOfWeek = (iso: string): string => addDays(iso, -((weekday(iso) + 6) % 7))
export const datesBetween = (from: string, to: string): string[] => {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}
