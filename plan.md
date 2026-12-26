# Automeva EduFlow AI — Build Plan

## 1. Product overview
A configurable school management + learning platform demo. One data set drives administration, learning, assessment, family visibility and analytics. It is a **demo**: no authentication, no server, no real messages, payments or AI calls.

## 2. Target users
School owners and principals (buyers), administrators, teachers, students (ages 9–14 in the sample data), parents.

## 3. Features and scope
Dashboards per role; students; staff; academic structure; timetable & calendar; attendance; LMS (lessons, resources, quizzes, progress); assignments; exams & gradebook; parent portal; communication; fees; AI assistant (rule-based); reports with CSV export; school settings; demo reset.

Out of scope: authentication, backend/database, file uploads and video hosting (placeholders), UI translation, real integrations.

## 4. Technology stack and why
| Choice | Reason |
|---|---|
| Next.js (App Router), React, TypeScript strict | Requested; routes map to modules; a server can be added later without a rewrite |
| Tailwind CSS v4 | Design tokens in one CSS file |
| shadcn-style components on Radix primitives | Accessible dialogs, menus, tabs and tooltips; the code lives in the repo |
| lucide-react, Recharts | Icons and charts |
| React Hook Form + Zod | Validated forms |
| Zustand with `persist` | One small store saved to LocalStorage; selectors avoid re-render noise |
| CSS animations | Enough for this motion brief; no motion library |
| Vitest + Testing Library, ESLint, Prettier | Testing and code quality |
| Self-hosted fonts (@fontsource) | Builds and presents without a font CDN |

## 5. Architecture
`UI (app, components)` → `store actions` → `services (pure functions over the data)` → `seed data`.
Calculations (grades, attendance rates, reports, AI answers) are pure functions in `services/`, so they are testable and can move server-side. The store is the only writer, so replacing it with API calls is the main step to production.

## 6. Folder structure
```
src/
  app/          routes (thin: each renders a feature view)
  components/   ui/ (primitives), layout/, charts/, shared/
  features/     one folder per module
  services/     pure business logic
  data/         seed generator
  store/        Zustand store and actions
  types/        domain model
  lib/          formatting, permissions, utilities
tests/
```

## 7. Data models
School settings (locale, currency, date format, terms, academic years, working days, periods, grading scales, attendance rules, fee categories, notification preferences) · YearGroup · SchoolClass (year group + section + class teacher) · Subject · Teacher (department, subjects, class assignments) · Student (class, guardians, notes) · AttendanceRecord (date + student → status) · Lesson · Resource · Quiz · QuizAttempt · Assignment · Submission · Assessment · Result · Invoice (with payments) · Announcement · Message · CalendarEvent · Activity.
A **course** is a (class, subject) pair, so it never drifts from the academic structure. Timetables are derived from class-subject teacher assignments.

## 8. Pages and routes
`/` role dashboard · `/students`, `/students/[id]` · `/staff`, `/staff/[id]` · `/academics` · `/timetable` · `/attendance` · `/learning`, `/learning/[courseId]` · `/assignments`, `/assignments/[id]` · `/assessments` · `/progress` · `/announcements` · `/fees` · `/assistant` · `/reports` · `/settings`

## 9. Roles and permissions
| Area | Admin | Principal | Teacher | Student | Parent |
|---|---|---|---|---|---|
| Students | edit | view | view own classes | – | – |
| Staff | edit | view | – | – | – |
| Academics, Settings | edit | – | – | – | – |
| Attendance | edit | view | mark own classes | own (progress) | child (progress) |
| Learning, Assignments | edit | – | own courses | do | view |
| Assessments | edit | view | own subjects | view | view |
| Fees | edit | – | – | – | view child |
| Announcements | create | create | create for own classes | view | view |
| AI assistant, Reports | yes | yes | assistant only | – | – |

Permissions are a UI demonstration, not security.

## 10. Design system
"Ink and paper": warm off-white canvas, white surfaces with hairline borders, deep evergreen for actions, marigold for the brand accent and demo markers. Figtree for interface text, Newsreader for page titles. 6–8px radii, 4px spacing grid, no gradients, no emoji. Details in `design-system.md`.

## 11. Demo workflows
Admin, Teacher, Student and Parent journeys exactly as in the brief (see `demo-guide.md`). Demo personas: teacher Amelia Hart (Mathematics), student Zara Khan (Year 7A), parent Sana Khan (Zara, and Ibrahim in Year 5A).

## 12. Mock data strategy
A seeded generator (same output every run): 1 fictional school, Year 5–9, 6 classes, 42 students, 12 teachers, 6 subjects, ~30 days of attendance, assignments, submissions, assessments, invoices. The demo's "today" is fixed at **Wed 18 Nov 2026** (mid-term), so a presentation on a weekend or holiday still shows a school day. Today's Year 7A register is left unmarked for the live demo.

## 13. State management
One persisted store (versioned key). UI state (filters, dialogs, tabs) stays local. The app shows a skeleton until LocalStorage has loaded. "Reset demo data" regenerates the seed.

## 14. Testing strategy
Unit tests for services (grading, attendance, assignment status, reports, AI intents, timetable clashes, seed integrity); component tests for key interactions; lint, type check, production build; scripted browser walkthrough of the four journeys and all routes at 1440, 1280, 1024, 768 and 390px.

## 15. Development phases
1. Plan → 2. Foundation (tokens, primitives, data, store, shell) → 3. Administration modules → 4. Learning and assessment → 5. Operations, AI, reports, settings → 6. Verification → 7. Documentation and delivery.

## 16. Definition of done
Every control does something; data agrees across modules; the four journeys work in a real browser; no horizontal page overflow at the five widths; tests, lint, types and build pass; documentation matches the product.

## International pilot update
Sample school changed to International (Grades 1–8, PKR, Asia/Karachi). Added `/chatbot`, `/admissions`, `/tutor`, `/pilot`, parent fee payment with voucher and receipt, instalments, reminders, report cards and CSV import. All simulated; see updates.md. Saved demo data from the earlier version resets automatically.
