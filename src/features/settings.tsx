'use client'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useStore, uid } from '@/store'
import { TODAY } from '@/lib/dates'
import { formatDate, money } from '@/lib/format'
import { gradeLabel, activeScale } from '@/services/selectors'
import { periodError } from '@/services/settings'
import type { DateFormat, GradeBand, Period, Settings } from '@/types'
import { Button, LinkButton, PageHeader, Section } from '@/components/ui/basics'
import { Confirm, Tabs } from '@/components/ui/overlays'
import { useData } from '@/components/shared/common'
import { YearGroups, YearsAndTerms } from './academics'
import { NotificationPreferences } from './communication'

const profile = z.object({
  schoolName: z.string().trim().min(3, 'Enter the school name'),
  logoText: z.string().trim().min(1, 'Enter 1 to 3 letters').max(3, 'Enter 1 to 3 letters'),
  timezone: z.string(),
  locale: z.string(),
  dateFormat: z.string(),
  currency: z.string(),
  currentYearId: z.string(),
})
const OPTIONS = {
  timezone: ['Europe/London', 'Europe/Paris', 'Asia/Dubai', 'Asia/Karachi', 'Asia/Singapore', 'America/New_York'].map((v) => [v, v]),
  locale: [
    ['en-PK', 'English (Pakistan)'],
    ['en-GB', 'English (United Kingdom)'],
    ['en-US', 'English (United States)'],
    ['en-AE', 'English (UAE)'],
    ['fr-FR', 'French dates and numbers'],
    ['de-DE', 'German dates and numbers'],
  ],
  dateFormat: ['D MMM YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].map((v) => [v, v]),
  currency: [
    ['GBP', 'British pound'],
    ['EUR', 'Euro'],
    ['USD', 'US dollar'],
    ['AED', 'UAE dirham'],
    ['SAR', 'Saudi riyal'],
    ['PKR', 'Pakistani rupee'],
  ],
} satisfies Record<string, string[][]>

function Profile() {
  const data = useData()
  const s = data.settings
  const { updateSettings, notify } = useStore.getState()
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isDirty },
    reset,
  } = useForm<z.infer<typeof profile>>({ resolver: zodResolver(profile), defaultValues: s })
  const live = watch()
  const select = (name: 'timezone' | 'locale' | 'dateFormat' | 'currency' | 'currentYearId', label: string, options: string[][]) => (
    <label className="text-[13px] font-medium">
      {label}
      <select className="field-input mt-1" {...register(name)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <Section title="School profile" description="The interface text stays in English in this demo">
      <form
        noValidate
        className="grid max-w-3xl gap-3 sm:grid-cols-2"
        onSubmit={handleSubmit((v) => {
          updateSettings({ ...v, dateFormat: v.dateFormat as DateFormat })
          reset(v)
          notify('School settings saved')
        })}
      >
        <label className="text-[13px] font-medium">
          School name
          <input className="field-input mt-1" aria-invalid={!!errors.schoolName} {...register('schoolName')} />
          {errors.schoolName && (
            <span role="alert" className="text-xs text-bad">
              {errors.schoolName.message}
            </span>
          )}
        </label>
        <label className="text-[13px] font-medium">
          Logo placeholder letters
          <input className="field-input mt-1" aria-invalid={!!errors.logoText} {...register('logoText')} />
          {errors.logoText && (
            <span role="alert" className="text-xs text-bad">
              {errors.logoText.message}
            </span>
          )}
        </label>
        {select(
          'currentYearId',
          'Current academic year',
          data.academicYears.map((y) => [y.id, y.name]),
        )}
        {select('timezone', 'Time zone', OPTIONS.timezone)}
        {select('locale', 'Language and region', OPTIONS.locale)}
        {select('dateFormat', 'Date format', OPTIONS.dateFormat)}
        {select('currency', 'Currency', OPTIONS.currency)}
        <p className="rounded-md bg-sunken p-3 text-[13px] text-muted sm:col-span-2">
          Preview: {formatDate(TODAY, { dateFormat: live.dateFormat as DateFormat, locale: live.locale })}, {money(3200, live)}. Changing
          currency changes the symbol and formatting; amounts are not converted.
        </p>
        <div className="sm:col-span-2">
          <Button type="submit" variant="primary" disabled={!isDirty}>
            Save changes
          </Button>
        </div>
      </form>
    </Section>
  )
}

