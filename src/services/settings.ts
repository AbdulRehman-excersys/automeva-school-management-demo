import type { Period } from '@/types'

export function periodError(periods: Period[]): string | null {
  if (periods.some((p) => !p.label.trim() || !p.start || !p.end)) return 'Every period needs a name, start and end time.'
  if (periods.some((p) => p.end <= p.start)) return 'Each period must end after it starts.'
  if (periods.some((p, i) => i > 0 && p.start < periods[i - 1]!.end)) return 'Periods must be in order and must not overlap.'
  return null
}
