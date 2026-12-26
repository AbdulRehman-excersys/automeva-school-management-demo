# EduFlow AI design system

Idea: "ink and paper". Calm surfaces, one confident green, a marigold accent kept for the brand and the demo marker. The signature element is the **school day ribbon**: today's bell schedule showing what is done, on now and next.

## Colour (tokens in `src/app/globals.css`)
| Token | Value | Use |
|---|---|---|
| canvas | #F5F7F4 | Page background |
| surface | #FFFFFF | Panels |
| line | #DFE4DE | Hairline borders |
| ink / muted | #17231F / #56635D | Text |
| brand | #0E5E4E | Primary actions, links, active state |
| night | #10291F | Sidebar, day ribbon |
| marigold | #E0A12A | Brand accent, "now", demo mode |
| good / warn / bad | #17693F / #855400 / #A5322A | Status only, always with a word |

Charts use one series colour (#0E6B57) with a "Show as table" alternative.

## Type
Figtree for interface text (12–15px, 1.5 line height). Newsreader for page titles (28px), figures and headings in reading views. Fonts are bundled, so no font CDN is needed.

## Shape and space
4px spacing grid. Radii 4, 6 and 8px. Borders rather than shadows; shadows only for overlays. Figures sit in one ruled strip instead of separate cards.

## Components
`components/ui`: Button, Card, Section, Badge, StatusBadge, StatStrip, Progress, Picker, Empty, Modal, Drawer, Confirm, Tabs, Menu, Tooltip, Toaster, DataTable, FormDialog.

## Motion
150–220ms enter, fade and drawer transitions; progress and charts 500ms. Everything collapses under `prefers-reduced-motion`.

## Responsive
Sidebar becomes a drawer below 1024px. Tables become labelled rows below 768px. The week timetable becomes a list by day. Register buttons grow to touch size on phones.

## Accessibility
Visible focus rings, skip link, labelled controls, `aria-current` / `aria-pressed` / `aria-checked` states, live regions for toasts and assistant replies. A formal WCAG audit has not been done.

## Writing
Sentence case, plain verbs, the same name for an action from button to confirmation. Simulated behaviour is always labelled.
