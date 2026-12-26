'use client'
import { Dialog, DropdownMenu, Tabs as T, Tooltip } from 'radix-ui'
import { CheckCircle2, CircleAlert, X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useStore, type Toast } from '@/store'
import { cn } from '@/lib/utils'
import { Button } from './basics'

interface OverlayProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
}

function Frame({ open, onClose, title, description, children, className }: OverlayProps & { className: string }) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-fade bg-night/40" />
        <Dialog.Content
          className={cn('fixed z-50 flex flex-col bg-surface shadow-xl', className)}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-3.5">
            <div>
              <Dialog.Title className="font-display text-xl font-medium">{title}</Dialog.Title>
              {description && <Dialog.Description className="text-sm text-muted">{description}</Dialog.Description>}
            </div>
            <Dialog.Close className="rounded-md p-1.5 hover:bg-sunken" aria-label="Close">
              <X size={18} />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
export const Modal = (p: OverlayProps & { wide?: boolean }) => (
  <Frame
    {...p}
    className={cn(
      'top-1/2 left-1/2 max-h-[90dvh] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg animate-fade',
      p.wide ? 'max-w-3xl' : 'max-w-lg',
    )}
  />
)
export const Drawer = (p: OverlayProps) => <Frame {...p} className="inset-y-0 right-0 w-full max-w-md animate-drawer" />

export function Confirm({
  open,
  onClose,
  title,
  body,
  action,
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  title: string
  body: string
  action: string
  onConfirm: () => void
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-muted">{body}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="primary"
          onClick={() => {
            onConfirm()
            onClose()
          }}
        >
          {action}
        </Button>
      </div>
    </Modal>
  )
}

export function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: string; label: string; content: ReactNode }[]
  value?: string
  onChange?: (v: string) => void
}) {
  return (
    <T.Root defaultValue={tabs[0]?.id} value={value} onValueChange={onChange}>
      <T.List className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <T.Trigger
            key={t.id}
            value={t.id}
            className="-mb-px shrink-0 border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink data-[state=active]:border-brand data-[state=active]:text-ink"
          >
            {t.label}
          </T.Trigger>
        ))}
      </T.List>
      {tabs.map((t) => (
        <T.Content key={t.id} value={t.id} className="animate-enter">
          {t.content}
        </T.Content>
      ))}
    </T.Root>
  )
}

export function Menu({ trigger, children, label }: { trigger: ReactNode; children: ReactNode; label: string }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild aria-label={label}>
        {trigger}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 max-h-[70dvh] w-72 animate-enter overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-lg"
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
export function MenuItem({ onSelect, children, active }: { onSelect: () => void; children: ReactNode; active?: boolean }) {
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-sunken',
        active && 'bg-brand-soft font-medium',
      )}
    >
      {children}
    </DropdownMenu.Item>
  )
}
export function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content sideOffset={6} className="z-50 animate-fade rounded-sm bg-night px-2 py-1 text-xs text-white">
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
export const TooltipProvider = Tooltip.Provider

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useStore((s) => s.dismiss)
  useEffect(() => {
    const t = setTimeout(() => dismiss(toast.id), 3500)
    return () => clearTimeout(t)
  }, [toast.id, dismiss])
  const Icon = toast.tone === 'success' ? CheckCircle2 : CircleAlert
  return (
    <div className="pointer-events-auto flex animate-enter items-center gap-2.5 rounded-md bg-night px-3.5 py-2.5 text-sm text-white shadow-lg">
      <Icon size={17} className={toast.tone === 'success' ? 'text-marigold' : 'text-red-300'} />
      {toast.text}
    </div>
  )
}
export function Toaster() {
  const toasts = useStore((s) => s.toasts)
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-3 bottom-3 left-3 z-[60] flex flex-col items-end gap-2"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  )
}
