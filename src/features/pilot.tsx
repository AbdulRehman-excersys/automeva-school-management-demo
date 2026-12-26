'use client'
import { Card, LinkButton, PageHeader, Section, StatStrip } from '@/components/ui/basics'
import { useData } from '@/components/shared/common'

/* Figures are those in the Automeva proposal to International School, November 2026. */
const PACKAGES = [
  ['A. Admissions chatbot', 'WhatsApp and website, Urdu and English, automatic follow-ups', 'PKR 35,000', 'PKR 12,000'],
  ['B. AI learning pilot', '50 students, Grades 1 to 8, teacher dashboard (PKR 200 each)', 'PKR 50,000', 'PKR 10,000'],
  ['A + B together (recommended)', 'Both of the above', 'PKR 75,000', 'PKR 20,000'],
]
const TIMELINE = [
  ['Month 1', 'Setup, syllabus loading and chatbot live for admissions'],
  ['Month 2', 'Launch with 50 students'],
  ['Month 3', 'Review results and decide'],
]

export function Pilot() {
  const school = useData().settings.schoolName
  return (
    <>
      <PageHeader
        title="Pilot plan"
        description={`${school}: a 3-month pilot with no long-term commitment`}
        actions={
          <LinkButton href="/chatbot" variant="primary">
            Start with the chatbot
          </LinkButton>
        }
      />
      <div className="space-y-4">
        <StatStrip
          items={[
            { label: 'One-time setup', value: 'PKR 75,000' },
            { label: 'Three monthly fees', value: 'PKR 60,000' },
            { label: 'First month free', value: '− PKR 20,000' },
            { label: '3-month total', value: 'PKR 115,000' },
          ]}
        />
        <Section title="Packages" flush>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-y border-line bg-canvas text-left">
                  <th className="px-4 py-2">Package</th>
                  <th className="px-3 py-2 text-right">Setup</th>
                  <th className="px-4 py-2 text-right">Monthly</th>
                </tr>
              </thead>
              <tbody>
                {PACKAGES.map(([name, what, setup, monthly]) => (
                  <tr key={name} className="border-b border-line">
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{name}</p>
                      <p className="text-[13px] text-muted">{what}</p>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">{setup}</td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">{monthly}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-3 text-[13px] text-muted">
            Monthly fee includes hosting, AI usage, maintenance, updates and support. WhatsApp message fees are extra, at Meta’s price with
            no markup.
          </p>
        </Section>
        <div className="grid gap-4 md:grid-cols-3">
          {TIMELINE.map(([m, what]) => (
            <Card key={m} className="p-4">
              <p className="font-display text-lg">{m}</p>
              <p className="text-sm">{what}</p>
            </Card>
          ))}
        </div>
        <p className="text-sm text-muted">This application is a demonstration of the planned product, with sample data.</p>
      </div>
    </>
  )
}
