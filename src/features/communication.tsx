'use client'
import { isManager } from '@/lib/permissions'
import { Plus, Send } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { useStore } from '@/store'
import { DEMO } from '@/data/seed'
import { classesForTeacher, className, fullName, studentsIn, teacherName } from '@/services/selectors'
import { visibleAnnouncements } from '@/services/audience'
import type { Announcement, Message, Settings } from '@/types'
import { Badge, Button, Card, Empty, PageHeader, Picker, Section, StatusBadge } from '@/components/ui/basics'
import { Tabs } from '@/components/ui/overlays'
import { FormDialog } from '@/components/ui/form-dialog'
import { ChildSwitcher, useData, useFmt, useSubjectStudent } from '@/components/shared/common'
import { cn } from '@/lib/utils'

function recipientCount(data: ReturnType<typeof useData>, a: Pick<Announcement, 'classIds' | 'recipients'>) {
  const classes = a.classIds.length ? data.classes.filter((c) => a.classIds.includes(c.id)) : data.classes
  const students = classes.flatMap((c) => studentsIn(data, c.id))
  const teachers = a.classIds.length ? new Set(classes.flatMap((c) => Object.values(c.teaching))).size : data.teachers.length
  return a.recipients.reduce(
    (n, r) =>
      n + (r === 'students' ? students.length : r === 'parents' ? new Set(students.map((s) => s.guardians[0]?.email)).size : teachers),
    0,
  )
}

function Announcements() {
  const data = useData()
  const role = useStore((s) => s.role)
  const childId = useStore((s) => s.childId)
  const fmt = useFmt()
  const [q, setQ] = useState('')
  const list = visibleAnnouncements(data, role, childId).filter((a) =>
    `${a.title} ${a.body}`.toLowerCase().includes(q.trim().toLowerCase()),
  )
  const staff = isManager(role) || role === 'teacher'
  return (
    <div className="space-y-3">
      <input
        className="field-input max-w-sm"
        aria-label="Search announcements"
        placeholder="Search announcements"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {!list.length && (
        <Card>
          <Empty title="No announcements found" />
        </Card>
      )}
      {list.map((a) => (
        <Card key={a.id} className="animate-enter p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="font-display text-lg">{a.title}</h2>
            {a.priority === 'Important' && <StatusBadge status="Important" />}
          </div>
          <p className="mt-1 max-w-[75ch] text-sm">{a.body}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span>
              {a.author}, {fmt(a.date)}
            </span>
            <Badge>{a.classIds.length ? a.classIds.map((c) => className(data, c)).join(', ') : 'Whole school'}</Badge>
            <Badge className="capitalize">{a.recipients.join(', ')}</Badge>
            {staff && <span>Simulated delivery to {recipientCount(data, a)} people</span>}
          </div>
        </Card>
      ))}
    </div>
  )
}

function Thread({ messages, viewer, onSend }: { messages: Message[]; viewer: 'teacher' | 'family'; onSend: (body: string) => void }) {
  const fmt = useFmt()
  const [body, setBody] = useState('')
  return (
    <div>
      <ol className="max-h-96 space-y-2 overflow-y-auto pb-2">
        {messages.map((m) => (
          <li key={m.id} className={cn('flex animate-enter', m.from === viewer && 'justify-end')}>
            <div className={cn('max-w-[85%] rounded-lg px-3 py-2 text-sm', m.from === viewer ? 'bg-brand text-white' : 'bg-sunken')}>
              <p>{m.body}</p>
              <p className="mt-1 text-[11px] opacity-75">
                {m.from === 'teacher' ? 'Teacher' : 'Family'}, {fmt(m.date)}
              </p>
            </div>
          </li>
        ))}
        {!messages.length && <li className="py-6 text-center text-sm text-muted">No messages yet. Write the first one below.</li>}
      </ol>
      <form
        className="flex gap-2 border-t border-line pt-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!body.trim()) return
          onSend(body.trim())
          setBody('')
        }}
      >
        <input
          className="field-input"
          aria-label="Message"
          placeholder="Write a message"
          maxLength={500}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <Button type="submit" variant="primary" disabled={!body.trim()} aria-label="Send message">
          <Send size={15} /> Send
        </Button>
      </form>
      <p className="mt-2 text-xs text-muted">Messages stay in this demo. Nothing is emailed or texted.</p>
    </div>
  )
}

