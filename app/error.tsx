'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

export default function GlobalRouteError({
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
    <div className="card" style={{ padding: 24, display: 'grid', gap: 12, maxWidth: 520 }}>
      <h1 style={{ margin: 0, fontSize: 20 }}>Something went wrong</h1>
      <p className="muted" style={{ margin: 0 }}>
        A temporary error occurred while loading this page. Please try again.
      </p>
      <div>
        <button type="button" onClick={handleRetry} disabled={pending}>
          {pending ? 'Retrying…' : 'Try again'}
        </button>
      </div>
    </div>
  )
}
