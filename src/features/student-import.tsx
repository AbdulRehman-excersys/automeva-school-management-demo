'use client'
import { useState } from 'react'
import { useStore } from '@/store'
import { readStudents, TEMPLATE } from '@/services/csv'
import { className } from '@/services/selectors'
import { Button } from '@/components/ui/basics'
import { Modal } from '@/components/ui/overlays'
import { useData } from '@/components/shared/common'

export function StudentImport({ open, onClose }: { open: boolean; onClose: () => void }) {
  const data = useData()
  const [text, setText] = useState('')
  const rows = text.trim() ? readStudents(data, text) : []
  const good = rows.filter((r) => !r.error).length
  const close = () => {
    setText('')
    onClose()
  }
  return (
    <Modal open={open} onClose={close} title="Import students" description="From a CSV file saved in Excel or Google Sheets" wide>
      <div className="space-y-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="CSV file"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (file) setText(await file.text())
            }}
          />
          <Button
            size="sm"
            onClick={() =>
              setText(`${TEMPLATE}Saad,Ilyas,Grade 4 A,Rabia Ilyas,0300 000 0902\nNo,Class,Grade 12 Z,Someone,0300 000 0903\n`)
            }
          >
            Load a sample file
          </Button>
        </div>
        <textarea
          className="field-input font-mono text-xs"
          rows={5}
          aria-label="CSV text"
          placeholder={TEMPLATE}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {rows.length > 0 && (
          <ul className="max-h-48 divide-y divide-line overflow-y-auto rounded-md border border-line">
            {rows.map((r) => (
              <li key={r.line} className="flex flex-wrap justify-between gap-2 px-3 py-1.5">
                <span>
                  {r.firstName ? `${r.firstName} ${r.lastName}${r.classId ? `, ${className(data, r.classId)}` : ''}` : `Line ${r.line}`}
                </span>
                <span className={r.error ? 'font-medium text-bad' : 'text-good'}>{r.error ?? 'Ready'}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={close}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!good}
            onClick={() => {
              const n = useStore.getState().importStudents(rows)
              useStore.getState().notify(`${n} students imported`)
              close()
            }}
          >
            Import {good} {good === 1 ? 'student' : 'students'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
