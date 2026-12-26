'use client'
import { FileText, Printer } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '@/store'
import { BAND_LABEL, CHAPTERS } from '@/data/tutor-content'
import { pct } from '@/lib/format'
import { className, fullName } from '@/services/selectors'
import { tutorStats } from '@/services/tutor'
import { Badge, Button, Card, PageHeader, Picker, Progress, Section, StatStrip } from '@/components/ui/basics'
import { Modal, Tabs } from '@/components/ui/overlays'
import { DataTable } from '@/components/ui/data-table'
import { Chart } from '@/components/charts/charts'
import { ChildSwitcher, useData, useSubjectStudent } from '@/components/shared/common'
import { TutorStudent } from './tutor-student'

function TutorParent() {
  const data = useData()
  const me = useSubjectStudent()
  const { setConsent, notify } = useStore.getState()
  const inPilot = data.tutor.pilot.includes(me.id)
  const agreed = data.tutor.consent[me.id]
  const stats = tutorStats(data, [me.id])
  return (
    <>
      <PageHeader title={`${me.firstName}’s AI tutor`} description="Your consent and your child’s practice" actions={<ChildSwitcher />} />
      <div className="max-w-2xl space-y-4">
        <Section title="Parental consent">
          {!inPilot ? (
            <p className="text-sm">{me.firstName} is not in the 50-student pilot.</p>
          ) : (
            <>
              <p className="text-sm">
                The tutor covers school topics only and has no open internet. Teachers can see practice results and any message that needs
                an adult.
              </p>
              <p className="my-3">
                <Badge tone={agreed ? 'good' : 'warn'}>{agreed ? 'You have agreed' : 'Waiting for your consent'}</Badge>
              </p>
              <Button
                variant={agreed ? 'secondary' : 'primary'}
                onClick={() => {
                  setConsent(me.id, !agreed)
                  notify(agreed ? 'Consent withdrawn' : 'Thank you. Consent recorded.')
                }}
              >
                {agreed ? 'Withdraw consent' : 'I agree'}
              </Button>
            </>
          )}
        </Section>
        {stats.questions > 0 && (
          <Section title="Practice so far" description={`${stats.questions} questions, ${pct(stats.accuracy)} correct`}>
            <div className="space-y-3">
              {stats.topics.map((t) => (
                <div key={t.chapter.id}>
                  <p className="mb-1 flex justify-between text-sm">
                    <span>{t.chapter.title.en}</span>
                    <span>{pct(t.score)}</span>
                  </p>
                  <Progress value={t.score} label={t.chapter.title.en} />
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>
    </>
  )
}

function Dashboard() {
  const data = useData()
  const { toggleChapter, reviewFlag } = useStore.getState()
  const [grade, setGrade] = useState('all')
  const [report, setReport] = useState(false)
  const pilot = data.students.filter((s) => data.tutor.pilot.includes(s.id))
  const list = pilot.filter((s) => grade === 'all' || className(data, s.classId).startsWith(`Grade ${grade}`))
  const stats = tutorStats(
    data,
    list.map((s) => s.id),
  )
  const all = tutorStats(data, data.tutor.pilot)
  const consented = data.tutor.pilot.filter((id) => data.tutor.consent[id]).length
  const flags = data.tutor.flags.filter((f) => !f.reviewed)
  const name = (id: string) => {
    const s = data.students.find((x) => x.id === id)
    return s ? `${fullName(s)}, ${className(data, s.classId)}` : 'Unknown'
  }
  const weak = stats.topics.filter((t) => t.score < 70)
  return (
    <>
      <PageHeader
        title="AI learning pilot"
        description={`${data.tutor.pilot.length} students, Grades 1 to 8. Sample activity.`}
        actions={
          <Button variant="primary" onClick={() => setReport(true)}>
            <FileText size={15} /> Monthly report
          </Button>
        }
      />
      <div className="space-y-4">
        <Picker
          className="max-w-xs"
          label="Grade"
          value={grade}
          onChange={setGrade}
          options={[
            { value: 'all', label: 'All grades' },
            ...Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `Grade ${i + 1}` })),
          ]}
        />
        <StatStrip
          items={[
            { label: 'Students active', value: `${stats.active}/${list.length}` },
            { label: 'Questions practised', value: stats.questions },
            { label: 'Answered correctly', value: pct(stats.accuracy) },
            { label: 'Parent consent', value: `${consented}/${data.tutor.pilot.length}` },
          ]}
        />
        <Tabs
          tabs={[
            {
              id: 'topics',
              label: 'Weak topics',
              content: (
                <Section
                  title="Score by topic"
                  description={
                    weak.length
                      ? `Needs attention: ${weak.map((t) => `${t.chapter.title.en} (${BAND_LABEL[t.chapter.band]})`).join(', ')}`
                      : 'No topic is below 70%'
                  }
                >
                  <Chart
                    kind="rows"
                    title="Correct"
                    unit="%"
                    data={stats.topics.map((t) => ({ name: `${t.chapter.title.en}`, value: Math.round(t.score) }))}
                  />
                </Section>
              ),
            },
            {
              id: 'students',
              label: 'Students',
              content: (
                <Card>
                  <DataTable
                    key={grade}
                    rows={list.map((s) => ({ s, x: tutorStats(data, [s.id]) }))}
                    rowKey={(r) => r.s.id}
                    empty="No pilot students in this grade."
                    columns={[
                      { header: 'Student', cell: (r) => fullName(r.s), sort: (r) => fullName(r.s) },
                      { header: 'Class', cell: (r) => className(data, r.s.classId), sort: (r) => className(data, r.s.classId) },
                      { header: 'Questions', cell: (r) => r.x.questions, sort: (r) => r.x.questions, align: 'right' },
                      { header: 'Correct', cell: (r) => pct(r.x.accuracy), sort: (r) => r.x.accuracy ?? -1, align: 'right' },
                      { header: 'Weakest topic', cell: (r) => r.x.topics[0]?.chapter.title.en ?? '–' },
                      {
                        header: 'Consent',
                        cell: (r) => (
                          <Badge tone={data.tutor.consent[r.s.id] ? 'good' : 'warn'}>
                            {data.tutor.consent[r.s.id] ? 'Agreed' : 'Waiting'}
                          </Badge>
                        ),
                      },
                    ]}
                  />
                </Card>
              ),
            },
            {
              id: 'chapters',
              label: 'Topics open to students',
              content: (
                <Section title="Teachers choose what the tutor covers">
                  <ul className="divide-y divide-line">
                    {CHAPTERS.map((c) => (
                      <li key={c.id} className="py-2">
                        <label className="flex items-center justify-between gap-3 text-sm">
                          <span>
                            {c.title.en} <span className="text-muted">· {BAND_LABEL[c.band]}</span>
                          </span>
                          <input
                            type="checkbox"
                            className="size-4 accent-brand"
                            checked={!data.tutor.off.includes(c.id)}
                            onChange={() => toggleChapter(c.id)}
                          />
                        </label>
                      </li>
                    ))}
                  </ul>
                </Section>
              ),
            },
            {
              id: 'safety',
              label: `Safety (${flags.length})`,
              content: (
                <Section title="Messages that need an adult">
                  {!flags.length && <p className="text-sm text-muted">Nothing waiting.</p>}
                  <ul className="divide-y divide-line">
                    {flags.map((f) => (
                      <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                        <span>
                          <strong>{name(f.studentId)}.</strong> {f.text}
                        </span>
                        <Button size="sm" onClick={() => reviewFlag(f.id)}>
                          Mark reviewed
                        </Button>
                      </li>
                    ))}
                  </ul>
                </Section>
              ),
            },
          ]}
        />
      </div>
      <Modal open={report} onClose={() => setReport(false)} title="Monthly progress report" wide>
        <div className="print-area space-y-3 text-sm">
          <p className="border-b-2 border-brand pb-2 font-display text-xl">{data.settings.schoolName}: AI learning pilot, November 2026</p>
          <p>
            {all.active} of {data.tutor.pilot.length} students practised. They answered {all.questions} questions with {pct(all.accuracy)}{' '}
            correct and used {all.hints} hints. {consented} families have given consent.
          </p>
          <table className="w-full">
            <thead>
              <tr className="border-b border-line text-left">
                <th className="py-1">Topic</th>
                <th>Grades</th>
                <th className="text-right">Students</th>
                <th className="text-right">Correct</th>
              </tr>
            </thead>
            <tbody>
              {all.topics.map((t) => (
                <tr key={t.chapter.id} className="border-b border-line">
                  <td className="py-1">{t.chapter.title.en}</td>
                  <td>{BAND_LABEL[t.chapter.band].replace('Grades ', '')}</td>
                  <td className="text-right">{t.students}</td>
                  <td className="text-right">{pct(t.score)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="rounded-md bg-warn-soft p-2.5 text-xs font-medium text-warn">
            Sample figures for demonstration. They are not results from real students.
          </p>
          <div className="no-print flex justify-end">
            <Button onClick={() => window.print()}>
              <Printer size={15} /> Print or save as PDF
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}

export function Tutor() {
  const role = useStore((s) => s.role)
  return role === 'student' ? <TutorStudent /> : role === 'parent' ? <TutorParent /> : <Dashboard />
}
