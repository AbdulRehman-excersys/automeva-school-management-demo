'use client'
import { StatStrip, StatusBadge, Section } from '@/components/ui/basics'
import { attendanceDates, attendanceFor } from '@/services/selectors'
import { pct } from '@/lib/format'
import { Rows, useData, useFmt } from './common'
import { dayName } from '@/lib/format'

export function AttendanceHistory({ studentId }: { studentId: string }) {
  const data = useData()
  const fmt = useFmt()
  const a = attendanceFor(data, [studentId])
  const marks = attendanceDates(data)
    .reverse()
    .flatMap((d) => {
      const status = data.attendance[d]?.[studentId]
      return status ? [{ d, status }] : []
    })
  return (
    <div className="space-y-4">
      <StatStrip
        items={[
          { label: 'Attendance rate', value: pct(a.rate, 1), progress: a.rate ?? 0 },
          { label: 'Absences', value: a.absent },
          { label: 'Late arrivals', value: a.late },
          { label: 'Excused', value: a.excused },
        ]}
      />
      <Section title="Days not marked present" description="Since the start of records">
        <Rows
          empty="Present every recorded day."
          items={marks
            .filter((m) => m.status !== 'present')
            .slice(0, 12)
            .map((m) => ({
              key: m.d,
              title: `${dayName(m.d, data.settings.locale)}, ${fmt(m.d)}`,
              end: <StatusBadge status={m.status} />,
            }))}
        />
      </Section>
    </div>
  )
}
