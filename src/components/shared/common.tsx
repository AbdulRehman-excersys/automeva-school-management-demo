'use client'
import Link from 'next/link'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import { TODAY } from '@/lib/dates'
import { formatDate } from '@/lib/format'
import { fullName } from '@/services/selectors'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

export const useData = () => useStore((s) => s.data)

/** The student whose records the student or parent view is showing. */
export function useSubjectStudent() {
  const data = useData()
  const role = useStore((s) => s.role)
  const childId = useStore((s) => s.childId)
  return data.students.find((s) => s.id === (role === 'parent' ? childId : DEMO.studentId))!
}

export function ChildSwitcher() {
  const data = useData()
  const childId = useStore((s) => s.childId)
  const setChild = useStore((s) => s.setChild)
  return (
    <div role="group" aria-label="Choose child" className="inline-flex rounded-md border border-line bg-surface p-0.5">
      {DEMO.childIds.map((id) => {
        const s = data.students.find((x) => x.id === id)
        return s ? (
          <button
            key={id}
            aria-pressed={id === childId}
            onClick={() => setChild(id)}
            className={cn(
              'rounded-sm px-3 py-1.5 text-sm font-medium transition-colors',
              id === childId ? 'bg-brand text-white' : 'hover:bg-sunken',
            )}
          >
            {fullName(s)}
          </button>
        ) : null
      })}
    </div>
  )
}

export function Rows({
  items,
  empty = 'Nothing here yet.',
}: {
  items: { key: string; title: ReactNode; sub?: ReactNode; end?: ReactNode; href?: string }[]
  empty?: string
}) {
  if (!items.length) return <p className="py-4 text-sm text-muted">{empty}</p>
  return (
    <ul className="divide-y divide-line">
      {items.map((i) => {
        const body = (
          <>
            <div className="min-w-0">
              <p className="text-sm font-medium">{i.title}</p>
              {i.sub && <p className="text-[13px] text-muted">{i.sub}</p>}
            </div>
            {i.end && <div className="shrink-0 text-right text-[13px]">{i.end}</div>}
          </>
        )
        return (
          <li key={i.key}>
            {i.href ? (
              <Link href={i.href} className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5 hover:bg-canvas">
                {body}
              </Link>
            ) : (
              <div className="flex items-center justify-between gap-3 py-2.5">{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function useUpcomingExams(classIds?: string[]) {
  const data = useData()
  return data.assessments
    .filter((a) => a.date >= TODAY && (!classIds || classIds.includes(a.classId)))
    .sort((a, b) => a.date.localeCompare(b.date))
}
export function useFmt() {
  const settings = useStore((s) => s.data.settings)
  return (iso: string) => formatDate(iso, settings)
}
