'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

export function TicketLoadError({
  title = 'Could not load tickets',
}: {
  title?: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function handleRetry() {
    startTransition(() => {
      router.refresh()
    })
  }

  return (
    <div
      role="alert"
      className="card"
      style={{ padding: 24, display: 'grid', gap: 12, maxWidth: 520 }}
    >
      <h2 style={{ margin: 0, fontSize: 18 }}>{title}</h2>
      <p className="muted" style={{ margin: 0 }}>
        The ticket service is temporarily unavailable. Please try again.
      </p>
      <div>
        <button type="button" onClick={handleRetry} disabled={pending}>
          {pending ? 'Retrying…' : 'Try Again'}
        </button>
      </div>
    </div>
  )
}
