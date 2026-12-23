import { Suspense } from 'react'
import { LoginForm } from '@/components/LoginForm'
import { safeNextPath } from '@/lib/session'

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  return (
    <div style={{ maxWidth: 400, margin: '48px auto' }}>
      <div className="card" style={{ padding: 28 }}>
        <h1 style={{ margin: '0 0 6px', fontSize: 22 }}>Log in</h1>
        <p className="muted" style={{ margin: '0 0 20px' }}>
          Sign in to access your team&apos;s ticket inbox.
        </p>
        <Suspense fallback={<LoginForm />}>
          <LoginFormWithNext searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  )
}

async function LoginFormWithNext({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const params = await searchParams
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next
  const next = rawNext ? safeNextPath(rawNext) : undefined
  return <LoginForm next={next} />
}
