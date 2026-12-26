'use client'
import { ArrowUp, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import { answer, PROMPTS, type Answer } from '@/services/assistant'
import { Badge, Button, Card, LinkButton, PageHeader } from '@/components/ui/basics'
import { Chart } from '@/components/charts/charts'

interface Turn {
  id: number
  q: string
  a?: Answer
}

function AnswerCard({ a }: { a: Answer }) {
  return (
    <Card className="animate-enter space-y-3 p-4">
      <h2 className="font-display text-lg">{a.title}</h2>
      <p className="text-sm">{a.summary}</p>
      {a.bars && <Chart kind="rows" title={a.bars.title} unit={a.bars.unit} data={a.bars.data} />}
      {a.table && a.table.rows.length > 0 && (
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="bg-canvas text-left">
                {a.table.columns.map((c) => (
                  <th key={c} className="px-2.5 py-1.5 font-semibold">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {a.table.rows.map((r, i) => (
                <tr key={i} className="border-t border-line align-top">
                  {r.map((c, j) => (
                    <td key={j} className="px-2.5 py-1.5">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {a.bullets && (
        <div>
          <h3 className="text-[13px] font-semibold">{a.bullets.title}</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
            {a.bullets.items.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      )}
      {a.link && (
        <LinkButton href={a.link.href} size="sm">
          {a.link.label}
        </LinkButton>
      )}
    </Card>
  )
}

export function Assistant() {
  const role = useStore((s) => s.role)
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const busy = turns.some((t) => !t.a)

  const ask = (q: string) => {
    const question = q.trim()
    if (!question) return
    const id = Date.now()
    setText('')
    setTurns((t) => [...t.filter((x) => x.a), { id, q: question }])
    clearTimeout(timer.current)
    // A short pause so the typing indicator is visible; the answer is computed locally.
    timer.current = setTimeout(() => {
      const a = answer(question, useStore.getState().data, { role, teacherId: DEMO.teacherId })
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, a } : x)))
    }, 650)
  }
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('q')
    const start = setTimeout(() => asked && ask(asked), 0)
    return () => {
      clearTimeout(start)
      clearTimeout(timer.current)
    }
    // Runs once for a question passed in the link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [turns])

  return (
    <>
      <PageHeader
        title={role === 'principal' ? 'AI insights' : 'AI school assistant'}
        description="Ask about attendance, results, homework and reports"
        actions={
          <Badge tone="warn" className="px-2 py-1">
            <Sparkles size={13} /> Demo AI: rule-based, no model connected
          </Badge>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_300px]">
        <div className="flex min-w-0 flex-col gap-3">
          <div aria-live="polite" className="space-y-3">
            {!turns.length && (
              <Card className="p-6 text-sm text-muted">
                Choose a suggested question or type your own. Answers are worked out from the sample school data
                {role === 'teacher' ? ' for your classes' : ''}.
              </Card>
            )}
            {turns.map((t) => (
              <div key={t.id} className="space-y-2">
                <p className="ml-auto w-fit max-w-[85%] animate-enter rounded-lg bg-brand px-3.5 py-2 text-sm text-white">{t.q}</p>
                {t.a ? (
                  <AnswerCard a={t.a} />
                ) : (
                  <div
                    role="status"
                    aria-label="Assistant is preparing an answer"
                    className="flex w-fit gap-1.5 rounded-lg border border-line bg-surface px-4 py-3"
                  >
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="size-2 animate-bounce rounded-full bg-brand" style={{ animationDelay: `${i * 120}ms` }} />
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div ref={end} />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              ask(text)
            }}
            className="sticky bottom-3 flex gap-2 rounded-lg border border-line bg-surface p-2 shadow-lg"
          >
            <input
              className="field-input border-0"
              aria-label="Ask the assistant"
              placeholder="Ask about your school"
              value={text}
              maxLength={200}
              onChange={(e) => setText(e.target.value)}
            />
            <Button type="submit" variant="primary" disabled={!text.trim() || busy} aria-label="Ask">
              <ArrowUp size={16} />
            </Button>
          </form>
        </div>
        <Card className="p-2 max-lg:order-first">
          <h2 className="px-2 py-1.5 text-sm font-semibold">Suggested questions</h2>
          <ul className="max-lg:flex max-lg:overflow-x-auto max-lg:gap-1.5">
            {PROMPTS.map((p) => (
              <li key={p} className="max-lg:shrink-0">
                <button
                  disabled={busy}
                  onClick={() => ask(p)}
                  className="w-full rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-brand-soft disabled:opacity-50 max-lg:border max-lg:border-line max-lg:whitespace-nowrap"
                >
                  {p}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
