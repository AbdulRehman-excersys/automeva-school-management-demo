'use client'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Button, Empty } from './basics'

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  sort?: (row: T) => string | number
  align?: 'right'
}

/** Sortable, paginated table. Below `md` each row becomes a labelled block, so nothing scrolls sideways. */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  pageSize = 10,
  empty = 'Nothing matches these filters.',
  onRow,
}: {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string
  pageSize?: number
  empty?: string
  onRow?: (row: T) => void
}) {
  const [sort, setSort] = useState<{ i: number; dir: 1 | -1 } | null>(null)
  const [page, setPage] = useState(0)
  const key = sort ? columns[sort.i]?.sort : undefined
  const sorted = key
    ? [...rows].sort((a, b) => {
        const x = key(a)
        const y = key(b)
        return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * sort!.dir
      })
    : rows
  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const current = Math.min(page, pages - 1)
  const visible = sorted.slice(current * pageSize, (current + 1) * pageSize)
  if (!rows.length) return <Empty title={empty} />

  return (
    <div>
      <table className="w-full text-sm max-md:block">
        <thead className="max-md:hidden">
          <tr className="border-y border-line bg-canvas text-left">
            {columns.map((c, i) => (
              <th
                key={c.header}
                scope="col"
                aria-sort={sort?.i === i ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}
                className={cn('px-3 py-2 text-xs font-semibold text-muted first:pl-4 last:pr-4', c.align === 'right' && 'text-right')}
              >
                {c.sort ? (
                  <button
                    className="inline-flex items-center gap-1 hover:text-ink"
                    onClick={() => setSort({ i, dir: sort?.i === i && sort.dir === 1 ? -1 : 1 })}
                  >
                    {c.header}
                    {sort?.i !== i ? <ChevronsUpDown size={12} /> : sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                  </button>
                ) : (
                  c.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="max-md:block">
          {visible.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={
                onRow
                  ? (e) => {
                      if (!(e.target as HTMLElement).closest('a,button,input,select,textarea,label')) onRow(row)
                    }
                  : undefined
              }
              className={cn(
                'border-b border-line last:border-0 max-md:block max-md:px-4 max-md:py-3',
                onRow && 'cursor-pointer hover:bg-canvas',
              )}
            >
              {columns.map((c) => (
                <td
                  key={c.header}
                  className={cn(
                    'px-3 py-2.5 align-middle first:pl-4 last:pr-4 max-md:flex max-md:items-center max-md:justify-between max-md:gap-3 max-md:!px-0 max-md:py-1',
                    c.align === 'right' && 'md:text-right',
                  )}
                >
                  {c.header && <span className="shrink-0 text-xs text-muted md:hidden">{c.header}</span>}
                  <div className="min-w-0 max-md:ml-auto max-md:text-right">{c.cell(row)}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[13px] text-muted">
        <span>
          {current * pageSize + 1}–{Math.min(rows.length, (current + 1) * pageSize)} of {rows.length}
        </span>
        {pages > 1 && (
          <div className="flex items-center gap-1.5">
            <Button size="sm" aria-label="Previous page" disabled={current === 0} onClick={() => setPage(current - 1)}>
              <ChevronLeft size={15} />
            </Button>
            <span>
              Page {current + 1} of {pages}
            </span>
            <Button size="sm" aria-label="Next page" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
              <ChevronRight size={15} />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