function Week() {
  const s = useData().settings
  const { updateSettings, notify } = useStore.getState()
  const [periods, setPeriods] = useState<Period[]>(s.periods)
  const error = periodError(periods)
  const dirty = JSON.stringify(periods) !== JSON.stringify(s.periods)
  const set = (i: number, patch: Partial<Period>) => setPeriods(periods.map((p, j) => (j === i ? { ...p, ...patch } : p)))
  return (
    <div className="space-y-4">
      <Section title="School working days" description="The timetable and attendance registers follow these days">
        <div className="flex flex-wrap gap-2">
          {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((label, d) => (
            <label
              key={label}
              className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 text-sm has-checked:border-brand has-checked:bg-brand-soft"
            >
              <input
                type="checkbox"
                className="accent-brand"
                checked={s.workingDays.includes(d)}
                onChange={(e) => {
                  const next = e.target.checked ? [...s.workingDays, d].sort() : s.workingDays.filter((x) => x !== d)
                  if (!next.length) return notify('Keep at least one working day', 'error')
                  updateSettings({ workingDays: next })
                  notify('Working days updated')
                }}
              />
              {label}
            </label>
          ))}
        </div>
      </Section>
      <Section title="School timetable" description="Bell times for each period">
        <ul className="space-y-2">
          {periods.map((p, i) => (
            <li key={p.id} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2">
              <input
                className="field-input"
                aria-label={`Period ${i + 1} name`}
                value={p.label}
                onChange={(e) => set(i, { label: e.target.value })}
              />
              <input
                type="time"
                className="field-input"
                aria-label={`${p.label} start`}
                value={p.start}
                onChange={(e) => set(i, { start: e.target.value })}
              />
              <input
                type="time"
                className="field-input"
                aria-label={`${p.label} end`}
                value={p.end}
                onChange={(e) => set(i, { end: e.target.value })}
              />
              <Button
                variant="ghost"
                className="px-2"
                aria-label={`Remove ${p.label}`}
                disabled={periods.length === 1}
                onClick={() => setPeriods(periods.filter((_, j) => j !== i))}
              >
                <Trash2 size={15} />
              </Button>
            </li>
          ))}
        </ul>
        {error && (
          <p role="alert" className="mt-2 text-sm text-bad">
            {error}
          </p>
        )}
        <div className="mt-3 flex gap-2">
          <Button onClick={() => setPeriods([...periods, { id: uid('p'), label: `Period ${periods.length + 1}`, start: '', end: '' }])}>
            <Plus size={15} /> Add period
          </Button>
          <Button
            variant="primary"
            disabled={!dirty || !!error}
            onClick={() => {
              updateSettings({ periods })
              notify('Timetable periods saved')
            }}
          >
            Save periods
          </Button>
        </div>
      </Section>
    </div>
  )
}

