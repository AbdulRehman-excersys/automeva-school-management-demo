import { StaffProfile } from '@/features/staff'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <StaffProfile id={decodeURIComponent(id)} />
}
