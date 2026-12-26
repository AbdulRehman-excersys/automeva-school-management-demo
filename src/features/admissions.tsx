'use client'
import { isManager } from '@/lib/permissions'
import { Download, Send } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '@/store'
import { TODAY } from '@/lib/dates'
import { toCsv } from '@/services/reports'
import { className } from '@/services/selectors'
import { WA, whatsappCost } from '@/services/admissions'
import type { Enquiry, EnquiryStage } from '@/types'
import { Badge, Button, Card, Facts, LinkButton, PageHeader, Picker, Section, StatStrip } from '@/components/ui/basics'
import { Drawer } from '@/components/ui/overlays'
import { DataTable } from '@/components/ui/data-table'
import { useData, useFmt } from '@/components/shared/common'

const STAGES: EnquiryStage[] = ['New', 'Contacted', 'Visit booked', 'Enrolled', 'Not proceeding']
const due = (e: Enquiry) => !!e.followUpOn && e.followUpOn <= TODAY && e.stage !== 'Enrolled' && e.stage !== 'Not proceeding'

export function Admissions() {
  const data = useData()
  const fmt = useFmt()
  const role = useStore((s) => s.role)
  const { followUp, updateEnquiry, enrolEnquiry, notify } = useStore.getState()
  const [stage, setStage] = useState('all')
  const [openId, setOpen] = useState<string | null>(null)
  const [classId, setClass] = useState('')
  const [perMonth, setPerMonth] = useState(300)
  const list = data.enquiries.filter((e) => stage === 'all' || e.stage === stage)
  const open = data.enquiries.find((e) => e.id === openId)
  const dueNow = data.enquiries.filter(due)
  const classes = data.classes.filter((c) => data.yearGroups.find((y) => y.id === c.yearGroupId)?.name === `Grade ${open?.grade}`)
  const admin = isManager(role)

  const exportCsv = () => {
    const url = URL.createObjectURL(
      new Blob(
        [
          toCsv(
            ['Parent', 'Child', 'Grade', 'Phone', 'Source', 'Stage', 'Date'],
            list.map((e) => [e.parent, e.child, e.grade, e.phone, e.source, e.stage, e.createdOn]),
          ),
        ],
        {
          type: 'text/csv',
        },
      ),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'admission-enquiries.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <PageHeader
        title="Admissions"
        description="Enquiries from the website, WhatsApp and the office. Messages are simulated."
        actions={
          <>
            <Button onClick={exportCsv}>
              <Download size={15} /> Export CSV
            </Button>
            {admin && (
              <LinkButton href="/chatbot" variant="primary">
                Try the chatbot
              </LinkButton>
            )}
          </>
        }
      />
      <div className="space-y-4">
        <StatStrip
          items={[
            { label: 'Enquiries', value: data.enquiries.length },
            { label: 'Visits booked', value: data.enquiries.filter((e) => e.stage === 'Visit booked').length },
            { label: 'Enrolled', value: data.enquiries.filter((e) => e.stage === 'Enrolled').length },
            { label: 'Follow-ups due', value: dueNow.length },
          ]}
        />
        {admin && dueNow.length > 0 && (
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-sm">
              <span className="font-semibold">{dueNow.length} families are waiting for a follow-up.</span> Reminders go on day 1, day 3 and
              day 7.
            </p>
            <Button
              variant="primary"
              onClick={() => {
                dueNow.forEach((e) => followUp(e.id))
                notify(`${dueNow.length} follow-ups sent (simulated)`)
              }}
            >
              <Send size={15} /> Send due follow-ups
            </Button>
          </Card>
        )}
        <Card>
          <div className="flex flex-wrap gap-3 p-3">
            <Picker
              label="Stage"
              value={stage}
              onChange={setStage}
              options={[{ value: 'all', label: 'All stages' }, ...STAGES.map((s) => ({ value: s, label: s }))]}
            />
          </div>
          <DataTable
            key={stage}
            rows={list}
            rowKey={(e) => e.id}
            onRow={(e) => setOpen(e.id)}
            empty="No enquiries at this stage."
            columns={[
              {
                header: 'Child',
                cell: (e) => (
                  <button className="font-medium hover:underline" onClick={() => setOpen(e.id)}>
                    {e.child}
                  </button>
                ),
                sort: (e) => e.child,
              },
              { header: 'Grade', cell: (e) => e.grade, sort: (e) => e.grade },
              { header: 'Parent', cell: (e) => e.parent },
              { header: 'Source', cell: (e) => `${e.source}${e.language === 'ur' ? ', Urdu' : ''}` },
              {
                header: 'Stage',
                cell: (e) => <Badge tone={e.stage === 'Enrolled' ? 'good' : e.stage === 'New' ? 'warn' : 'neutral'}>{e.stage}</Badge>,
                sort: (e) => STAGES.indexOf(e.stage),
              },
              { header: 'Follow-up', cell: (e) => (due(e) ? <Badge tone="bad">Due</Badge> : e.followUpOn ? fmt(e.followUpOn) : '–') },
            ]}
          />
        </Card>
        {data.region === 'pk' && (
          <Section title="WhatsApp fee estimate" description="Meta charges this separately from the monthly fee">
            <label className="flex flex-wrap items-center gap-2 text-sm">
              Enquiries a month
              <input
                type="number"
                min={0}
                max={20000}
                className="field-input w-28"
                value={perMonth}
                onChange={(e) => setPerMonth(Math.max(0, Number(e.target.value)))}
              />
            </label>
            <p className="mt-2 text-sm">
              About <span className="font-semibold">PKR {whatsappCost(perMonth, 8).toLocaleString('en-PK')}</span> a month at 8 replies
              each.
            </p>
            <p className="mt-1 text-xs text-muted">
              Assumes {WA.freePerMonth.toLocaleString()} free replies, then ${WA.usdPerMessage} each at PKR {WA.pkrPerUsd} to the dollar.
              Reminder templates are extra. Check Meta’s current rate card before quoting.
            </p>
          </Section>
        )}
      </div>
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.child ?? ''} description="Admission enquiry">
        {open && (
          <div className="space-y-4">
            <Facts
              items={[
                ['Grade', open.grade],
                ['Parent', open.parent],
                ['Phone', open.phone],
                ['Source', open.source],
                ['Received', fmt(open.createdOn)],
                ['Follow-ups sent', open.followUps],
              ]}
            />
            <p className="rounded-md bg-sunken p-3 text-sm">{open.note}</p>
            {admin && open.stage !== 'Enrolled' && (
              <>
                <Picker
                  label="Stage"
                  name="Move to stage"
                  value={open.stage}
                  onChange={(v) => updateEnquiry(open.id, { stage: v as EnquiryStage })}
                  options={STAGES.filter((s) => s !== 'Enrolled').map((s) => ({ value: s, label: s }))}
                />
                <Button
                  onClick={() => {
                    followUp(open.id)
                    notify('Follow-up sent (simulated)')
                  }}
                >
                  <Send size={15} /> Send follow-up
                </Button>
                <div className="rounded-md border border-line p-3">
                  <p className="mb-2 text-sm font-semibold">Enrol this child</p>
                  <div className="flex flex-wrap gap-2">
                    <Picker
                      label="Class"
                      value={classId || classes[0]?.id || ''}
                      onChange={setClass}
                      options={classes.map((c) => ({ value: c.id, label: className(data, c.id) }))}
                    />
                    <Button
                      variant="primary"
                      disabled={!classes.length}
                      onClick={() => {
                        enrolEnquiry(open.id, classes.find((c) => c.id === classId)?.id ?? classes[0]!.id)
                        notify(`${open.child} added to the register`)
                      }}
                    >
                      Enrol
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </Drawer>
    </>
  )
}
