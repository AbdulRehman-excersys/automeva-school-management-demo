import type { GradingScale } from '@/types'
import { gradeLabel } from './selectors'

/** '' means no result; anything outside 0..max or not a whole number is 'invalid'. */
export function parseMark(raw: string, max: number): number | null | 'invalid' {
  const text = raw.trim()
  if (!text) return null
  if (!/^\d+$/.test(text)) return 'invalid'
  const n = Number(text)
  return n <= max ? n : 'invalid'
}

export function distribution(scores: number[], scale: GradingScale | undefined) {
  const labels = scale?.bands.length
    ? [...scale.bands].sort((a, b) => b.min - a.min).map((b) => b.label)
    : ['90–100', '70–89', '50–69', '0–49']
  const bucket = (p: number) =>
    scale?.bands.length
      ? gradeLabel(p, scale)
      : Math.round(p) >= 90
        ? '90–100'
        : Math.round(p) >= 70
          ? '70–89'
          : Math.round(p) >= 50
            ? '50–69'
            : '0–49'
  return labels.map((name) => ({ name, value: scores.filter((s) => bucket(s) === name).length }))
}
