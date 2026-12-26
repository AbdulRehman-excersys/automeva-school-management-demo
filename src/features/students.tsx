'use client'
import { isManager } from '@/lib/permissions'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, Upload } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import {
  activeScale,
  attendanceFor,
  classesForTeacher,
  className,
  fullName,
  gradeLabel,
  scoredResults,
  studentAverage,
} from '@/services/selectors'
import { pct } from '@/lib/format'
import { Avatar, Button, Card, PageHeader, Picker, StatusBadge } from '@/components/ui/basics'
import { DataTable } from '@/components/ui/data-table'
import { useData } from '@/components/shared/common'
import { StudentImport } from './student-import'
import { StudentForm } from './student-form'

export function StudentList() {
  const data = useData()
  const role = useStore((s) => s.role)
  const router = useRouter()
  const [q, setQ] = useState('')
  const [cls, setCls] = useState('all')
  const [status, setStatus] = useState('all')
  const [adding, setAdding] = useState(false)
  const [importing, setImporting] = useState(false)
  const classes = role === 'teacher' ? classesForTeacher(data, DEMO.teacherId) : data.classes
  const allowed = new Set(classes.map((c) => c.id))
  const scored = scoredResults(data)
  const scale = activeScale(data.settings)
  const term = q.trim().toLowerCase()
  const rows = data.students
    .filter(
      (s) =>
        allowed.has(s.classId) &&
        (cls === 'all' || s.classId === cls) &&
        (status === 'all' || s.status === status) &&
        `${fullName(s)} ${s.admissionNo} ${s.guardians[0]?.name}`.toLowerCase().includes(term),
    )
    .map((s) => ({ s, att: attendanceFor(data, [s.id]).rate, avg: studentAverage(scored, s.id) }))
  return (
    <>
      <PageHeader
        title={role === 'teacher' ? 'My students' : role === 'principal' ? 'Student progress' : 'Students'}
        description="Attendance and attainment for every student on roll"
        actions={
          isManager(role) && (
            <>
              <Button onClick={() => setImporting(true)}>
                <Upload size={15} /> Import CSV
              </Button>
              <Button variant="primary" onClick={() => setAdding(true)}>
                <Plus size={16} /> Add student
              </Button>
            </>
          )
        }
      />
      <Card>
        <div className="flex flex-wrap gap-3 p-3">
          <input
            className="field-input max-w-xs"
            aria-label="Search students"
            placeholder="Search name, ID or guardian"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Picker
            label="Class"
            value={cls}
            onChange={setCls}
            options={[{ value: 'all', label: 'All classes' }, ...classes.map((c) => ({ value: c.id, label: className(data, c.id) }))]}
          />
          <Picker
            label="Status"
            value={status}
            onChange={setStatus}
            options={['all', 'Active', 'On leave', 'Withdrawn'].map((v) => ({ value: v, label: v === 'all' ? 'Any status' : v }))}
          />
        </div>
        <DataTable
          rows={rows}
          rowKey={(r) => r.s.id}
          onRow={(r) => router.push(`/students/${r.s.id}`)}
          columns={[
            {
              header: 'Student',
              sort: (r) => `${r.s.lastName} ${r.s.firstName}`,
              cell: (r) => (
                <Link href={`/students/${r.s.id}`} className="flex items-center gap-2.5 font-medium hover:underline max-md:justify-end">
                  <Avatar name={fullName(r.s)} size={30} />
                  {fullName(r.s)}
                </Link>
              ),
            },
            { header: 'Student ID', cell: (r) => r.s.admissionNo, sort: (r) => r.s.admissionNo },
            { header: 'Class', cell: (r) => className(data, r.s.classId), sort: (r) => className(data, r.s.classId) },
            {
              header: 'Attendance',
              cell: (r) => (
                <span className={r.att !== null && r.att < data.settings.attendance.alertBelow ? 'font-semibold text-bad' : ''}>
                  {pct(r.att, 1)}
                </span>
              ),
              sort: (r) => r.att ?? 0,
              align: 'right',
            },
            {
              header: 'Average',
              cell: (r) => (r.avg === null ? '–' : `${gradeLabel(r.avg, scale)} (${pct(r.avg)})`),
              sort: (r) => r.avg ?? 0,
              align: 'right',
            },
            { header: 'Status', cell: (r) => <StatusBadge status={r.s.status} /> },
          ]}
        />
      </Card>
      <StudentForm open={adding} onClose={() => setAdding(false)} />
      <StudentImport open={importing} onClose={() => setImporting(false)} />
    </>
  )
}
