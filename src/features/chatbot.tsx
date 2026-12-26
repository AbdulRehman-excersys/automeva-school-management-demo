'use client'
import { ArrowUp, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useStore } from '@/store'
import { money } from '@/lib/format'
import { REGIONS } from '@/data/regions'
import { botReply, greeting, QUICK, type Draft } from '@/services/admissions'
import type { Lang } from '@/data/tutor-content'
import { Badge, Button, Card, LinkButton, PageHeader, Picker, Section } from '@/components/ui/basics'
import { useData } from '@/components/shared/common'
import { cn } from '@/lib/utils'

type Channel = 'Website' | 'WhatsApp'
interface Msg {
  me: boolean
  text: string
}

export function Chatbot() {
  const data = useData()
  const region = REGIONS[data.region]
  const [channel, setChannel] = useState<Channel>(region.channel)
  const [lang, setLang] = useState<Lang>('en')
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [draft, setDraft] = useState<Draft>({ step: 'idle' })
  const [text, setText] = useState('')
  const [saved, setSaved] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const school = data.settings.schoolName
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [msgs])

  const reset = () => {
    setMsgs([])
    setDraft({ step: 'idle' })
    setSaved(false)
  }
  const send = (value: string) => {
    if (!value.trim()) return
    const periods = data.settings.periods
    const turn = botReply(value, draft, lang, {
      tuition: money(data.invoices.find((i) => i.category === 'Tuition')?.amount ?? 0, data.settings),
      documents: region.documents,
      timings: `${periods[0]?.start} – ${periods.at(-1)?.end}`,
    })
    setMsgs((m) => [...m, { me: true, text: value.trim() }, { me: false, text: turn.text }])
    setDraft(turn.draft)
    setText('')
    if (turn.lead) {
      useStore.getState().addEnquiry({ ...turn.lead, source: channel, language: lang, note: `Collected by the ${channel} chatbot.` })
      setSaved(true)
    }
  }
  const dir = lang === 'ur' ? 'rtl' : 'ltr'

  return (
    <>
      <PageHeader
        title="Admissions chatbot"
        description="What a parent sees. Type as the parent would."
        actions={
          <Badge tone="warn" className="px-2 py-1">
            Demo: scripted replies, nothing is sent
          </Badge>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,420px)_1fr]">
        <Card className="overflow-hidden">
          <div
            className={cn(
              'flex items-center justify-between gap-2 px-4 py-3 text-white',
              channel === 'WhatsApp' ? 'bg-[#0b5c4b]' : 'bg-night',
            )}
          >
            <div>
              <p className="font-semibold">{school}</p>
              <p className="text-xs text-white/70">{channel === 'WhatsApp' ? 'WhatsApp preview' : 'Website chat preview'}</p>
            </div>
            <button aria-label="Start again" className="rounded-md p-1.5 hover:bg-white/15" onClick={reset}>
              <RotateCcw size={16} />
            </button>
          </div>
          <div
            ref={box}
            dir={dir}
            lang={lang}
            aria-live="polite"
            className={cn('h-96 space-y-2 overflow-y-auto p-3', channel === 'WhatsApp' ? 'bg-[#efe7dd]' : 'bg-canvas')}
          >
            {[{ me: false, text: greeting(lang, school, region.greeting) }, ...msgs].map((m, i) => (
              <p
                key={i}
                dir="auto"
                className={cn(
                  'w-fit max-w-[85%] animate-enter rounded-lg px-3 py-2 text-sm shadow-sm',
                  m.me ? (channel === 'WhatsApp' ? 'ms-auto bg-[#d9fdd3] text-[#111]' : 'ms-auto bg-brand text-white') : 'bg-surface',
                )}
              >
                {m.text}
              </p>
            ))}
          </div>
          <div dir={dir} className="flex gap-1.5 overflow-x-auto border-t border-line p-2">
            {QUICK[lang].map((q) => (
              <Button key={q} size="sm" className="shrink-0" onClick={() => send(q)}>
                {q}
              </Button>
            ))}
          </div>
          <form
            dir={dir}
            className="flex gap-2 border-t border-line p-2"
            onSubmit={(e) => {
              e.preventDefault()
              send(text)
            }}
          >
            <input
              className="field-input"
              aria-label="Message"
              placeholder={lang === 'en' ? 'Type a message' : 'پیغام لکھیں'}
              value={text}
              maxLength={200}
              onChange={(e) => setText(e.target.value)}
            />
            <Button type="submit" variant="primary" aria-label="Send" disabled={!text.trim()}>
              <ArrowUp size={16} />
            </Button>
          </form>
        </Card>
        <div className="space-y-4">
          <Section title="Preview settings">
            <div className="flex flex-wrap gap-3">
              <Picker
                label="Channel"
                value={channel}
                onChange={(v) => {
                  setChannel(v as Channel)
                  reset()
                }}
                options={['WhatsApp', 'Website'].map((v) => ({ value: v, label: v }))}
              />
              {region.languages.length > 1 && (
                <Picker
                  label="Language"
                  value={lang}
                  onChange={(v) => {
                    setLang(v as Lang)
                    reset()
                  }}
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'ur', label: 'اردو (Urdu)' },
                  ]}
                />
              )}
            </div>
          </Section>
          <Section title="What happens next">
            <p className="text-sm">
              Tap “Apply for admission” and answer the four questions. The enquiry appears in Admissions with a follow-up date.
            </p>
            {saved && (
              <p role="status" className="mt-3 rounded-md bg-good-soft p-3 text-sm font-medium text-good">
                Enquiry saved to Admissions.
              </p>
            )}
            <LinkButton href="/admissions" className="mt-3">
              Open Admissions
            </LinkButton>
          </Section>
        </div>
      </div>
    </>
  )
}
