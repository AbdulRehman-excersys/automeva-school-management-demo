'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Dialog } from 'radix-ui'
import { useEffect, useState, type ReactNode } from 'react'
import {
  Bell,
  BookOpen,
  CalendarDays,
  ChartColumn,
  ChevronDown,
  ClipboardCheck,
  GraduationCap,
  House,
  Library,
  Menu as MenuIcon,
  MessageCircle,
  UserPlus,
  MessagesSquare,
  NotebookPen,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  UserRound,
  Users,
  Wallet,
  X,
  Globe,
  Moon,
  Sun,
  Play,
  type LucideIcon,
} from 'lucide-react'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import { REGIONS } from '@/data/regions'
import { Tour, tourSteps } from './tour'
import { canAccess, isManager, navFor, ROLE_LABEL } from '@/lib/permissions'
import { TODAY } from '@/lib/dates'
import { formatDate } from '@/lib/format'
import { className, classesForTeacher, enrolled, fullName, subjectName } from '@/services/selectors'
import { notificationsFor } from '@/services/notifications'
import { cn } from '@/lib/utils'
import type { Region, Role } from '@/types'
import { Logo } from '@/components/shared/logo'
import { Avatar, Button, Empty, LinkButton } from '@/components/ui/basics'
import { Confirm, Menu, MenuItem, Modal, Tip, Toaster, TooltipProvider } from '@/components/ui/overlays'

const ICONS: Record<string, LucideIcon> = {
  home: House,
  students: GraduationCap,
  staff: Users,
  academics: Library,
  calendar: CalendarDays,
  attendance: ClipboardCheck,
  learning: BookOpen,
  assignments: NotebookPen,
  grades: ChartColumn,
  messages: MessagesSquare,
  fees: Wallet,
  reports: ChartColumn,
  ai: Sparkles,
  settings: Settings,
  admissions: UserPlus,
  chat: MessageCircle,
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const role = useStore((s) => s.role)
  const settings = useStore((s) => s.data.settings)
  const year = useStore((s) => s.data.academicYears.find((y) => y.id === s.data.settings.currentYearId))
  const region = useStore((s) => s.data.region)
  const nav = navFor(role, region)
  const path = usePathname()
  return (
    <div className="flex h-full flex-col bg-night text-white">
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-3">
        <Logo size={38} />
        <div>
          <p className="font-display text-xl leading-none">Automeva</p>
          <p className="mt-1 text-[13px] text-marigold">EduFlow AI</p>
        </div>
      </div>
      <div className="mx-3 mb-2 flex items-center gap-2.5 rounded-md bg-white/8 p-2">
        <span
          title="School logo placeholder"
          className="flex size-9 shrink-0 items-center justify-center rounded-md bg-marigold font-display font-semibold text-night"
        >
          {settings.logoText}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium">{settings.schoolName}</p>
          <p className="text-xs text-white/65">Academic year {year?.name}</p>
        </div>
      </div>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {nav.map((item, i) => {
          const Icon = ICONS[item.icon] ?? House
          const active = item.href === '/' ? path === '/' : path.startsWith(item.href)
          return (
            <div key={item.href}>
              {item.group && item.group !== nav[i - 1]?.group && <p className="mt-3 mb-1 px-2.5 text-xs text-white/50">{item.group}</p>}
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2.5 rounded-md border-l-2 px-2.5 py-[7px] text-sm transition-colors',
                  active ? 'border-marigold bg-white/14 font-medium' : 'border-transparent text-white/75 hover:bg-white/7 hover:text-white',
                )}
              >
                <Icon size={16} aria-hidden /> {item.label}
              </Link>
            </div>
          )
        })}
      </nav>
    </div>
  )
}

