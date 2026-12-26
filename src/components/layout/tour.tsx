'use client'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useStore } from '@/store'
import { Button } from '@/components/ui/basics'
import type { Region, Role } from '@/types'

interface Step {
  role: Role
  href: string
  title: string
  say: string
}

export function tourSteps(region: Region): Step[] {
  const steps: Step[] = [
    { role: 'admin', href: '/', title: 'One screen for the school', say: 'Admissions, attendance, work and fees for today, in one place.' },
    {
      role: 'admin',
      href: '/chatbot',
      title: 'Admissions that answer at any hour',
      say:
        region === 'pk'
          ? 'Parents ask in Urdu or English and get a reply at once.'
          : 'Parents get an answer at once and the office gets the lead.',
    },
    {
      role: 'admin',
      href: '/admissions',
      title: 'No enquiry is forgotten',
      say: 'Each family has a stage and a follow-up date. Enrolling takes one click.',
    },
    {
      role: 'student',
      href: '/',
      title: 'Students want to come back',
      say: 'Points, streaks, badges and a clear path show what to do next.',
    },
    {
      role: 'student',
      href: '/tutor',
      title: 'A tutor that guides',
      say: 'Lessons step by step, quizzes that adjust, and hints instead of answers.',
    },
    {
      role: 'teacher',
      href: '/tutor',
      title: 'Teachers stay in control',
      say: 'They choose the topics, see weak areas and check safety flags.',
    },
    { role: 'parent', href: '/', title: 'Parents see it all', say: 'Progress, homework, feedback and fees for each child.' },
    { role: 'principal', href: '/', title: 'Leaders act early', say: 'Falling results and attendance show up before the end of term.' },
  ]
  if (region === 'pk')
    steps.push({ role: 'admin', href: '/pilot', title: 'Start small', say: 'Three months, a fixed price, then you decide.' })
  return steps
}

export function Tour({ step, onStep }: { step: number; onStep: (n: number | null) => void }) {
  const region = useStore((s) => s.data.region)
  const router = useRouter()
  const steps = tourSteps(region)
  const current = steps[step]
  if (!current) return null
  const go = (n: number) => {
    const next = steps[n]!
    useStore.getState().setRole(next.role)
    router.push(next.href)
    onStep(n)
  }
  return (
    <aside
      aria-label="Presenter tour"
      className="no-print fixed right-3 bottom-3 z-40 w-[min(22rem,calc(100vw-1.5rem))] animate-enter rounded-lg border border-white/15 bg-night p-4 text-white shadow-xl"
    >
      <div className="flex items-center justify-between gap-2 text-xs text-white/70">
        <span>
          Step {step + 1} of {steps.length}
        </span>
        <button aria-label="Close tour" className="rounded-sm p-1 hover:bg-white/15" onClick={() => onStep(null)}>
          <X size={15} />
        </button>
      </div>
      <p className="font-display text-lg leading-snug font-semibold">{current.title}</p>
      <p className="mt-1 text-sm text-white/85">{current.say}</p>
      <div className="mt-3 flex justify-between gap-2">
        <Button size="sm" disabled={step === 0} onClick={() => go(step - 1)}>
          <ChevronLeft size={14} /> Back
        </Button>
        {step < steps.length - 1 ? (
          <Button size="sm" variant="primary" onClick={() => go(step + 1)}>
            Next <ChevronRight size={14} />
          </Button>
        ) : (
          <Button size="sm" variant="primary" onClick={() => onStep(null)}>
            Finish
          </Button>
        )}
      </div>
    </aside>
  )
}
