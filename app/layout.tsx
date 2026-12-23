import type { Metadata } from 'next'
import { io } from 'next/cache'
import Link from 'next/link'
import { Suspense } from 'react'
import { logoutAction } from '@/app/login/actions'
import { getCategories, getCurrentUser } from '@/lib/tickets'
import { InboxBadge } from '@/components/InboxBadge'
import { LogoutButton } from '@/components/LogoutButton'
import './globals.css'

export const metadata: Metadata = { title: 'Ticket Inbox' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="shell">
          <aside className="sidebar">
            <div className="brand">Ticket Inbox</div>
            <h2>Views</h2>
            <ul>
              <li>
                <Link href="/tickets">All tickets</Link>{' '}
                <Suspense fallback={<span className="pill">–</span>}>
                  <InboxBadge />
                </Suspense>
              </li>
            </ul>
            <h2>Categories</h2>
            <Suspense fallback={<p className="muted">Loading…</p>}>
              <CategoryList />
            </Suspense>
            <h2>Signed in as</h2>
            <Suspense fallback={<p className="muted">Loading…</p>}>
              <SignedInUser />
            </Suspense>
          </aside>
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  )
}

async function CategoryList() {
  const { items } = await getCategories()
  return (
    <ul>
      {items.map((c) => (
        <li key={c.id} className="muted">{c.name}</li>
      ))}
    </ul>
  )
}

async function SignedInUser() {
  await io()
  let user
  try {
    user = await getCurrentUser()
  } catch {
    return <p className="muted">Not signed in</p>
  }

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600 }}>{user.name}</div>
        <div className="muted" style={{ wordBreak: 'break-word' }}>{user.email}</div>
        <div className="muted">
          {user.role} · {user.team}
        </div>
      </div>
      <form action={logoutAction}>
        <LogoutButton />
      </form>
    </div>
  )
}
