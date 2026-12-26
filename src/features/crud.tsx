'use client'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { z } from 'zod'
import { useStore, uid, blocker, type Collection } from '@/store'
import type { SchoolData } from '@/types'
import { Button, Section } from '@/components/ui/basics'
import { DataTable, type Column } from '@/components/ui/data-table'
import { FormDialog, type Field } from '@/components/ui/form-dialog'
import { Confirm } from '@/components/ui/overlays'

/** List, add, edit and delete for one collection of the school record. */
export function Crud<K extends Collection>({
  collection,
  title,
  description,
  noun,
  columns,
  fields,
  schema,
  blank,
  toForm,
  fromForm,
}: {
  collection: K
  title: string
  description?: string
  noun: string
  columns: Column<SchoolData[K][number]>[]
  fields: Field[]
  schema: z.ZodType<Record<string, unknown>>
  blank: Record<string, unknown>
  toForm?: (item: SchoolData[K][number]) => Record<string, unknown>
  fromForm: (values: Record<string, unknown>, id: string, existing?: SchoolData[K][number]) => SchoolData[K][number]
}): ReactNode {
  const items = useStore((s) => s.data[collection]) as SchoolData[K][number][]
  const { upsert, remove, notify } = useStore.getState()
  const [editing, setEditing] = useState<SchoolData[K][number] | 'new' | null>(null)
  const [deleting, setDeleting] = useState<SchoolData[K][number] | null>(null)
  const existing = editing && editing !== 'new' ? editing : undefined
  return (
    <Section
      title={title}
      description={description}
      flush
      action={
        <Button size="sm" variant="primary" onClick={() => setEditing('new')}>
          <Plus size={14} /> Add {noun}
        </Button>
      }
    >
      <DataTable
        rows={items}
        rowKey={(i) => i.id}
        pageSize={8}
        empty={`No ${noun} added yet.`}
        columns={[
          ...columns,
          {
            header: '',
            align: 'right',
            cell: (item) => (
              <span className="inline-flex gap-1">
                <Button size="sm" variant="ghost" aria-label={`Edit ${noun}`} onClick={() => setEditing(item)}>
                  <Pencil size={14} />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Delete ${noun}`}
                  onClick={() => {
                    const reason = blocker(useStore.getState().data, collection, item.id)
                    if (reason) notify(reason, 'error')
                    else setDeleting(item)
                  }}
                >
                  <Trash2 size={14} />
                </Button>
              </span>
            ),
          },
        ]}
      />
      <FormDialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={existing ? `Edit ${noun}` : `Add ${noun}`}
        submitLabel={existing ? 'Save changes' : `Add ${noun}`}
        schema={schema}
        fields={fields}
        defaults={existing ? (toForm ? toForm(existing) : (existing as unknown as Record<string, unknown>)) : blank}
        onSubmit={(v) => {
          upsert(collection, fromForm(v, existing?.id ?? uid(collection), existing))
          notify(`${noun[0]!.toUpperCase()}${noun.slice(1)} saved`)
        }}
      />
      <Confirm
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={`Delete this ${noun}?`}
        body="This cannot be undone, except by resetting the demo data."
        action="Delete"
        onConfirm={() => {
          if (deleting) {
            remove(collection, deleting.id)
            notify(`${noun[0]!.toUpperCase()}${noun.slice(1)} deleted`)
          }
        }}
      />
    </Section>
  )
}