function Grading() {
  const s = useData().settings
  const { updateSettings, notify } = useStore.getState()
  const scale = activeScale(s)!
  const [bands, setBands] = useState<GradeBand[]>(scale.bands)
  const [shown, setShown] = useState(scale.id)
  if (shown !== scale.id) {
    setShown(scale.id)
    setBands(scale.bands)
  }
  const mins = bands.map((b) => b.min)
  const error = bands.some((b) => !b.label.trim())
    ? 'Every band needs a label.'
    : mins.some((m) => !Number.isInteger(m) || m < 0 || m > 100)
      ? 'Minimums must be whole numbers from 0 to 100.'
      : new Set(mins).size !== mins.length
        ? 'Two bands start at the same mark.'
        : bands.length && !mins.includes(0)
          ? 'One band must start at 0.'
          : null
  return (
    <Section title="Grading scale" description="Used by the gradebook, progress pages and reports">
      <label className="block max-w-sm text-[13px] font-medium">
        Active scale
        <select
          className="field-input mt-1"
          value={s.scaleId}
          onChange={(e) => {
            updateSettings({ scaleId: e.target.value })
            notify('Grading scale changed')
          }}
        >
          {s.scales.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      {bands.length ? (
        <div className="mt-4 max-w-sm space-y-2">
          {bands.map((b, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
              <input
                className="field-input"
                aria-label={`Band ${i + 1} label`}
                value={b.label}
                onChange={(e) => setBands(bands.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
              />
              <input
                type="number"
                className="field-input"
                aria-label={`Band ${b.label} minimum percentage`}
                value={Number.isNaN(b.min) ? '' : b.min}
                onChange={(e) =>
                  setBands(bands.map((x, j) => (j === i ? { ...x, min: e.target.value === '' ? NaN : Number(e.target.value) } : x)))
                }
              />
              <Button
                variant="ghost"
                className="px-2"
                aria-label={`Remove band ${b.label}`}
                onClick={() => setBands(bands.filter((_, j) => j !== i))}
                disabled={bands.length === 1}
              >
                <Trash2 size={15} />
              </Button>
            </div>
          ))}
          {error && (
            <p role="alert" className="text-sm text-bad">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button onClick={() => setBands([...bands, { label: '', min: NaN }])}>
              <Plus size={15} /> Add band
            </Button>
            <Button
              variant="primary"
              disabled={!!error || JSON.stringify(bands) === JSON.stringify(scale.bands)}
              onClick={() => {
                updateSettings({ scales: s.scales.map((x) => (x.id === scale.id ? { ...x, bands } : x)) })
                notify('Grade bands saved')
              }}
            >
              Save bands
            </Button>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">Results are shown as percentages, with no bands.</p>
      )}
      <p className="mt-4 text-[13px] text-muted">
        Example: 76% shows as <strong>{gradeLabel(76, scale)}</strong>.
      </p>
    </Section>
  )
}

function Rules() {
  const s = useData().settings
  const { updateSettings, notify } = useStore.getState()
  const [alert, setAlert] = useState(String(s.attendance.alertBelow))
  const save = (patch: Partial<Settings['attendance']>) => {
    updateSettings({ attendance: { ...s.attendance, ...patch } })
    notify('Attendance rules saved')
  }
  const n = Number(alert)
  const bad = !alert || !Number.isInteger(n) || n < 50 || n > 100
  return (
    <Section title="Attendance rules">
      <div className="max-w-md space-y-3 text-sm">
        <label className="flex items-center gap-2.5">
          <input
            type="checkbox"
            className="size-4 accent-brand"
            checked={s.attendance.lateCountsAsPresent}
            onChange={(e) => save({ lateCountsAsPresent: e.target.checked })}
          />{' '}
          Late counts as present
        </label>
        <label className="flex items-center gap-2.5">
          <input
            type="checkbox"
            className="size-4 accent-brand"
            checked={s.attendance.excusedExcluded}
            onChange={(e) => save({ excusedExcluded: e.target.checked })}
          />{' '}
          Leave excused absences out of the rate
        </label>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!bad) save({ alertBelow: n })
          }}
        >
          <label className="text-[13px] font-medium">
            Alert when attendance is below (%)
            <input type="number" className="field-input mt-1" value={alert} aria-invalid={bad} onChange={(e) => setAlert(e.target.value)} />
          </label>
          <Button type="submit" variant="primary" disabled={bad || n === s.attendance.alertBelow}>
            Save
          </Button>
        </form>
        {bad && (
          <p role="alert" className="text-bad">
            Enter a whole number from 50 to 100.
          </p>
        )}
      </div>
    </Section>
  )
}

function FeeCategories() {
  const data = useData()
  const { updateSettings, notify } = useStore.getState()
  const [name, setName] = useState('')
  const list = data.settings.feeCategories
  return (
    <Section title="Fee categories">
      <ul className="max-w-md divide-y divide-line">
        {list.map((c) => (
          <li key={c} className="flex items-center justify-between py-1.5 text-sm">
            {c}
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Remove ${c}`}
              onClick={() => {
                if (data.invoices.some((i) => i.category === c)) return notify(`${c} is used on invoices, so it can’t be removed`, 'error')
                updateSettings({ feeCategories: list.filter((x) => x !== c) })
                notify('Category removed')
              }}
            >
              <Trash2 size={14} />
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const v = name.trim()
          if (!v) return
          if (list.some((c) => c.toLowerCase() === v.toLowerCase())) return notify('That category already exists', 'error')
          updateSettings({ feeCategories: [...list, v] })
          setName('')
          notify('Category added')
        }}
      >
        <input
          className="field-input"
          aria-label="New fee category"
          placeholder="New category"
          maxLength={30}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit" disabled={!name.trim()}>
          Add category
        </Button>
      </form>
    </Section>
  )
}

export function SchoolSettings() {
  const data = useData()
  const { reset, notify } = useStore.getState()
  const [confirm, setConfirm] = useState(false)
  const [version, setVersion] = useState(0)
  return (
    <>
      <PageHeader title="School settings" description="Adapt EduFlow AI to the way your school works" />
      <Tabs
        key={version}
        tabs={[
          { id: 'profile', label: 'School profile', content: <Profile /> },
          {
            id: 'structure',
            label: 'Year and class structure',
            content: (
              <div className="space-y-4">
                <YearGroups />
                <Section title="Classes, sections and subjects">
                  <LinkButton href="/academics">Open academic structure</LinkButton>
                </Section>
              </div>
            ),
          },
          { id: 'calendar', label: 'Years and terms', content: <YearsAndTerms /> },
          { id: 'week', label: 'Week and timetable', content: <Week /> },
          { id: 'grading', label: 'Grading', content: <Grading /> },
          { id: 'attendance', label: 'Attendance rules', content: <Rules /> },
          { id: 'fees', label: 'Fee categories', content: <FeeCategories /> },
          { id: 'notifications', label: 'Notifications', content: <NotificationPreferences /> },
          {
            id: 'demo',
            label: 'Demo data',
            content: (
              <Section
                title="Reset demo data"
                description={`Restores the original sample school. Demo date: ${formatDate(TODAY, data.settings)}.`}
              >
                <Button variant="danger" onClick={() => setConfirm(true)}>
                  Reset demo data
                </Button>
              </Section>
            ),
          },
        ]}
      />
      <Confirm
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Reset demo data?"
        body="All changes made in this browser are discarded."
        action="Reset data"
        onConfirm={() => {
          reset()
          setVersion(version + 1)
          notify('Sample data restored')
        }}
      />
    </>
  )
}