function GlobalSearch() {
  const data = useStore((s) => s.data)
  const role = useStore((s) => s.role)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const router = useRouter()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  // Results are limited to what the current role can open.
  const mine = role === 'teacher' ? classesForTeacher(data, DEMO.teacherId).map((c) => c.id) : null
  const myClass = data.students.find((s) => s.id === DEMO.studentId)?.classId
  const items = [
    ...navFor(role, data.region).map((n) => ({ kind: 'Page', label: n.label, href: n.href })),
    ...(canAccess(role, '/students')
      ? enrolled(data)
          .filter((s) => !mine || mine.includes(s.classId))
          .map((s) => ({ kind: `Student, ${className(data, s.classId)}`, label: fullName(s), href: `/students/${s.id}` }))
      : []),
    ...(canAccess(role, '/staff') ? data.teachers.map((t) => ({ kind: t.title, label: t.name, href: `/staff/${t.id}` })) : []),
    ...(canAccess(role, '/learning')
      ? data.classes
          .filter((c) => (role === 'student' ? c.id === myClass : true))
          .flatMap((c) =>
            Object.entries(c.teaching)
              .filter(([, t]) => role !== 'teacher' || t === DEMO.teacherId)
              .map(([sid]) => ({
                kind: 'Course',
                label: `${subjectName(data, sid)}, ${className(data, c.id)}`,
                href: `/learning/${c.id}.${sid}`,
              })),
          )
      : []),
    ...(canAccess(role, '/assignments') && role !== 'parent'
      ? data.assignments
          .filter((a) => (mine ? a.teacherId === DEMO.teacherId : role === 'student' ? a.classId === myClass : true))
          .map((a) => ({ kind: `Assignment, ${className(data, a.classId)}`, label: a.title, href: `/assignments/${a.id}` }))
      : []),
  ]
  const term = q.trim().toLowerCase()
  const found = (term ? items.filter((i) => `${i.label} ${i.kind}`.toLowerCase().includes(term)) : items).slice(0, 8)
  const go = (href: string) => {
    setOpen(false)
    setQ('')
    router.push(href)
  }
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Search"
        className="flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-sm text-muted hover:bg-sunken xl:w-64"
      >
        <Search size={15} />
        <span className="hidden xl:inline">Search</span>
        <kbd className="ml-auto hidden rounded-sm bg-sunken px-1.5 text-xs xl:inline">⌘K</kbd>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Search">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (found[0]) go(found[0].href)
          }}
        >
          <input
            autoFocus
            className="field-input"
            aria-label="Search pages and records"
            placeholder="Students, courses, pages"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </form>
        <ul className="mt-3">
          {found.map((r) => (
            <li key={r.href}>
              <button
                onClick={() => go(r.href)}
                className="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-sm hover:bg-sunken"
              >
                <span>{r.label}</span>
                <span className="text-xs text-muted">{r.kind}</span>
              </button>
            </li>
          ))}
        </ul>
        {!found.length && <Empty title="No matches" hint="Try a name, a subject or a page." />}
      </Modal>
    </>
  )
}

