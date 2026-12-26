import type { ReactNode } from 'react'

/** The opening panel of a dashboard: who you are and what to do next. */
export function Hero({ title, sub, actions, children }: { title: string; sub: string; actions?: ReactNode; children?: ReactNode }) {
  return (
    <header className="relative mb-4 animate-enter overflow-hidden rounded-lg bg-hero p-5 text-white sm:p-6">
      <svg aria-hidden viewBox="0 0 320 160" className="pointer-events-none absolute -top-4 right-0 h-[130%] opacity-25 max-md:hidden">
        <circle cx="250" cy="70" r="62" fill="none" stroke="#fff" strokeWidth="14" />
        <circle cx="250" cy="70" r="20" fill="var(--color-marigold)" />
        <path d="M90 150 150 40l60 110Z" fill="none" stroke="#fff" strokeWidth="3" />
        <rect x="290" y="112" width="34" height="34" rx="8" fill="var(--color-marigold)" transform="rotate(18 307 129)" />
      </svg>
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[30px] leading-tight font-semibold sm:text-[36px]">{title}</h1>
          <p className="mt-1 text-sm text-white/85">{sub}</p>
        </div>
        {actions && <div className="flex flex-wrap gap-2 [&_a]:border-0">{actions}</div>}
      </div>
      {children && <div className="relative mt-4">{children}</div>}
    </header>
  )
}
