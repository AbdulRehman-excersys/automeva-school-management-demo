'use client'
import { Printer } from 'lucide-react'
import type { ReactNode } from 'react'
import { useStore } from '@/store'
import { TODAY } from '@/lib/dates'
import { money, pct } from '@/lib/format'
import { voucherRef } from '@/services/fees'
import { REGIONS } from '@/data/regions'
import {
  activeScale,
  attendanceFor,
  average,
  className,
  fullName,
  gradeLabel,
  invoiceTotal,
  scoredResults,
  subjectAverages,
} from '@/services/selectors'
import type { Invoice } from '@/types'
import { Button, Facts } from '@/components/ui/basics'
import { useData, useFmt } from './common'

function Sheet({ kind, note, children }: { kind: string; note: string; children: ReactNode }) {
  const school = useStore((s) => s.data.settings.schoolName)
  return (
    <div className="print-area space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-brand pb-2">
        <p className="font-display text-2xl font-medium">{school}</p>
        <p className="text-sm font-semibold">{kind}</p>
      </div>
      {children}
      <p className="rounded-md bg-warn-soft p-2.5 text-xs font-medium text-warn">{note}</p>
      <div className="no-print flex justify-end">
        <Button onClick={() => window.print()}>
          <Printer size={15} /> Print or save as PDF
        </Button>
      </div>
    </div>
  )
}

export function FeeSheet({ invoice }: { invoice: Invoice }) {
  const data = useData()
  const fmt = useFmt()
  const student = data.students.find((s) => s.id === invoice.studentId)
  const paid = !!invoice.paidOn
  return (
    <Sheet
      kind={paid ? 'Fee receipt' : 'Fee voucher'}
      note={
        paid
          ? 'DEMO ONLY. No money was received. This is not a real receipt.'
          : 'SAMPLE ONLY. This voucher cannot be paid at any bank or wallet.'
      }
    >
      <Facts
        items={[
          ['Student', student ? fullName(student) : 'Unknown'],
          ['Class', className(data, student?.classId ?? '')],
          ['Invoice', invoice.number],
          paid ? ['Receipt', invoice.receiptNo ?? `RCPT-${invoice.number.slice(4)}`] : ['Payment reference', voucherRef(invoice.number)],
          ['Fee', invoice.category],
          paid ? ['Paid on', fmt(invoice.paidOn!)] : ['Pay by', fmt(invoice.due)],
        ]}
      />
      <p className="flex justify-between border-y border-line py-2 text-lg font-semibold">
        <span>{paid ? 'Amount paid' : 'Amount due'}</span>
        <span>{money(invoiceTotal(invoice), data.settings)}</span>
      </p>
      {paid ? (
        <p className="text-sm">Paid by {invoice.method}.</p>
      ) : (
        <p className="text-sm">
          In a live system the reference would be payable through {REGIONS[data.region].payMethods.slice(0, 4).join(', ')}.
        </p>
      )}
    </Sheet>
  )
}

export function ReportCard({ studentId }: { studentId: string }) {
  const data = useData()
  const fmt = useFmt()
  const s = data.students.find((x) => x.id === studentId)
  if (!s) return null
  const scored = scoredResults(data)
  const rows = subjectAverages(data, scored, s.id)
  const overall = average(rows.map((r) => r.avg))
  const att = attendanceFor(data, [s.id])
  const scale = activeScale(data.settings)
  const comment = scored.filter((r) => r.studentId === s.id && r.comment).at(-1)?.comment
  return (
    <Sheet kind="Progress report card" note={`Sample data only. Prepared ${fmt(TODAY)}.`}>
      <Facts
        items={[
          ['Student', fullName(s)],
          ['Class', className(data, s.classId)],
          ['Admission number', s.admissionNo],
          ['Attendance', att.rate === null ? 'Not marked yet' : `${pct(att.rate, 1)} (${att.absent} absent, ${att.late} late)`],
        ]}
      />
      {rows.length ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="py-1.5">Subject</th>
              <th className="py-1.5 text-right">Average</th>
              <th className="py-1.5 text-right">Grade</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.subjectId} className="border-b border-line">
                <td className="py-1.5">{r.name}</td>
                <td className="py-1.5 text-right">{pct(r.avg)}</td>
                <td className="py-1.5 text-right font-semibold">{gradeLabel(r.avg, scale)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="py-1.5">Overall</td>
              <td className="py-1.5 text-right">{pct(overall)}</td>
              <td className="py-1.5 text-right">{gradeLabel(overall, scale)}</td>
            </tr>
          </tbody>
        </table>
      ) : (
        <p className="text-sm text-muted">No marks have been recorded for this class yet.</p>
      )}
      {comment && <p className="text-sm">Teacher’s comment: {comment}</p>}
    </Sheet>
  )
}