function Topbar({ onMenu, onTour }: { onMenu: () => void; onTour: () => void }) {
  const role = useStore((s) => s.role)
  const data = useStore((s) => s.data)
  const read = useStore((s) => s.read)
  const childId = useStore((s) => s.childId)
  const { setRole, markRead, reset, notify } = useStore.getState()
  const router = useRouter()
  const path = usePathname()
  const [confirm, setConfirm] = useState(false)
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const toggleDark = () => {
    document.documentElement.classList.toggle('dark', !dark)
    try {
      localStorage.setItem('eduflow-theme', dark ? 'light' : 'dark')
    } catch {
      // The choice simply is not remembered.
    }
    setDark(!dark)
  }
  const sample = (r: Region) => {
    useStore.getState().setRegion(r)
    router.push('/')
    notify(`Sample school: ${REGIONS[r].label}`)
  }
  const notes = notificationsFor(data, role, childId)
  const unread = notes.filter((n) => !read.includes(n.id))
  const change = (r: Role) => {
    setRole(r)
    router.push('/')
    notify(`Now viewing as ${ROLE_LABEL[r]}`)
  }
  const section = navFor(role, data.region).find((n) => n.href !== '/' && path.startsWith(n.href))
  const name = data.personas[role]
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-5">
        <Button variant="ghost" className="px-2 lg:hidden" aria-label="Open navigation" onClick={onMenu}>
          <MenuIcon size={19} />
        </Button>
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1 text-sm text-muted">
          <ol className="flex items-center gap-1.5">
            <li className="max-sm:hidden">
              <Link href="/" className="hover:text-ink">
                Home
              </Link>
            </li>
            {section && (
              <>
                <li aria-hidden className="max-sm:hidden">
                  /
                </li>
                <li className="truncate">
                  <Link href={section.href} className="text-ink hover:underline">
                    {section.label}
                  </Link>
                </li>
              </>
            )}
            {path.split('/').length > 2 && <li className="max-md:hidden">/ Details</li>}
          </ol>
        </nav>
        <GlobalSearch />
        <Button variant="primary" className="max-sm:hidden" aria-label="Start presenter tour" onClick={onTour}>
          <Play size={14} />
          <span className="max-xl:hidden">Present</span>
        </Button>
        <Menu
          label="Choose sample school"
          trigger={
            <button className="flex h-9 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm font-medium uppercase hover:bg-sunken">
              <Globe size={17} />
              <span className="max-md:hidden">{data.region === 'pk' ? 'PK' : data.region}</span>
            </button>
          }
        >
          <p className="px-2.5 py-1.5 text-xs text-muted">Sample school. Switching starts it fresh.</p>
          {(Object.keys(REGIONS) as Region[]).map((r) => (
            <MenuItem key={r} active={r === data.region} onSelect={() => sample(r)}>
              {REGIONS[r].label}
            </MenuItem>
          ))}
        </Menu>
        <button
          aria-label={dark ? 'Use light theme' : 'Use dark theme'}
          onClick={toggleDark}
          className="flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-sunken max-sm:hidden"
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <Menu
          label="Switch demo role"
          trigger={
            <button className="flex h-9 items-center gap-1.5 rounded-md border border-marigold bg-marigold-soft px-2.5 text-sm">
              <span className="font-semibold text-warn max-sm:hidden">
                Demo<span className="max-md:hidden"> mode</span>:
              </span>
              <span className="max-w-28 truncate font-medium sm:max-w-none">{role === 'admin' ? 'Administrator' : ROLE_LABEL[role]}</span>
              <ChevronDown size={14} />
            </button>
          }
        >
          <p className="px-2.5 py-1.5 text-xs text-muted">View the demo as. This is not a sign-in.</p>
          {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
            <MenuItem key={r} active={r === role} onSelect={() => change(r)}>
              <UserRound size={15} />
              <span className="flex-1">{ROLE_LABEL[r]}</span>
              <span className="text-xs text-muted">{data.personas[r]}</span>
            </MenuItem>
          ))}
        </Menu>
        <Menu
          label={`Notifications, ${unread.length} unread`}
          trigger={
            <button className="relative flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-sunken">
              <Bell size={18} />
              {unread.length > 0 && (
                <span className="absolute top-1 right-1 min-w-4 rounded-full bg-bad px-1 text-[10px] leading-4 text-white">
                  {unread.length}
                </span>
              )}
            </button>
          }
        >
          <p className="px-2.5 py-1.5 text-sm font-semibold">Notifications</p>
          {notes.map((n) => (
            <MenuItem
              key={n.id}
              onSelect={() => {
                markRead([n.id])
                router.push(n.href)
              }}
            >
              <span aria-hidden className={cn('size-2 shrink-0 rounded-full', read.includes(n.id) ? 'bg-line' : 'bg-brand')} />
              <span>{n.text}</span>
            </MenuItem>
          ))}
          {!notes.length && <p className="px-2.5 py-3 text-sm text-muted">You’re up to date.</p>}
          {unread.length > 0 && (
            <MenuItem onSelect={() => markRead(notes.map((n) => n.id))}>
              <span className="w-full text-center font-medium text-brand">Mark all as read</span>
            </MenuItem>
          )}
        </Menu>
        {isManager(role) && (
          <Tip label="School settings">
            <LinkButton href="/settings" variant="ghost" className="px-2 max-md:hidden" aria-label="School settings">
              <Settings size={18} />
            </LinkButton>
          </Tip>
        )}
        <Menu
          label="Profile menu"
          trigger={
            <button className="shrink-0 rounded-full">
              <Avatar name={name} />
            </button>
          }
        >
          <div className="px-2.5 py-2">
            <p className="text-sm font-semibold">{name}</p>
            <p className="text-xs text-muted">{ROLE_LABEL[role]}</p>
            <p className="mt-1 text-xs text-muted">
              Demo date {formatDate(TODAY, data.settings)}, {data.settings.timezone}
            </p>
          </div>
          {isManager(role) && (
            <MenuItem onSelect={() => router.push('/settings')}>
              <Settings size={15} /> School settings
            </MenuItem>
          )}
          <MenuItem onSelect={() => setConfirm(true)}>
            <RotateCcw size={15} /> Reset demo data
          </MenuItem>
        </Menu>
      </div>
      <Confirm
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Reset demo data?"
        body="All changes made in this browser are discarded and the original sample school is restored."
        action="Reset data"
        onConfirm={() => {
          reset()
          notify('Sample data restored')
        }}
      />
    </header>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname()
  const role = useStore((s) => s.role)
  const [ready, setReady] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [tour, setTour] = useState<number | null>(null)
  const region = useStore((s) => s.data.region)
  const startTour = () => {
    const first = tourSteps(region)[0]!
    useStore.getState().setRole(first.role)
    router.push(first.href)
    setTour(0)
  }
  const router = useRouter()
  useEffect(() => {
    try {
      document.documentElement.classList.toggle('dark', localStorage.getItem('eduflow-theme') === 'dark')
    } catch {
      // Storage can be blocked; the light theme is used.
    }
    Promise.resolve(useStore.persist.rehydrate()).finally(() => setReady(true))
  }, [])

  if (!ready) {
    return (
      <div role="status" className="flex min-h-dvh items-center justify-center">
        <div className="flex animate-pulse flex-col items-center gap-3">
          <Logo size={56} />
          <p className="font-display text-xl text-brand">Opening EduFlow AI…</p>
        </div>
      </div>
    )
  }
  return (
    <TooltipProvider delayDuration={200}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="lg:pl-60">
        <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 lg:block">
          <Sidebar />
        </aside>
        <Dialog.Root open={drawer} onOpenChange={setDrawer}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 animate-fade bg-night/50" />
            <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-64 animate-drawer-left">
              <Dialog.Title className="sr-only">Navigation</Dialog.Title>
              <Dialog.Close aria-label="Close navigation" className="absolute top-3 right-3 rounded-md p-1.5 text-white hover:bg-white/10">
                <X size={18} />
              </Dialog.Close>
              <Sidebar onNavigate={() => setDrawer(false)} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Topbar onMenu={() => setDrawer(true)} onTour={startTour} />
        <main id="main" key={`${role}:${path}`} className="mx-auto w-full max-w-[1320px] animate-enter px-3 py-5 sm:px-5">
          {canAccess(role, path, region) ? (
            children
          ) : (
            <Empty
              title={`This page isn’t part of the ${ROLE_LABEL[role]} view`}
              hint="Switch role at the top of the screen, or go back to your dashboard."
              action={
                <LinkButton href="/" variant="primary">
                  Go to dashboard
                </LinkButton>
              }
            />
          )}
        </main>
      </div>
      {tour !== null && <Tour step={tour} onStep={setTour} />}
      <Toaster />
    </TooltipProvider>
  )
}
