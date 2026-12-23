'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

export default function TicketDetailError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function handleRetry() {
    startTransition(() => {
      router.refresh()
      reset()
    })
  }

  return (
    <>
      <p><Link href="/tickets">← All tickets</Link></p>
      <div className="card" style={{ padding: 24, display: 'grid', gap: 12, maxWidth: 520 }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Could not load ticket</h1>
        <p className="muted" style={{ margin: 0 }}>
          The ticket service is temporarily unavailable. Please try again.
        </p>
        <div>
          <button type="button" onClick={handleRetry} disabled={pending}>
            {pending ? 'Retrying…' : 'Try again'}
          </button>
        </div>
      </div>
    </>
  )
}
