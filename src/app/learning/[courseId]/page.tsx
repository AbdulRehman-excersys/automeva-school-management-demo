import { CourseDetail } from '@/features/course'

export default async function Page({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params
  return <CourseDetail id={decodeURIComponent(courseId)} />
}
