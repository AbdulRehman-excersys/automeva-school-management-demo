'use client'
import { Badge, Card, Section } from '@/components/ui/basics'
import { DataTable } from '@/components/ui/data-table'
import { Chart } from '@/components/charts/charts'
import { activeScale, gradeLabel, scoredResults, subjectAverages, subjectName, trend } from '@/services/selectors'
import { pct } from '@/lib/format'
import { shortDate } from '@/lib/format'
import { Rows, useData, useFmt } from './common'

export function ProgressView({ studentId }: { studentId: string }) {
  const data = useData()
  const fmt = useFmt()
  const scale = activeScale(data.settings)
  const scored = scoredResults(data)
  const mine = scored.filter((r) => r.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date))
  const subjects = subjectAverages(data, scored, studentId).sort((a, b) => b.avg - a.avg)
  if (!mine.length) return <Card className="p-6 text-sm text-muted">No assessment results have been recorded yet.</Card>
  const comments = mine.filter((r) => r.comment)
  const feedback = data.submissions.filter((s) => s.studentId === studentId && s.feedback)
  const describe = (list: typeof subjects) =>
    list.map((s) => ({ key: s.subjectId, title: s.name, end: <span className="tabular-nums">{pct(s.avg)}</span> }))
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Section title="Subject grades" description={scale?.name}>
        <Chart
          kind="rows"
          title="Average by subject"
          unit="%"
          domain={[0, 100]}
          data={subjects.map((s) => ({ name: s.name, value: Math.round(s.avg) }))}
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {subjects.map((s) => (
            <Badge key={s.subjectId} tone="brand">
              {s.name}: {gradeLabel(s.avg, scale)}
            </Badge>
          ))}
        </div>
      </Section>
      <Section title="Progress this year" description="Average across subjects at each assessment">
        <Chart
          kind="area"
          title="Average score"
          unit="%"
          domain={[0, 100]}
          data={trend(mine).map((t) => ({ name: shortDate(t.date, data.settings.locale), value: Math.round(t.avg) }))}
        />
      </Section>
      <Section title="Academic strengths">
        <Rows items={describe(subjects.slice(0, 2))} />
      </Section>
      <Section title="Areas for improvement" description="Lowest averages so far">
        <Rows items={describe(subjects.slice(-2).reverse())} />
      </Section>
      <Section title="Teacher feedback" className="lg:col-span-2">
        <Rows
          empty="No written feedback yet."
          items={[
            ...comments.map((r) => ({
              key: r.assessmentId,
              title: r.comment,
              sub: `${subjectName(data, r.subjectId)}, ${r.title}, ${fmt(r.date)}`,
            })),
            ...feedback.map((s) => {
              const a = data.assignments.find((x) => x.id === s.assignmentId)
              return {
                key: s.id,
                title: s.feedback,
                sub: a ? `${subjectName(data, a.subjectId)}, ${a.title}` : '',
                end: `${s.marks}/${a?.maxMarks}`,
              }
            }),
          ]}
        />
      </Section>
      <Section title="Assessment history" className="lg:col-span-2" flush>
        <DataTable
          rows={mine}
          rowKey={(r) => r.assessmentId}
          pageSize={8}
          columns={[
            { header: 'Assessment', cell: (r) => r.title },
            { header: 'Subject', cell: (r) => subjectName(data, r.subjectId), sort: (r) => subjectName(data, r.subjectId) },
            { header: 'Date', cell: (r) => fmt(r.date), sort: (r) => r.date },
            { header: 'Score', cell: (r) => pct(r.pct), sort: (r) => r.pct, align: 'right' },
            { header: 'Grade', cell: (r) => <Badge tone="brand">{gradeLabel(r.pct, scale)}</Badge>, align: 'right' },
          ]}
        />
      </Section>
    </div>
  )
}
