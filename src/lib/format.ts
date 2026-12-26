import type { Settings } from '@/types'

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`)
export function formatDate(iso: string, s: Pick<Settings, 'dateFormat' | 'locale'>): string {
  const [y = '', m = '', d = ''] = iso.split('-')
  if (s.dateFormat === 'DD/MM/YYYY') return `${d}/${m}/${y}`
  if (s.dateFormat === 'MM/DD/YYYY') return `${m}/${d}/${y}`
  if (s.dateFormat === 'YYYY-MM-DD') return iso
  return new Intl.DateTimeFormat(s.locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(utc(iso))
}
export const dayName = (iso: string, locale: string, style: 'short' | 'long' = 'long') =>
  new Intl.DateTimeFormat(locale, { weekday: style, timeZone: 'UTC' }).format(utc(iso))
export const shortDate = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(utc(iso))
export const money = (value: number, s: Pick<Settings, 'currency' | 'locale'>) =>
  new Intl.NumberFormat(s.locale, { style: 'currency', currency: s.currency, maximumFractionDigits: 0 }).format(value)
export const pct = (value: number | null, digits = 0) => (value === null ? '–' : `${value.toFixed(digits)}%`)
export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`
