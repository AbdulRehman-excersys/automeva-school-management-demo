'use client'
import { FileText } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/basics'
import { Modal } from '@/components/ui/overlays'
import { ReportCard } from './documents'

export function ReportCardButton({ studentId }: { studentId: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <FileText size={15} /> Report card
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Report card" wide>
        <ReportCard studentId={studentId} />
      </Modal>
    </>
  )
}
