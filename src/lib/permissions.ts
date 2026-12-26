import type { Region, Role } from '@/types'

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'School Administrator',
  principal: 'Principal',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent',
}

export interface NavItem {
  href: string
  label: string
  icon: string
  group: string
}
const n = (href: string, label: string, icon: string, group = ''): NavItem => ({ href, label, icon, group })

const BASE: Record<Exclude<Role, 'principal'>, NavItem[]> = {
  admin: [
    n('/', 'Overview', 'home'),
    n('/students', 'Students', 'students', 'People'),
    n('/staff', 'Staff', 'staff', 'People'),
    n('/academics', 'Academic structure', 'academics', 'Teaching'),
    n('/timetable', 'Timetable', 'calendar', 'Teaching'),
    n('/attendance', 'Attendance', 'attendance', 'Teaching'),
    n('/learning', 'Learning', 'learning', 'Teaching'),
    n('/assignments', 'Assignments', 'assignments', 'Teaching'),
    n('/assessments', 'Exams and grades', 'grades', 'Teaching'),
    n('/announcements', 'Communication', 'messages', 'School'),
    n('/fees', 'Fees', 'fees', 'School'),
    n('/reports', 'Reports', 'reports', 'School'),
    n('/assistant', 'AI assistant', 'ai', 'School'),
    n('/settings', 'School settings', 'settings', 'School'),
    n('/admissions', 'Admissions', 'admissions', 'AI pilot'),
    n('/chatbot', 'Chatbot preview', 'chat', 'AI pilot'),
    n('/tutor', 'AI learning', 'ai', 'AI pilot'),
    n('/pilot', 'Pilot plan', 'reports', 'AI pilot'),
  ],
  teacher: [
    n('/', 'My day', 'home'),
    n('/timetable', 'Timetable', 'calendar'),
    n('/attendance', 'Attendance', 'attendance'),
    n('/students', 'My students', 'students'),
    n('/tutor', 'AI tutor results', 'ai'),
    n('/learning', 'My courses', 'learning'),
    n('/assignments', 'Assignments', 'assignments'),
    n('/assessments', 'Gradebook and exams', 'grades'),
    n('/announcements', 'Communication', 'messages'),
    n('/assistant', 'AI assistant', 'ai'),
  ],
  student: [
    n('/', 'My dashboard', 'home'),
    n('/tutor', 'AI tutor', 'ai'),
    n('/timetable', 'Timetable', 'calendar'),
    n('/learning', 'My courses', 'learning'),
    n('/assignments', 'Assignments', 'assignments'),
    n('/assessments', 'Upcoming exams', 'grades'),
    n('/progress', 'My progress', 'reports'),
    n('/announcements', 'Announcements', 'messages'),
  ],
  parent: [
    n('/', 'Family dashboard', 'home'),
    n('/progress', 'Progress and attendance', 'reports'),
    n('/assignments', 'Homework', 'assignments'),
    n('/assessments', 'Exams', 'grades'),
    n('/timetable', 'School calendar', 'calendar'),
    n('/fees', 'Fees', 'fees'),
    n('/tutor', 'AI tutor and consent', 'ai'),
    n('/announcements', 'Messages and news', 'messages'),
  ],
}

/** The principal holds the same powers as the administrator, with their own dashboard. */
export const NAV: Record<Role, NavItem[]> = {
  ...BASE,
  principal: BASE.admin.map((i) => (i.href === '/' ? n('/', 'School performance', 'home') : i)),
}

/** Can add classes and manage the school. */
export const isManager = (role: Role) => role === 'admin' || role === 'principal'

/** The pilot plan belongs to the Pakistan sample, so other sample schools never show it. */
export function navFor(role: Role, region: Region = 'pk'): NavItem[] {
  if (region === 'pk') return NAV[role]
  return NAV[role].filter((i) => i.href !== '/pilot').map((i) => (i.group === 'AI pilot' ? { ...i, group: 'AI tools' } : i))
}

export function canAccess(role: Role, path: string, region: Region = 'pk'): boolean {
  const root = `/${path.split('/')[1] ?? ''}`
  return navFor(role, region).some((i) => i.href === root)
}
