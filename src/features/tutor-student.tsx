'use client'
import { ArrowUp, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '@/store'
import { REGIONS } from '@/data/regions'
import { DEMO } from '@/data/seed'
import { chaptersFor, type Chapter, type Lang } from '@/data/tutor-content'
import { helpReply, newHelp, nextLevel, pickQuestion } from '@/services/tutor'
import { Badge, Button, Card, Empty, PageHeader, Picker, Progress } from '@/components/ui/basics'
import { Tabs } from '@/components/ui/overlays'
import { useData } from '@/components/shared/common'
import { cn } from '@/lib/utils'

const UI = {
  en: {
    learn: 'Explain the lesson',
    practise: 'Practice quiz',
    help: 'Homework help',
    next: 'Next step',
    again: 'Start again',
    start: 'Start practice',
    nextQ: 'Next question',
    level: 'Level',
    done: 'Practice finished',
    right: 'Correct.',
    wrong: 'Not quite.',
    ask: 'Type your homework question',
    hint: 'I give hints, not answers. Try: 3x + 5 = 20',
  },
  ur: {
    learn: 'سبق سمجھیں',
    practise: 'مشق',
    help: 'ہوم ورک میں مدد',
    next: 'اگلا قدم',
    again: 'دوبارہ شروع کریں',
    start: 'مشق شروع کریں',
    nextQ: 'اگلا سوال',
    level: 'درجہ',
    done: 'مشق مکمل',
    right: 'درست۔',
    wrong: 'ٹھیک نہیں۔',
    ask: 'اپنا ہوم ورک کا سوال لکھیں',
    hint: 'میں اشارے دیتا ہوں، جواب نہیں۔ مثلاً: 3x + 5 = 20',
  },
}
const QUIZ_LENGTH = 4

function Learn({ chapter, lang }: { chapter: Chapter; lang: Lang }) {
  const [shown, setShown] = useState(1)
  return (
    <Card className="space-y-3 p-4" dir={lang === 'ur' ? 'rtl' : 'ltr'} lang={lang}>
      <ol className="space-y-2">
        {chapter.steps.slice(0, shown).map((s, i) => (
          <li key={i} className="flex animate-enter gap-3 rounded-md bg-sunken p-3">
            <span className="font-display text-lg text-brand">{i + 1}</span>
            <p className="leading-8">{s[lang]}</p>
          </li>
        ))}
      </ol>
      {shown < chapter.steps.length ? (
        <Button variant="primary" onClick={() => setShown(shown + 1)}>
          {UI[lang].next}
        </Button>
      ) : (
        <Button onClick={() => setShown(1)}>{UI[lang].again}</Button>
      )}
    </Card>
  )
}

function Practice({ chapter, lang, studentId }: { chapter: Chapter; lang: Lang; studentId: string }) {
  const [asked, setAsked] = useState<number[]>([])
  const [current, setCurrent] = useState<number | null>(null)
  const [level, setLevel] = useState<1 | 2 | 3>(2)
  const [choice, setChoice] = useState<number | null>(null)
  const [correct, setCorrect] = useState(0)
  const question = current === null ? null : chapter.questions[current]!
  const t = UI[lang]
  const finished = current === null && asked.length >= QUIZ_LENGTH

  const serve = (lvl: number, used: number[]) => {
    const i = pickQuestion(chapter.questions, lvl, used)
    setCurrent(i)
    if (i !== null) setAsked([...used, i])
    setChoice(null)
  }
  const start = () => {
    setCorrect(0)
    setLevel(2)
    serve(2, [])
  }
  const answer = (i: number) => {
    if (!question || choice !== null) return
    setChoice(i)
    const right = i === question.answer
    if (right) setCorrect(correct + 1)
    setLevel(nextLevel(level, right))
    if (asked.length >= QUIZ_LENGTH) useStore.getState().logTutor(studentId, chapter.id, correct + (right ? 1 : 0), asked.length)
  }

  return (
    <Card className="space-y-3 p-4" dir={lang === 'ur' ? 'rtl' : 'ltr'} lang={lang}>
      {!question ? (
        <>
          {finished && (
            <p className="font-display text-xl">
              {t.done}: {correct}/{asked.length}
            </p>
          )}
          <Button variant="primary" onClick={start}>
            {finished ? t.again : t.start}
          </Button>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <Badge tone="brand">
              {t.level} {question.level}
            </Badge>
            <span className="text-sm text-muted">
              {asked.length}/{QUIZ_LENGTH}
            </span>
          </div>
          <Progress value={(asked.length / QUIZ_LENGTH) * 100} label="Quiz progress" />
          <p className="text-lg font-medium" dir="auto">
            {question.prompt[lang]}
          </p>
          <div className="grid gap-2">
            {question.options.map((o, i) => (
              <button
                key={o}
                dir="ltr"
                disabled={choice !== null}
                onClick={() => answer(i)}
                className={cn(
                  'rounded-md border border-line px-3 py-2.5 text-center text-sm hover:bg-brand-soft disabled:hover:bg-transparent',
                  choice !== null && i === question.answer && 'border-good bg-good-soft font-semibold',
                  choice === i && i !== question.answer && 'border-bad bg-bad-soft',
                )}
              >
                {o}
              </button>
            ))}
          </div>
          {choice !== null && (
            <div role="status" className="space-y-2">
              <p className="text-sm">
                <strong>{choice === question.answer ? t.right : t.wrong}</strong> {question.explain[lang]}
              </p>
              <Button variant="primary" onClick={() => (asked.length >= QUIZ_LENGTH ? setCurrent(null) : serve(level, asked))}>
                {t.nextQ}
              </Button>
            </div>
          )}
        </>
      )}
    </Card>
  )
}

function Helper({ lang, studentId }: { lang: Lang; studentId: string }) {
  const [help, setHelp] = useState(newHelp)
  const [msgs, setMsgs] = useState<{ me: boolean; text: string }[]>([])
  const [text, setText] = useState('')
  const t = UI[lang]
  const send = () => {
    if (!text.trim()) return
    const out = helpReply(text, help, lang)
    setHelp(out.state)
    setMsgs((m) => [...m, { me: true, text: text.trim() }, { me: false, text: out.reply.text }])
    if (out.reply.flag) useStore.getState().flagMessage(studentId, out.reply.flag)
    setText('')
  }
  return (
    <Card className="space-y-3 p-4" dir={lang === 'ur' ? 'rtl' : 'ltr'} lang={lang}>
      <p className="text-sm text-muted">{t.hint}</p>
      <div aria-live="polite" className="space-y-2">
        {msgs.map((m, i) => (
          <p
            key={i}
            dir="auto"
            className={cn(
              'w-fit max-w-[85%] animate-enter rounded-lg px-3 py-2 text-sm',
              m.me ? 'ms-auto bg-brand text-white' : 'bg-sunken',
            )}
          >
            {m.text}
          </p>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        <input
          className="field-input"
          aria-label="Homework question"
          placeholder={t.ask}
          value={text}
          maxLength={120}
          dir="auto"
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" variant="primary" aria-label="Send question" disabled={!text.trim()}>
          <ArrowUp size={16} />
        </Button>
      </form>
    </Card>
  )
}

export function TutorStudent() {
  const data = useData()
  const [lang, setLang] = useState<Lang>('en')
  const [chapterId, setChapter] = useState('')
  const me = data.students.find((s) => s.id === DEMO.studentId)!
  const chapters = chaptersFor(me.classId).filter((c) => !data.tutor.off.includes(c.id))
  const chapter = chapters.find((c) => c.id === chapterId) ?? chapters[0]
  const allowed = data.tutor.pilot.includes(me.id) && data.tutor.consent[me.id]
  return (
    <>
      <PageHeader
        title="AI tutor"
        description={`Hello ${me.firstName}. Pick a topic your teacher has opened.`}
        actions={
          <Badge tone="warn" className="px-2 py-1">
            Demo tutor: scripted, no AI model connected
          </Badge>
        }
      />
      {!allowed ? (
        <Empty title="Ask a parent to agree first" hint="The tutor opens once a parent has given consent." />
      ) : !chapter ? (
        <Empty title="No topics are open" hint="Your teacher has not switched any on." />
      ) : (
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap gap-3">
            <Picker
              label="Topic"
              value={chapter.id}
              onChange={setChapter}
              options={chapters.map((c) => ({ value: c.id, label: c.title[lang] }))}
            />
            {REGIONS[data.region].languages.length > 1 && (
              <Picker
                label="Language"
                value={lang}
                onChange={(v) => setLang(v as Lang)}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'ur', label: 'اردو (Urdu)' },
                ]}
              />
            )}
          </div>
          <Tabs
            tabs={[
              { id: 'learn', label: UI[lang].learn, content: <Learn key={chapter.id + lang} chapter={chapter} lang={lang} /> },
              {
                id: 'practise',
                label: UI[lang].practise,
                content: <Practice key={chapter.id} chapter={chapter} lang={lang} studentId={me.id} />,
              },
              { id: 'help', label: UI[lang].help, content: <Helper key={lang} lang={lang} studentId={me.id} /> },
            ]}
          />
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <ShieldCheck size={14} /> School topics only, no open internet. Worrying messages go to a teacher.
          </p>
        </div>
      )}
    </>
  )
}
