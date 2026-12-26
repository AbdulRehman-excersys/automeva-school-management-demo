'use client'
import { isManager } from '@/lib/permissions'
import { BellRing, Plus } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { useStore } from '@/store'
import { TODAY, addDays } from '@/lib/dates'
import { money, pct } from '@/lib/format'
import { className, enrolled, feeSummary, fullName, invoiceStatus, invoiceTotal } from '@/services/selectors'
import type { Invoice } from '@/types'
import { Button, Card, Facts, PageHeader, Picker, Section, StatStrip, StatusBadge } from '@/components/ui/basics'
import { Confirm, Drawer } from '@/components/ui/overlays'
import { DataTable } from '@/components/ui/data-table'
import { FormDialog } from '@/components/ui/form-dialog'
import { Chart } from '@/components/charts/charts'
import { ChildSwitcher, Rows, useData, useFmt, useSubjectStudent } from '@/components/shared/common'
import { FeeSheet } from '@/components/shared/documents'
import { Modal } from '@/components/ui/overlays'
import { REGIONS } from '@/data/regions'

export function Fees() {
  const data = useData()
  const role = useStore((s) => s.role)
  const me = useSubjectStudent()
  const { createInvoice, setPaid, notify, payInvoice, remind, splitInvoice } = useStore.getState()
  const fmt = useFmt()
  const admin = isManager(role)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [openId, setOpen] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [adding, setAdding] = useState(false)
  const [sheet, setSheet] = useState<string | null>(null)
  const [paying, setPaying] = useState<string | null>(null)
  const methods = REGIONS[data.region].payMethods
  const [picked, setMethod] = useState('')
  const method = picked || methods[0]!
  const [busy, setBusy] = useState(false)
  const m = (v: number) => money(v, data.settings)
  const student = (id: string) => data.students.find((s) => s.id === id)
  const nameOf = (i: Invoice) => {
    const s = student(i.studentId)
    return s ? fullName(s) : 'Unknown'
  }
  const base = data.invoices.filter((i) => admin || i.studentId === me.id)
  const rows = base
    .filter(
      (i) =>
        (status === 'all' || invoiceStatus(i) === status) &&
        (category === 'all' || i.category === category) &&
        `${nameOf(i)} ${i.number}`.toLowerCase().includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => b.number.localeCompare(a.number))
  const sum = feeSummary(base)
  const open = data.invoices.find((i) => i.id === openId)
  const sheetInvoice = data.invoices.find((i) => i.id === sheet)
  const payingInvoice = data.invoices.find((i) => i.id === paying)
  const late = data.invoices.filter((i) => invoiceStatus(i) === 'Overdue' && i.remindedOn !== TODAY)
  const pay = (id: string) => {
    setBusy(true)
    // A short pause stands in for the payment provider.
    setTimeout(() => {
      payInvoice(id, method)
      setBusy(false)
      setPaying(null)
      setOpen(null)
      setSheet(id)
    }, 900)
  }
  const categories = data.settings.feeCategories
  return (
    <>
      <PageHeader
        title={admin ? 'Fees and invoices' : `${me.firstName}’s fees`}
        description="Payments are simulated. No money moves and no payment details are collected."
        actions={
          admin ? (
            <>
              <Button
                disabled={!late.length}
                onClick={() => {
                  remind(late.map((i) => i.id))
                  notify(`${late.length} reminders sent (simulated)`)
                }}
              >
                <BellRing size={15} /> Remind {late.length} overdue
              </Button>
              <Button variant="primary" onClick={() => setAdding(true)}>
                <Plus size={16} /> Generate invoice
              </Button>
            </>
          ) : (
            <ChildSwitcher />
          )
        }
      />
      <div className="space-y-4">
        <StatStrip
          items={[
            { label: 'Billed', value: m(sum.billed) },
            { label: 'Paid', value: m(sum.collected), progress: sum.rate, note: `${pct(sum.rate)} collected` },
            { label: 'Pending', value: m(sum.pending) },
            { label: 'Overdue', value: m(sum.overdue) },
          ]}
        />
        {admin && (
          <Section title="Collected by category" description={data.settings.currency}>
            <Chart
              title="Collected"
              height={180}
              data={categories.map((c) => ({ name: c, value: feeSummary(base.filter((i) => i.category === c)).collected }))}
              onSelect={setCategory}
            />
          </Section>
        )}
        <Card>
          <div className="flex flex-wrap gap-3 p-3">
            {admin && (
              <input
                className="field-input max-w-56"
                aria-label="Search by student or invoice"
                placeholder="Search student or invoice"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            )}
            <Picker
              label="Status"
              value={status}
              onChange={setStatus}
              options={['all', 'Paid', 'Pending', 'Overdue'].map((v) => ({ value: v, label: v === 'all' ? 'Any status' : v }))}
            />
            <Picker
              label="Category"
              value={category}
              onChange={setCategory}
              options={[{ value: 'all', label: 'All' }, ...categories.map((c) => ({ value: c, label: c }))]}
            />
          </div>
          <DataTable
            key={`${q}${status}${category}`}
            rows={rows}
            rowKey={(i) => i.id}
            onRow={(i) => setOpen(i.id)}
            empty="No invoices match these filters."
            columns={[
              {
                header: 'Invoice',
                cell: (i) => (
                  <button className="font-medium hover:underline" onClick={() => setOpen(i.id)}>
                    {i.number}
                  </button>
                ),
                sort: (i) => i.number,
              },
              { header: 'Student', cell: nameOf, sort: nameOf },
              { header: 'Category', cell: (i) => i.category, sort: (i) => i.category },
              { header: 'Due', cell: (i) => fmt(i.due), sort: (i) => i.due },
              { header: 'Amount', cell: (i) => m(invoiceTotal(i)), sort: invoiceTotal, align: 'right' },
              { header: 'Status', cell: (i) => <StatusBadge status={invoiceStatus(i)} /> },
            ]}
          />
        </Card>
      </div>
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.number ?? ''} description="Demo invoice">
        {open && (
          <div className="space-y-4">
            <Facts
              items={[
                ['Student', nameOf(open)],
                ['Class', className(data, student(open.studentId)?.classId ?? '')],
                ['Category', open.category],
                ['Status', <StatusBadge key="s" status={invoiceStatus(open)} />],
                ['Issued', fmt(open.issuedOn)],
                ['Due', fmt(open.due)],
              ]}
            />
            <dl className="rounded-md border border-line p-3 text-sm">
              <div className="flex justify-between">
                <dt>Fee</dt>
                <dd>{m(open.amount)}</dd>
              </div>
              <div className="flex justify-between text-muted">
                <dt>Discount or adjustment</dt>
                <dd>−{m(open.discount)}</dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-line pt-2 font-semibold">
                <dt>Total</dt>
                <dd>{m(invoiceTotal(open))}</dd>
              </div>
            </dl>
            <div>
              <h3 className="text-sm font-semibold">Payment history</h3>
              <Rows
                empty="No payment recorded."
                items={open.paidOn ? [{ key: 'p', title: open.method, sub: fmt(open.paidOn), end: m(invoiceTotal(open)) }] : []}
              />
            </div>
            {open.remindedOn && !open.paidOn && <p className="text-[13px] text-warn">Reminder sent {fmt(open.remindedOn)} (simulated).</p>}
            <div className="flex flex-wrap gap-2">
              {!admin && !open.paidOn && (
                <Button variant="primary" onClick={() => setPaying(open.id)}>
                  Pay now
                </Button>
              )}
              <Button onClick={() => setSheet(open.id)}>{open.paidOn ? 'View receipt' : 'View fee voucher'}</Button>
              {admin && (
                <Button variant={open.paidOn ? 'secondary' : 'primary'} onClick={() => setConfirm(true)}>
                  {open.paidOn ? 'Mark as unpaid' : 'Record simulated payment'}
                </Button>
              )}
              {admin && !open.paidOn && !/-\d+-\d+$/.test(open.number) && (
                <>
                  {[2, 3].map((n) => (
                    <Button
                      key={n}
                      onClick={() => {
                        splitInvoice(open.id, n)
                        setOpen(null)
                        notify(`Split into ${n} monthly instalments`)
                      }}
                    >
                      {n} instalments
                    </Button>
                  ))}
                </>
              )}
            </div>
          </div>
        )}
      </Drawer>
      <Modal
        open={!!payingInvoice}
        onClose={() => !busy && setPaying(null)}
        title="Pay school fee"
        description="Demo payment: no money moves"
      >
        {payingInvoice && (
          <div className="space-y-4">
            <p className="flex justify-between text-lg font-semibold">
              <span>{payingInvoice.number}</span>
              <span>{m(invoiceTotal(payingInvoice))}</span>
            </p>
            <fieldset className="space-y-1.5">
              <legend className="mb-1 text-sm font-medium">Pay with</legend>
              {methods.map((p) => (
                <label
                  key={p}
                  className="flex items-center gap-2.5 rounded-md border border-line px-3 py-2 text-sm has-checked:border-brand has-checked:bg-brand-soft"
                >
                  <input type="radio" name="method" className="accent-brand" checked={method === p} onChange={() => setMethod(p)} /> {p}
                </label>
              ))}
            </fieldset>
            <p className="text-xs text-muted">No card, account or wallet details are asked for in this demo.</p>
            <Button variant="primary" className="w-full" disabled={busy} onClick={() => pay(payingInvoice.id)}>
              {busy ? 'Processing…' : `Simulate payment of ${m(invoiceTotal(payingInvoice))}`}
            </Button>
          </div>
        )}
      </Modal>
      <Modal open={!!sheetInvoice} onClose={() => setSheet(null)} title={sheetInvoice?.paidOn ? 'Receipt' : 'Fee voucher'}>
        {sheetInvoice && <FeeSheet invoice={sheetInvoice} />}
      </Modal>
      <Confirm
        open={confirm}
        onClose={() => setConfirm(false)}
        title={open?.paidOn ? 'Mark as unpaid?' : 'Record a simulated payment?'}
        body={`${open?.number}, ${open ? m(invoiceTotal(open)) : ''}. No real payment is involved.`}
        action={open?.paidOn ? 'Mark as unpaid' : 'Record payment'}
        onConfirm={() => {
          if (open) {
            setPaid(open.id, !open.paidOn)
            notify('Payment status updated')
          }
        }}
      />
      <FormDialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Generate demo invoice"
        submitLabel="Generate invoice"
        schema={z
          .object({
            studentId: z.string().min(1),
            category: z.string().min(1),
            amount: z.coerce.number().positive('Enter an amount above zero').max(10_000_000, 'Amount is too large'),
            discount: z.coerce.number().min(0, 'Cannot be negative'),
            due: z.string().min(1, 'Choose a due date'),
          })
          .refine((v) => v.discount <= v.amount, { path: ['discount'], message: 'Discount cannot exceed the fee' })}
        defaults={{ studentId: enrolled(data)[0]?.id, category: categories[0], amount: '', discount: 0, due: addDays(TODAY, 21) }}
        fields={[
          {
            name: 'studentId',
            label: 'Student',
            type: 'select',
            options: enrolled(data).map((s) => ({ value: s.id, label: `${fullName(s)}, ${className(data, s.classId)}` })),
          },
          { name: 'category', label: 'Fee category', type: 'select', half: true, options: categories.map((c) => ({ value: c, label: c })) },
          { name: 'due', label: 'Due date', type: 'date', half: true },
          { name: 'amount', label: `Amount (${data.settings.currency})`, type: 'number', half: true },
          { name: 'discount', label: 'Discount or adjustment', type: 'number', half: true },
        ]}
        onSubmit={(v) => {
          createInvoice(v)
          setStatus('all')
          setCategory('all')
          setQ('')
          notify('Invoice generated')
        }}
      />
    </>
  )
}
