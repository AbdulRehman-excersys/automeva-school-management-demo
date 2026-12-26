import Link from 'next/link'
import type { ButtonHTMLAttributes, ComponentProps, HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

const variants = {
  primary: 'bg-brand text-white hover:bg-brand-strong',
  secondary: 'bg-surface text-ink border border-line hover:bg-sunken',
  ghost: 'text-ink hover:bg-sunken',
  danger: 'bg-surface text-bad border border-line hover:bg-bad-soft',
}
const sizes = { sm: 'h-8 px-2.5 text-[13px]', md: 'h-9.5 px-3.5 text-sm' }
export const buttonClass = (variant: keyof typeof variants = 'secondary', size: keyof typeof sizes = 'md') =>
  cn(
    'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors duration-150 disabled:opacity-50 disabled:pointer-events-none',
    variants[variant],
    sizes[size],
  )

type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes }
export function Button({
  variant,
  size,
  className,
  type = 'button',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & Look & { ref?: React.Ref<HTMLButtonElement> }) {
  return <button type={type} className={cn(buttonClass(variant, size), className)} {...p} />
}
export function LinkButton({ variant, size, className, ...p }: ComponentProps<typeof Link> & Look) {
  return <Link className={cn(buttonClass(variant, size), className)} {...p} />
}

export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('min-w-0 rounded-lg border border-line bg-surface shadow-card', className)} {...p} />
}
export function Section({
  title,
  description,
  action,
  children,
  className,
  flush,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  flush?: boolean
}) {
  return (
    <Card className={className}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-2.5">
        <div>
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {description && <p className="text-[13px] text-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className={flush ? '' : 'px-4 pb-4'}>{children}</div>
    </Card>
  )
}

const tones = {
  good: 'bg-good-soft text-good',
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-bad-soft text-bad',
  neutral: 'bg-sunken text-muted',
  brand: 'bg-brand-soft text-brand',
}
export type Tone = keyof typeof tones
export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-1.5 py-0.5 text-xs font-medium',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
const statusTone: Record<string, Tone> = {
  Paid: 'good',
  Graded: 'good',
  Active: 'good',
  present: 'good',
  Completed: 'good',
  Pending: 'warn',
  Submitted: 'brand',
  late: 'warn',
  'On leave': 'warn',
  Important: 'warn',
  Overdue: 'bad',
  absent: 'bad',
  Withdrawn: 'bad',
}
export const StatusBadge = ({ status }: { status: string }) => (
  <Badge tone={statusTone[status] ?? 'neutral'}>
    <span className="capitalize">{status}</span>
  </Badge>
)

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name
    .replace(/^(Dr|Mr|Mrs|Ms)\.? /, '')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  )
}
export function Progress({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 overflow-hidden rounded-full bg-sunken"
    >
      <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${v}%` }} />
    </div>
  )
}
export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-4 py-10 text-center">
      <p className="font-medium">{title}</p>
      {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
export interface StatItem {
  label: string
  value: ReactNode
  note?: ReactNode
  href?: string
  progress?: number
}
/** Headline figures, each in its own tile. */
export function StatStrip({ items }: { items: StatItem[] }) {
  return (
    <div
      className={cn(
        'grid animate-enter grid-cols-2 gap-3',
        items.length === 3 ? 'md:grid-cols-3 max-md:[&>*:last-child]:col-span-2' : 'md:grid-cols-4',
      )}
    >
      {items.map((s) => {
        const body = (
          <>
            <p className="text-[13px] text-muted">{s.label}</p>
            <p className="mt-1.5 font-display text-[30px] leading-none font-semibold tabular-nums">{s.value}</p>
            {s.progress !== undefined && (
              <div className="mt-2.5">
                <Progress value={s.progress} label={s.label} />
              </div>
            )}
            {s.note && <p className="mt-1.5 text-xs text-muted">{s.note}</p>}
          </>
        )
        const tile = 'rounded-lg border border-line bg-surface p-4 shadow-card'
        return s.href ? (
          <Link key={s.label} href={s.href} className={cn(tile, 'transition-colors hover:border-brand')}>
            {body}
          </Link>
        ) : (
          <div key={s.label} className={tile}>
            {body}
          </div>
        )
      })}
    </div>
  )
}
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-[30px] leading-tight font-semibold">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
export function Picker({
  label,
  name,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  name?: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
  className?: string
}) {
  return (
    <label className={cn('flex min-w-0 items-center gap-2 text-sm', className)}>
      <span className="shrink-0 text-muted">{label}</span>
      <select className="field-input min-w-0" aria-label={name ?? label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs text-muted">{k}</dt>
          <dd className="text-sm break-words">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