function Messages() {
  const data = useData()
  const role = useStore((s) => s.role)
  const me = useSubjectStudent()
  const { sendMessage, notify } = useStore.getState()
  const family = role === 'student' || role === 'parent'
  const myClass = data.classes.find((c) => c.id === me.classId)!
  const [teacherId, setTeacher] = useState<string>(DEMO.teacherId)
  const [studentId, setStudent] = useState<string>(DEMO.studentId)
  const [channel, setChannel] = useState<'parent' | 'student'>('parent')
  const sid = family ? me.id : studentId
  const ch = role === 'student' ? 'student' : role === 'parent' ? 'parent' : channel
  const myTeachers = [...new Set(Object.values(myClass.teaching))]
  const tid = family ? (myTeachers.includes(teacherId) ? teacherId : myTeachers[0]!) : teacherId
  const students = (role === 'teacher' ? classesForTeacher(data, DEMO.teacherId) : data.classes).flatMap((c) => studentsIn(data, c.id))
  const thread = data.messages.filter((m) => m.studentId === sid && m.channel === ch && m.teacherId === tid)
  const student = data.students.find((s) => s.id === sid)!
  return (
    <Section
      title={
        family
          ? `Conversation with ${teacherName(data, tid)}`
          : ch === 'parent'
            ? `${teacherName(data, tid)} and ${student.guardians[0]?.name}`
            : `${teacherName(data, tid)} and ${fullName(student)}`
      }
    >
      <div className="mb-3 flex flex-wrap gap-3">
        {family ? (
          <Picker
            label="Teacher"
            value={tid}
            onChange={setTeacher}
            options={myTeachers.map((t) => ({ value: t, label: teacherName(data, t) }))}
          />
        ) : (
          <>
            {isManager(role) && (
              <Picker
                label="Teacher"
                value={tid}
                onChange={setTeacher}
                options={data.teachers.map((t) => ({ value: t.id, label: t.name }))}
              />
            )}
            <Picker
              label="Student"
              value={sid}
              onChange={setStudent}
              options={students.map((s) => ({ value: s.id, label: `${fullName(s)}, ${className(data, s.classId)}` }))}
            />
            <Picker
              label="To"
              value={ch}
              onChange={(v) => setChannel(v as 'parent' | 'student')}
              options={[
                { value: 'parent', label: 'Parent' },
                { value: 'student', label: 'Student' },
              ]}
            />
          </>
        )}
      </div>
      <Thread
        key={`${sid}${ch}${tid}`}
        messages={thread}
        viewer={family ? 'family' : 'teacher'}
        onSend={(body) => {
          sendMessage({ studentId: sid, teacherId: tid, channel: ch, from: family ? 'family' : 'teacher', body })
          notify('Message added (simulated delivery)')
        }}
      />
    </Section>
  )
}

export function NotificationPreferences() {
  const settings = useStore((s) => s.data.settings)
  const { updateSettings, notify } = useStore.getState()
  const labels: Record<keyof Settings['notifications'], string> = {
    announcements: 'New announcements',
    assignments: 'Assignment reminders',
    attendance: 'Attendance alerts',
    fees: 'Fee reminders',
  }
  return (
    <Section title="Notification preferences" description="Controls which alerts appear in the demo notification centre in this browser">
      <ul className="max-w-md divide-y divide-line">
        {(Object.keys(labels) as (keyof Settings['notifications'])[]).map((k) => (
          <li key={k}>
            <label className="flex cursor-pointer items-center justify-between py-2.5 text-sm">
              {labels[k]}
              <input
                type="checkbox"
                role="switch"
                className="size-4.5 accent-brand"
                checked={settings.notifications[k]}
                onChange={(e) => {
                  updateSettings({ notifications: { ...settings.notifications, [k]: e.target.checked } })
                  notify('Preference saved')
                }}
              />
            </label>
          </li>
        ))}
      </ul>
    </Section>
  )
}
export function Communication() {
  const data = useData()
  const role = useStore((s) => s.role)
  const { announce, notify } = useStore.getState()
  const [adding, setAdding] = useState(false)
  const staff = isManager(role) || role === 'teacher'
  const classes = role === 'teacher' ? classesForTeacher(data, DEMO.teacherId) : data.classes
  const audience = [
    ...(role === 'teacher' ? [] : [{ value: 'all', label: 'Whole school' }]),
    ...classes.map((c) => ({ value: c.id, label: className(data, c.id) })),
  ]
  return (
    <>
      <PageHeader
        title={role === 'parent' ? 'Messages and news' : staff && role !== 'principal' ? 'Communication' : 'Announcements'}
        description="School and class announcements, and messages with families"
        actions={
          <>
            {role === 'parent' && <ChildSwitcher />}
            {staff && (
              <Button variant="primary" onClick={() => setAdding(true)}>
                <Plus size={16} /> New announcement
              </Button>
            )}
          </>
        }
      />
      <Tabs
        tabs={[
          { id: 'news', label: 'Announcements', content: <Announcements /> },
          ...(role === 'principal' ? [] : [{ id: 'messages', label: 'Messages', content: <Messages /> }]),
          { id: 'prefs', label: 'Notification preferences', content: <NotificationPreferences /> },
        ]}
      />
      <FormDialog
        open={adding}
        onClose={() => setAdding(false)}
        title="New announcement"
        description="Delivery is simulated. No email, SMS or push notification is sent."
        submitLabel="Publish announcement"
        schema={z.object({
          title: z.string().trim().min(3, 'Enter a title'),
          body: z.string().trim().min(10, 'Write at least 10 characters'),
          audience: z.string().min(1),
          recipients: z.array(z.enum(['students', 'parents', 'teachers'])).min(1, 'Choose at least one recipient group'),
          priority: z.enum(['Normal', 'Important']),
        })}
        defaults={{ title: '', body: '', audience: audience[0]?.value, recipients: ['students', 'parents'], priority: 'Normal' }}
        fields={[
          { name: 'title', label: 'Title' },
          { name: 'body', label: 'Message', type: 'textarea' },
          { name: 'audience', label: 'Audience', type: 'select', half: true, options: audience },
          {
            name: 'priority',
            label: 'Priority',
            type: 'select',
            half: true,
            options: ['Normal', 'Important'].map((v) => ({ value: v, label: v })),
          },
          {
            name: 'recipients',
            label: 'Send to',
            type: 'checks',
            options: [
              { value: 'students', label: 'Students' },
              { value: 'parents', label: 'Parents' },
              { value: 'teachers', label: 'Teachers' },
            ],
          },
        ]}
        onSubmit={({ audience: a, ...v }) => {
          const item = { ...v, classIds: a === 'all' ? [] : [a], author: data.personas[role] }
          announce(item)
          notify(`Published. Simulated delivery to ${recipientCount(data, item)} people.`)
        }}
      />
    </>
  )
}
