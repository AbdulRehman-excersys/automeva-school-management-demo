'use client'
import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const BRAND = 'var(--color-brand)'
const AXIS = { fontSize: 12, fill: 'var(--color-muted)' }
const tip = { borderRadius: 10, border: '1px solid var(--color-line)', background: 'var(--color-surface)', fontSize: 12 }
type Point = { name: string; value: number }

interface Props {
  title: string
  data: Point[]
  unit?: string
  height?: number
  kind?: 'bar' | 'area' | 'rows'
  domain?: [number, number]
  onSelect?: (name: string) => void
}

/** Single-series chart with a table view for screen readers and exact values. */
export function Chart({ title, data, unit = '', height = 220, kind = 'bar', domain, onSelect }: Props) {
  const [table, setTable] = useState(false)
  const format = (v: unknown) => `${Number(v).toLocaleString('en-GB')}${unit}`
  const tick = (v: unknown) =>
    Number(v) >= 10_000 ? `${new Intl.NumberFormat('en-GB', { notation: 'compact' }).format(Number(v))}${unit}` : format(v)
  if (!data.length) return <p className="py-8 text-center text-sm text-muted">No data for this selection.</p>
  const h = kind === 'rows' ? Math.max(height, data.length * 30 + 10) : height
  const click = onSelect ? (d: { name?: unknown }) => onSelect(String(d.name)) : undefined
  return (
    <figure aria-label={title} className="min-w-0">
      {table ? (
        <div className="overflow-y-auto" style={{ height: h }}>
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <tbody>
              {data.map((d) => (
                <tr key={d.name} className="border-b border-line">
                  <th scope="row" className="py-1.5 text-left font-normal">
                    {d.name}
                  </th>
                  <td className="py-1.5 text-right tabular-nums">{format(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={h} initialDimension={{ width: 300, height: h }}>
          {kind === 'area' ? (
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis
                tick={AXIS}
                tickLine={false}
                axisLine={false}
                domain={domain ?? ['auto', 'auto']}
                allowDecimals={false}
                tickFormatter={tick}
                width={52}
              />
              <Tooltip formatter={(v) => [format(v), title]} contentStyle={tip} />
              <Area dataKey="value" stroke={BRAND} strokeWidth={2} fill={BRAND} fillOpacity={0.08} animationDuration={500} />
            </AreaChart>
          ) : kind === 'rows' ? (
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, left: 0, bottom: 0 }}>
              <XAxis type="number" hide domain={domain ?? [0, 'auto']} />
              <YAxis type="category" dataKey="name" tick={AXIS} tickLine={false} axisLine={false} width={116} interval={0} />
              <Tooltip formatter={(v) => [format(v), title]} contentStyle={tip} cursor={{ fill: 'var(--color-sunken)' }} />
              <Bar
                dataKey="value"
                fill={BRAND}
                radius={[0, 4, 4, 0]}
                barSize={14}
                animationDuration={500}
                onClick={click}
                cursor={onSelect ? 'pointer' : undefined}
              >
                <LabelList dataKey="value" position="right" formatter={format} fontSize={12} fill="var(--color-ink)" />
              </Bar>
            </BarChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} />
              <YAxis
                tick={AXIS}
                tickLine={false}
                axisLine={false}
                domain={domain ?? [0, 'auto']}
                allowDecimals={false}
                tickFormatter={tick}
                width={52}
              />
              <Tooltip formatter={(v) => [format(v), title]} contentStyle={tip} cursor={{ fill: 'var(--color-sunken)' }} />
              <Bar
                dataKey="value"
                fill={BRAND}
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
                animationDuration={500}
                onClick={click}
                cursor={onSelect ? 'pointer' : undefined}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      )}
      <button className="mt-1 text-xs text-muted underline underline-offset-2 hover:text-ink" onClick={() => setTable(!table)}>
        {table ? 'Show chart' : 'Show as table'}
      </button>
    </figure>
  )
}
