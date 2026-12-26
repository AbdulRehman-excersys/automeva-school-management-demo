'use client'
import { useStore } from '@/store'
import { className } from '@/services/selectors'
import { PageHeader } from '@/components/ui/basics'
import { Tabs } from '@/components/ui/overlays'
import { ChildSwitcher, useData, useSubjectStudent } from '@/components/shared/common'
import { ReportCardButton } from '@/components/shared/report-card-button'
import { ProgressView } from '@/components/shared/progress-view'
import { AttendanceHistory } from '@/components/shared/attendance-history'

export function Progress() {
  const data = useData()
  const role = useStore((s) => s.role)
  const me = useSubjectStudent()
  return (
    <>
      <PageHeader
        title={role === 'parent' ? `${me.firstName}’s progress` : 'My progress'}
        description={`${className(data, me.classId)}, this academic year`}
        actions={
          <>
            {role === 'parent' && <ChildSwitcher />}
            <ReportCardButton studentId={me.id} />
          </>
        }
      />
      <Tabs
        key={me.id}
        tabs={[
          { id: 'academic', label: 'Academic progress', content: <ProgressView studentId={me.id} /> },
          { id: 'attendance', label: 'Attendance', content: <AttendanceHistory studentId={me.id} /> },
        ]}
      />
    </>
  )
}
