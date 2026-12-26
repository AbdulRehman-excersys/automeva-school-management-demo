'use client'
import { useStore } from '@/store'
import { TODAY, addDays, startOfWeek, weekday } from '@/lib/dates'
import { dayName } from '@/lib/format'
import { className, subjectName, teacherName } from '@/services/selectors'
import type { Slot } from '@/services/timetable'
import { cn } from '@/lib/utils'

/** Period-by-day grid on wide screens; a list per day on narrow ones. */
export function WeekGrid({
  slots,
  show,
  days,
  onSelect,
}: {
  slots: Slot[]
  show: 'teacher' | 'class'
  days?: number[]
  onSelect?: (s: Slot) => void
}) {
  const data = useStore((s) => s.data)
  const cols = days ?? data.settings.workingDays
  const monday = startOfWeek(TODAY)
  const label = (d: number) => dayName(addDays(monday, (d + 6) % 7), data.settings.locale, cols.length > 1 ? 'short' : 'long')
  const cell = (s: Slot | undefined) => {
    if (!s?.subjectId) return <span className="block px-2 py-1.5 text-xs text-muted">{s ? 'Study period' : 'Free'}</span>
    const content = (
      <>
        <span className="block truncate text-[13px] font-semibold">
          {show === 'class' ? className(data, s.classId) : subjectName(data, s.subjectId)}
        </span>
        <span className="block truncate text-xs text-muted">
          {show === 'class' ? subjectName(data, s.subjectId) : teacherName(data, s.teacherId ?? '')}, {s.room}
        </span>
      </>
    )
    const style = 'block w-full rounded-sm border-l-[3px] border-brand bg-brand-soft px-2 py-1.5 text-left'
    return onSelect ? (
      <button className={cn(style, 'transition-colors hover:brightness-95')} onClick={() => onSelect(s)}>
        {content}
      </button>
    ) : (
      <span className={style}>{content}</span>
    )
  }
  const at = (d: number, p: string) => slots.find((s) => s.day === d && s.period.id === p)
  return (
    <>
      <table className={cn('w-full table-fixed border-separate border-spacing-1', cols.length > 1 && 'max-md:hidden')}>
        <thead>
          <tr>
            <th className="w-24 text-left text-xs font-medium text-muted">Time</th>
            {cols.map((d) => (
              <th key={d} scope="col" className={cn('text-left text-xs font-semibold', d === weekday(TODAY) ? 'text-brand' : 'text-muted')}>
                {label(d)}
                {d === weekday(TODAY) && ' (today)'}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.settings.periods.map((p) => (
            <tr key={p.id}>
              <th scope="row" className="text-left align-top text-xs font-normal tabular-nums text-muted">
                {p.start}
                <br />
                {p.end}
              </th>
              {cols.map((d) => (
                <td key={d} className="min-w-0 align-top">
                  {cell(at(d, p.id))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {cols.length > 1 && (
        <div className="space-y-3 md:hidden">
          {cols.map((d) => (
            <details key={d} open={d === weekday(TODAY)} className="rounded-md border border-line p-2">
              <summary className="text-sm font-semibold">
                {label(d)}
                {d === weekday(TODAY) && ' (today)'}
              </summary>
              <ul className="mt-2 space-y-1">
                {data.settings.periods.map((p) => (
                  <li key={p.id} className="flex gap-2">
                    <span className="w-12 shrink-0 pt-1.5 text-xs tabular-nums text-muted">{p.start}</span>
                    <div className="min-w-0 flex-1">{cell(at(d, p.id))}</div>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      )}
    </>
  )
}
