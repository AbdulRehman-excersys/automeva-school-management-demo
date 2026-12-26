import '@fontsource-variable/figtree'
import '@fontsource-variable/bricolage-grotesque'
import './globals.css'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { AppShell } from '@/components/layout/app-shell'

export const metadata: Metadata = {
  title: 'Automeva EduFlow AI (demo)',
  description: 'School management and learning platform demo with fictional data.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
