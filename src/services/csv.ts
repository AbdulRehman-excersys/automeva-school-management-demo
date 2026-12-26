import type { SchoolData } from '@/types'
import { className } from './selectors'

export const TEMPLATE = 'first_name,last_name,class,guardian_name,guardian_phone\nBisma,Qadir,Grade 6 A,Saima Qadir,0300 000 0901\n'

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (ch !== '\r') cell += ch
  }
  if (cell || row.length) rows.push([...row, cell])
  return rows.filter((r) => r.some((c) => c.trim()))
}

export interface ImportRow {
  line: number
  firstName: string
  lastName: string
  classId: string
  guardian: string
  phone: string
  error?: string
}

export function readStudents(data: SchoolData, text: string): ImportRow[] {
  const [head, ...rows] = parseCsv(text.replace(/^\uFEFF/, ''))
  const need = TEMPLATE.split('\n')[0]!.split(',')
  if (!head || need.some((n, i) => head[i]?.trim().toLowerCase() !== n))
    return [
      { line: 1, firstName: '', lastName: '', classId: '', guardian: '', phone: '', error: `The first line must be: ${need.join(', ')}` },
    ]
  const seen = new Set(data.students.map((s) => `${s.firstName} ${s.lastName}|${s.classId}`.toLowerCase()))
  return rows.map((r, i) => {
    const [firstName = '', lastName = '', cls = '', guardian = '', phone = ''] = r.map((c) => c.trim())
    const classId = data.classes.find((c) => className(data, c.id).toLowerCase() === cls.toLowerCase())?.id ?? ''
    const key = `${firstName} ${lastName}|${classId}`.toLowerCase()
    const error =
      !firstName || !lastName
        ? 'Name is missing'
        : !classId
          ? `No class called “${cls}”`
          : !guardian
            ? 'Guardian is missing'
            : seen.has(key)
              ? 'Already on the register'
              : undefined
    seen.add(key)
    return { line: i + 2, firstName, lastName, classId, guardian, phone, error }
  })
}
