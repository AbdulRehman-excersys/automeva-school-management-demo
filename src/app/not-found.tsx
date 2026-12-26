import { Empty, LinkButton } from '@/components/ui/basics'

export default function NotFound() {
  return (
    <Empty
      title="Page not found"
      hint="The link may be out of date."
      action={
        <LinkButton href="/" variant="primary">
          Go to dashboard
        </LinkButton>
      }
    />
  )
}
