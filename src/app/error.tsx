'use client'
import { Button, Empty } from '@/components/ui/basics'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Empty
      title="This page could not be shown"
      hint="Try again. If it keeps happening, use “Reset demo data” in the profile menu."
      action={
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
      }
    />
  )
}
