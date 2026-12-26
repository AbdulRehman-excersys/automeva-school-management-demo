'use client'
import { useStore } from '@/store'
import { DEMO_TIME, TODAY } from '@/lib/dates'
import { buildTimetable, slotsOn, type Slot } from '@/services/timetable'
import { className, subjectName, teacherName } from '@/services/selectors'
import { cn } from '@/lib/utils'
import { LinkButton } from '@/components/ui/basics'

/** The school day as a bell-schedule strip: done, on now, still to come. */
export function DayRibbon({ classId, teacherId }: { classId?: string; teacherId?: string }) {
  const data = useStore((s) => s.data)
  const slots = slotsOn(buildTimetable(data), TODAY)
  const describe = (s: Slot | undefined, periodId: string) => {
    if (classId)
      return {
        main: s?.subjectId ? subjectName(data, s.subjectId) : 'Study period',
        sub: s?.teacherId ? `${teacherName(data, s.teacherId)}, ${s.room}` : '',
      }
    if (teacherId)
      return {
        main: s?.subjectId ? className(data, s.classId) : 'Free',
        sub: s ? `${subjectName(data, s.subjectId ?? '')}, ${s.room}` : '',
      }
    const count = slots.filter((x) => x.period.id === periodId && x.subjectId).length
    return { main: `${count} lessons`, sub: `${data.classes.length} classes` }
  }
  return (
    <section aria-label="Today's school day" className="animate-enter rounded-lg bg-night p-3 text-white">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold">Today’s school day, {DEMO_TIME}</h2>
        <LinkButton href="/timetable" variant="ghost" size="sm" className="h-7 text-white hover:bg-white/10">
          Open timetable
        </LinkButton>
      </div>
      <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 xl:grid-cols-6">
        {data.settings.periods.map((p) => {
          const slot = slots.find((s) => s.period.id === p.id && (classId ? s.classId === classId : s.teacherId === teacherId))
          const { main, sub } = describe(slot, p.id)
          const now = p.start <= DEMO_TIME && DEMO_TIME < p.end
          const done = p.end <= DEMO_TIME
          return (
            <li
              key={p.id}
              aria-current={now ? 'time' : undefined}
              className={cn(
                'min-w-0 rounded-md border-t-[3px] px-2.5 py-2',
                now
                  ? 'border-marigold bg-white text-[#171a2e]'
                  : done
                    ? 'border-white/20 bg-white/5 text-white/60'
                    : 'border-white/40 bg-white/10',
              )}
            >
              <p className="text-xs tabular-nums opacity-80">
                {p.start} – {p.end}
                {now && ' (now)'}
              </p>
              <p className="truncate text-sm font-semibold">{main}</p>
              <p className="truncate text-xs opacity-80">{sub || '\u00a0'}</p>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
