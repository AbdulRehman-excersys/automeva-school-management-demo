'use client'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '@/store'
import { TODAY } from '@/lib/dates'
import { className } from '@/services/selectors'
import { buildReport, defaultFilters, REPORTS, toCsv, type ReportFilters, type ReportType } from '@/services/reports'
import { downloadFile } from '@/lib/utils'
import { Button, Card, Empty, PageHeader, Picker, Section, StatStrip } from '@/components/ui/basics'
import { DataTable } from '@/components/ui/data-table'
import { Chart } from '@/components/charts/charts'
import { useData, useFmt } from '@/components/shared/common'

export function Reports() {
  const data = useData()
  const { notify } = useStore.getState()
  const fmt = useFmt()
  const [type, setType] = useState<ReportType>('attendance')
  const [filters, setFilters] = useState<ReportFilters>(() => defaultFilters(data))
  const [applied, setApplied] = useState<{ type: ReportType; filters: ReportFilters; run: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const invalid = !filters.from || !filters.to || filters.from > filters.to
  const stale = applied && (applied.type !== type || JSON.stringify(applied.filters) !== JSON.stringify(filters))
  const report = applied ? buildReport(data, applied.type, applied.filters) : null
  const date = (key: 'from' | 'to', label: string) => (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted">{label}</span>
      <input type="date" className="field-input" value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })} />
    </label>
  )
  const generate = () => {
    setBusy(true)
    setTimeout(() => {
      setApplied({ type, filters, run: Date.now() })
      setBusy(false)
    }, 350)
  }
  return (
    <>
      <PageHeader title="Reports and analytics" description="Choose a report and filters, then generate" />
      <div className="space-y-4">
        <Card className="flex flex-wrap items-center gap-3 p-3">
          <Picker
            label="Report"
            value={type}
            onChange={(v) => setType(v as ReportType)}
            options={Object.entries(REPORTS).map(([value, label]) => ({ value, label }))}
          />
          {date('from', 'From')}
          {date('to', 'To')}
          <Picker
            label="Class or year"
            value={filters.scope}
            onChange={(scope) => setFilters({ ...filters, scope })}
            options={[
              { value: 'all', label: 'Whole school' },
              ...data.yearGroups.map((y) => ({ value: y.id, label: y.name })),
              ...data.classes.map((c) => ({ value: c.id, label: className(data, c.id) })),
            ]}
          />
          <Button variant="primary" onClick={generate} disabled={invalid || busy}>
            {busy ? 'Generating…' : 'Generate report'}
          </Button>
          {invalid && (
            <p role="alert" className="w-full text-sm text-bad">
              The start date must be on or before the end date.
            </p>
          )}
          {stale && !invalid && (
            <p role="status" className="w-full text-sm text-warn">
              Filters have changed. Generate again to update the results.
            </p>
          )}
        </Card>
        {!report && (
          <Card>
            <Empty title={busy ? 'Generating…' : 'No report yet'} hint={busy ? undefined : `Data is available up to ${fmt(TODAY)}.`} />
          </Card>
        )}
        {report && applied && (
          <div key={applied.run} className="animate-enter space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl">{REPORTS[applied.type]} report</h2>
                <p className="text-[13px] text-muted">
                  {fmt(applied.filters.from)} to {fmt(applied.filters.to)}
                </p>
              </div>
              <Button
                disabled={!report.rows.length}
                onClick={() => {
                  downloadFile(
                    `eduflow-${applied.type}-${applied.filters.from}-to-${applied.filters.to}.csv`,
                    toCsv(report.columns, report.rows),
                  )
                  notify('CSV downloaded')
                }}
              >
                <Download size={15} /> Export CSV
              </Button>
            </div>
            {report.note && <p className="text-sm text-muted">{report.note}</p>}
            <StatStrip items={report.stats} />
            <Section title={report.chart.title}>
              <Chart kind="rows" title={report.chart.title} unit={report.chart.unit} data={report.chart.data} />
            </Section>
            <Card>
              <DataTable
                rows={report.rows.map((r, i) => ({ r, i }))}
                rowKey={(x) => String(x.i)}
                empty="No records in this period."
                columns={report.columns.map((header, c) => ({
                  header,
                  cell: (x: { r: (string | number)[] }) => x.r[c],
                  sort: (x: { r: (string | number)[] }) => x.r[c]!,
                  align: typeof report.rows[0]?.[c] === 'number' ? ('right' as const) : undefined,
                }))}
              />
            </Card>
          </div>
        )}
      </div>
    </>
  )
}
